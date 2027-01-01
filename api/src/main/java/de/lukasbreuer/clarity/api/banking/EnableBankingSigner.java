package de.lukasbreuer.clarity.api.banking;

import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;

/**
 * Signs the short-lived JWT that authenticates every Enable Banking request
 * with the application's private key. The key is read from disk on first use,
 * so the api still boots (and setup still works) before banking is set up.
 * The token is put together with the JDK alone: clarity only signs and never
 * reads a foreign token, so a JWT library would bring along a parser (and its
 * vulnerabilities) that nothing here needs.
 */
@Component
@RequiredArgsConstructor
public final class EnableBankingSigner {
  private static final long TOKEN_LIFETIME_SECONDS = 60 * 60;
  private static final String PKCS1_HEADER = "BEGIN RSA PRIVATE KEY";
  private static final String SIGNATURE_ALGORITHM = "SHA256withRSA";
  private static final Base64.Encoder ENCODER =
    Base64.getUrlEncoder().withoutPadding();

  private final BankingConfiguration configuration;
  private PrivateKey privateKey;

  public String token() throws Exception {
    var content = encoded(header()) + "." + encoded(claims());
    return content + "." + ENCODER.encodeToString(signature(content));
  }

  public boolean isConfigured() {
    return !configuration.applicationId().isBlank() &&
      Files.isReadable(Path.of(configuration.keyFile()));
  }

  private JSONObject header() {
    return new JSONObject()
      .put("alg", "RS256")
      .put("typ", "JWT")
      .put("kid", configuration.applicationId());
  }

  private JSONObject claims() {
    var issuedAt = System.currentTimeMillis() / 1000;
    return new JSONObject()
      .put("iss", "enablebanking.com")
      .put("aud", "api.enablebanking.com")
      .put("iat", issuedAt)
      .put("exp", issuedAt + TOKEN_LIFETIME_SECONDS);
  }

  private String encoded(JSONObject part) {
    return ENCODER.encodeToString(
      part.toString().getBytes(StandardCharsets.UTF_8));
  }

  private byte[] signature(String content) throws Exception {
    var signature = Signature.getInstance(SIGNATURE_ALGORITHM);
    signature.initSign(privateKey());
    signature.update(content.getBytes(StandardCharsets.US_ASCII));
    return signature.sign();
  }

  private synchronized PrivateKey privateKey() throws Exception {
    if (privateKey == null) {
      privateKey = readPrivateKey(Files.readString(
        Path.of(configuration.keyFile())));
    }
    return privateKey;
  }

  /**
   * Enable Banking hands out PKCS#8 keys. An older PKCS#1 key has to be
   * converted once with
   * {@code openssl pkcs8 -topk8 -nocrypt -in old.pem -out new.pem}.
   */
  private PrivateKey readPrivateKey(String pem) throws Exception {
    if (pem.contains(PKCS1_HEADER)) {
      throw new IllegalStateException("Convert the key to PKCS#8 first");
    }
    var content = pem.replaceAll("-----[A-Z ]+-----", "")
      .replaceAll("\\s", "");
    var specification = new PKCS8EncodedKeySpec(
      Base64.getDecoder().decode(content));
    return KeyFactory.getInstance("RSA").generatePrivate(specification);
  }
}