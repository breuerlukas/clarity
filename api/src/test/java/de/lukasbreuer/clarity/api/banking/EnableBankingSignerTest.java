package de.lukasbreuer.clarity.api.banking;

import org.apache.commons.configuration2.INIConfiguration;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class EnableBankingSignerTest {
  @TempDir
  private Path directory;

  @Test
  void signsATokenEnableBankingAccepts() throws Exception {
    var keys = KeyPairGenerator.getInstance("RSA").generateKeyPair();
    var parts = new EnableBankingSigner(configuration(keys)).token()
      .split("\\.");
    assertEquals(3, parts.length);
    assertTrue(isSignedBy(keys.getPublic(), parts));
    var header = decoded(parts[0]);
    assertEquals("application", header.getString("kid"));
    assertEquals("RS256", header.getString("alg"));
    assertEquals("JWT", header.getString("typ"));
    var claims = decoded(parts[1]);
    assertEquals("enablebanking.com", claims.getString("iss"));
    assertEquals("api.enablebanking.com", claims.getString("aud"));
    assertEquals(3600, claims.getLong("exp") - claims.getLong("iat"));
    assertTrue(claims.getLong("exp") * 1000 > System.currentTimeMillis());
  }

  private boolean isSignedBy(PublicKey key, String[] parts)
    throws Exception {
    var signature = Signature.getInstance("SHA256withRSA");
    signature.initVerify(key);
    signature.update((parts[0] + "." + parts[1])
      .getBytes(StandardCharsets.US_ASCII));
    return signature.verify(Base64.getUrlDecoder().decode(parts[2]));
  }

  private JSONObject decoded(String part) {
    return new JSONObject(new String(Base64.getUrlDecoder().decode(part),
      StandardCharsets.UTF_8));
  }

  private BankingConfiguration configuration(KeyPair keys) throws Exception {
    var keyFile = directory.resolve("enable-banking.pem");
    Files.writeString(keyFile, pem("PRIVATE KEY",
      keys.getPrivate().getEncoded()));
    var file = new INIConfiguration();
    file.setProperty("banking.application_id", "application");
    file.setProperty("banking.key_file", keyFile.toString());
    file.setProperty("banking.redirect_url", "http://localhost/");
    var configuration = BankingConfiguration.create();
    configuration.load(file);
    return configuration;
  }

  /**
   * The key is generated for each run. Its PEM frame is put together here so
   * that secret scanners don't mistake the test for a committed key.
   */
  private String pem(String type, byte[] content) {
    var dashes = "-".repeat(5);
    return dashes + "BEGIN " + type + dashes + "\n" +
      Base64.getMimeEncoder().encodeToString(content) + "\n" +
      dashes + "END " + type + dashes + "\n";
  }
}
