package de.lukasbreuer.clarity.api.owner.passkey;

import com.google.common.hash.Hashing;
import com.google.common.primitives.Bytes;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class PasskeyAssertionTest {
  private static final String ORIGIN = "https://clarity.example";
  private static final byte VERIFIED = 0x05;
  private static final byte ONLY_PRESENT = 0x01;

  private final KeyPair device = generateKeyPair();
  private final Passkey passkey = passkeyOf(device);

  @Test
  void acceptsAVerifiedLoginFromItsOwnSite() throws Exception {
    var assertion = signedBy(device, "webauthn.get", ORIGIN, VERIFIED);
    assertEquals("challenge", assertion.challenge());
    assertTrue(assertion.isValidFor(passkey));
  }

  @Test
  void refusesALoginFromAnotherSite() throws Exception {
    assertFalse(signedBy(device, "webauthn.get", "https://evil.example",
      VERIFIED).isValidFor(passkey));
  }

  @Test
  void refusesARegistrationReplayedAsLogin() throws Exception {
    assertFalse(signedBy(device, "webauthn.create", ORIGIN, VERIFIED)
      .isValidFor(passkey));
  }

  @Test
  void refusesADeviceThatDidNotVerifyThePerson() throws Exception {
    assertFalse(signedBy(device, "webauthn.get", ORIGIN, ONLY_PRESENT)
      .isValidFor(passkey));
  }

  @Test
  void refusesAnotherDevice() throws Exception {
    assertFalse(signedBy(generateKeyPair(), "webauthn.get", ORIGIN, VERIFIED)
      .isValidFor(passkey));
  }

  @Test
  void refusesGarbage() {
    assertFalse(PasskeyAssertion.of("%", "%", "%").isValidFor(passkey));
  }

  @Test
  void refusesAnUnreadableKey() {
    assertFalse(Passkey.create(UUID.randomUUID(), "credential", "bm9wZQ",
      PasskeyAlgorithm.ES256, ORIGIN, "", 0).isUsable());
    assertTrue(passkey.isUsable());
  }

  private PasskeyAssertion signedBy(
    KeyPair signer, String type, String origin, byte flags
  ) throws Exception {
    var clientData = new JSONObject().put("type", type)
      .put("challenge", "challenge").put("origin", origin).toString()
      .getBytes(StandardCharsets.UTF_8);
    var authenticatorData = Bytes.concat(sha256("clarity.example".getBytes(
      StandardCharsets.UTF_8)), new byte[] {flags, 0, 0, 0, 0});
    var signature = Signature.getInstance("SHA256withECDSA");
    signature.initSign(signer.getPrivate());
    signature.update(Bytes.concat(authenticatorData, sha256(clientData)));
    return PasskeyAssertion.of(encode(clientData), encode(authenticatorData),
      encode(signature.sign()));
  }

  private Passkey passkeyOf(KeyPair keyPair) {
    return Passkey.create(UUID.randomUUID(), "credential",
      encode(keyPair.getPublic().getEncoded()), PasskeyAlgorithm.ES256, ORIGIN,
      "", 0);
  }

  private KeyPair generateKeyPair() {
    try {
      var generator = KeyPairGenerator.getInstance("EC");
      generator.initialize(256);
      return generator.generateKeyPair();
    } catch (Exception exception) {
      throw new IllegalStateException(exception);
    }
  }

  private byte[] sha256(byte[] data) {
    return Hashing.sha256().hashBytes(data).asBytes();
  }

  private String encode(byte[] data) {
    return Base64.getUrlEncoder().withoutPadding().encodeToString(data);
  }
}