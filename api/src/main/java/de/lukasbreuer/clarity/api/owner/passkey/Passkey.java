package de.lukasbreuer.clarity.api.owner.passkey;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;

import java.net.URI;
import java.util.Base64;
import java.util.UUID;

/**
 * A device the owner may sign in with by fingerprint or face instead of
 * password and code. Only the public key is stored; the private one never
 * leaves the device. The key is bound to the origin it was created on, so a
 * login from any other site is refused.
 */
@Entity
@Table(name = "owner_passkey")
@Getter
@Accessors(fluent = true)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(staticName = "create")
public final class Passkey {
  @Id
  @Column(name = "id", nullable = false, updatable = false)
  private UUID id;
  @Column(name = "credential_id", nullable = false, unique = true,
    length = 1024)
  private String credentialId;
  @Column(name = "public_key", nullable = false, length = 1024)
  private String publicKey;
  @Enumerated(EnumType.STRING)
  @Column(name = "algorithm", nullable = false)
  private PasskeyAlgorithm algorithm;
  @Column(name = "origin", nullable = false)
  private String origin;
  @Column(name = "user_agent", length = 512)
  private String userAgent;
  @Column(name = "created_at", nullable = false, updatable = false)
  private long createdAt;

  /**
   * Whether a login could ever succeed with it: the key has to be readable
   * and the origin has to name a host.
   */
  public boolean isUsable() {
    return !credentialId.isEmpty() && !relyingParty().isEmpty() &&
      algorithm.accepts(decodedPublicKey());
  }

  public boolean hasSigned(byte[] data, byte[] signature) {
    return algorithm.verifies(decodedPublicKey(), data, signature);
  }

  /**
   * The host of the origin, which is what the browser uses as relying party
   * id when the panel names none.
   */
  public String relyingParty() {
    try {
      var host = URI.create(origin).getHost();
      return host == null ? "" : host;
    } catch (IllegalArgumentException _) {
      return "";
    }
  }

  private byte[] decodedPublicKey() {
    try {
      return Base64.getUrlDecoder().decode(publicKey);
    } catch (IllegalArgumentException _) {
      return new byte[0];
    }
  }
}