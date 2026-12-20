package de.lukasbreuer.clarity.api.owner.passkey;

import lombok.RequiredArgsConstructor;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Optional;

/**
 * The two signature schemes devices actually use for passkeys: ES256 on
 * phones and Macs, RS256 on Windows Hello. Both are verified with the JDK
 * alone, from the public key in the X.509 form the browser hands out.
 */
@RequiredArgsConstructor
public enum PasskeyAlgorithm {
  ES256(-7, "EC", "SHA256withECDSA"),
  RS256(-257, "RSA", "SHA256withRSA");

  private final int coseId;
  private final String keyType;
  private final String signatureType;

  /**
   * @param coseId The COSE identifier the browser reports for a new passkey
   */
  public static Optional<PasskeyAlgorithm> ofCoseId(long coseId) {
    return Arrays.stream(values())
      .filter(algorithm -> algorithm.coseId == coseId)
      .findFirst();
  }

  public boolean accepts(byte[] publicKey) {
    try {
      decode(publicKey);
      return true;
    } catch (GeneralSecurityException _) {
      return false;
    }
  }

  public boolean verifies(byte[] publicKey, byte[] data, byte[] signature) {
    try {
      var verifier = Signature.getInstance(signatureType);
      verifier.initVerify(decode(publicKey));
      verifier.update(data);
      return verifier.verify(signature);
    } catch (GeneralSecurityException _) {
      return false;
    }
  }

  private PublicKey decode(byte[] publicKey) throws GeneralSecurityException {
    return KeyFactory.getInstance(keyType)
      .generatePublic(new X509EncodedKeySpec(publicKey));
  }
}