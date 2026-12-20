package de.lukasbreuer.clarity.api.owner.passkey;

import com.google.common.hash.Hashing;
import com.google.common.primitives.Bytes;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import org.json.JSONException;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;

/**
 * What a device answers when asked to log in (a WebAuthn assertion): the
 * client data the browser wrote, the authenticator data and the signature
 * over both. Anything unreadable becomes an empty assertion that no passkey
 * accepts.
 */
@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
public final class PasskeyAssertion {
  private static final int FLAGS_POSITION = 32;
  private static final int MINIMUM_LENGTH = 37;
  private static final int PRESENT_AND_VERIFIED = 0x05;

  /**
   * @param clientData        The client data JSON, base64url encoded
   * @param authenticatorData The authenticator data, base64url encoded
   * @param signature         The signature, base64url encoded
   */
  public static PasskeyAssertion of(
    String clientData, String authenticatorData, String signature
  ) {
    try {
      var decoder = Base64.getUrlDecoder();
      var clientBytes = decoder.decode(clientData);
      return new PasskeyAssertion(clientBytes,
        new JSONObject(new String(clientBytes, StandardCharsets.UTF_8)),
        decoder.decode(authenticatorData), decoder.decode(signature));
    } catch (IllegalArgumentException | JSONException _) {
      return new PasskeyAssertion(new byte[0], new JSONObject(), new byte[0],
        new byte[0]);
    }
  }

  private final byte[] clientBytes;
  private final JSONObject clientData;
  private final byte[] authenticatorData;
  private final byte[] signature;

  public String challenge() {
    return clientData.optString("challenge", "");
  }

  /**
   * Whether this is a login made on the passkey's own site, by a person the
   * device just verified, and signed with the passkey's private key.
   */
  public boolean isValidFor(Passkey passkey) {
    return isLoginOn(passkey.origin()) &&
      isVerifiedFor(passkey.relyingParty()) &&
      passkey.hasSigned(signedData(), signature);
  }

  private boolean isLoginOn(String origin) {
    return "webauthn.get".equals(clientData.optString("type")) &&
      origin.equals(clientData.optString("origin"));
  }

  /**
   * The authenticator data starts with the SHA-256 of the relying party id,
   * followed by the flags: the person was present and was verified by
   * fingerprint, face or device PIN.
   */
  private boolean isVerifiedFor(String relyingParty) {
    return authenticatorData.length >= MINIMUM_LENGTH &&
      Arrays.equals(Arrays.copyOf(authenticatorData, FLAGS_POSITION),
        sha256(relyingParty.getBytes(StandardCharsets.UTF_8))) &&
      (authenticatorData[FLAGS_POSITION] & PRESENT_AND_VERIFIED) ==
        PRESENT_AND_VERIFIED;
  }

  private byte[] signedData() {
    return Bytes.concat(authenticatorData, sha256(clientBytes));
  }

  private byte[] sha256(byte[] data) {
    return Hashing.sha256().hashBytes(data).asBytes();
  }
}