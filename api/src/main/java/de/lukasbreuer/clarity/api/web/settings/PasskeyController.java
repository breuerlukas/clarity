package de.lukasbreuer.clarity.api.web.settings;

import de.lukasbreuer.clarity.api.hashing.Hashing;
import de.lukasbreuer.clarity.api.owner.LoginThrottle;
import de.lukasbreuer.clarity.api.owner.Owner;
import de.lukasbreuer.clarity.api.owner.OwnerRepository;
import de.lukasbreuer.clarity.api.owner.passkey.Passkey;
import de.lukasbreuer.clarity.api.owner.passkey.PasskeyAlgorithm;
import de.lukasbreuer.clarity.api.owner.passkey.PasskeyRepository;
import de.lukasbreuer.clarity.api.owner.session.UserAgent;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import de.lukasbreuer.clarity.api.web.security.ClientAddress;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * The devices that may sign in by fingerprint or face. Adding one needs the
 * current password, so a hijacked session cannot plant a lasting way in.
 * Error codes: 1000 wrong password, 1001 too many attempts, 1010 unusable
 * passkey, 1011 unknown passkey.
 */
@RestController
@RequiredArgsConstructor
public final class PasskeyController {
  private final PasskeyRepository passkeyRepository;
  private final OwnerRepository ownerRepository;
  private final Hashing hashing;
  private final LoginThrottle throttle;

  @RequestMapping(path = "/passkeys/", method = RequestMethod.GET)
  public CompletableFuture<ApiResponse> findPasskeys() {
    return passkeyRepository.findAll()
      .thenApply(passkeys -> ApiResponse.success(Map.of("passkeys",
        passkeys.stream()
          .sorted(Comparator.comparing(Passkey::createdAt).reversed())
          .map(this::information)
          .toList())));
  }

  @RequestMapping(path = "/passkeys/create/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> createPasskey(
    HttpServletRequest request, @RequestBody String payload,
    HttpServletResponse response
  ) {
    var client = ClientAddress.of(request);
    if (throttle.isBlocked(client.value())) {
      return ApiResponse.error(1001).future();
    }
    var body = ApiRequestBody.of(payload, response);
    var passkey = readPasskey(body, client.userAgent());
    if (passkey.isEmpty()) {
      return ApiResponse.error(1010).future();
    }
    return ownerRepository.findFirstByConfirmed(true)
      .thenApply(owner -> owner.orElseThrow())
      .thenCompose(owner -> createPasskey(owner,
        body.getString("password", 256), client.value(), passkey.get()));
  }

  private CompletableFuture<ApiResponse> createPasskey(
    Owner owner, String password, String address, Passkey passkey
  ) {
    if (!hashing.matches(password, owner.password())) {
      throttle.recordFailure(address);
      return ApiResponse.error(1000).future();
    }
    return passkeyRepository.save(passkey)
      .thenApply(_ -> ApiResponse.success());
  }

  private Optional<Passkey> readPasskey(ApiRequestBody body, String userAgent) {
    return PasskeyAlgorithm.ofCoseId(body.getLong("algorithm"))
      .map(algorithm -> Passkey.create(UUID.randomUUID(),
        body.getString("credential_id", 1024),
        body.getString("public_key", 1024), algorithm,
        body.getString("origin", 255),
        userAgent.substring(0, Math.min(userAgent.length(), 512)),
        System.currentTimeMillis()))
      .filter(Passkey::isUsable);
  }

  @RequestMapping(path = "/passkeys/delete/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> deletePasskey(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var passkeyId = ApiRequestBody.of(payload, response).getUUID("id");
    if (passkeyId == null) {
      return ApiResponse.error(1011).future();
    }
    return passkeyRepository.findById(passkeyId)
      .thenCompose(passkey -> passkey.map(this::deletePasskey)
        .orElse(ApiResponse.error(1011).future()));
  }

  private CompletableFuture<ApiResponse> deletePasskey(Passkey passkey) {
    return passkeyRepository.delete(passkey)
      .thenApply(_ -> ApiResponse.success());
  }

  private Map<String, Object> information(Passkey passkey) {
    var userAgent = UserAgent.of(passkey.userAgent());
    return Map.of("id", passkey.id(),
      "platform", userAgent.platform(),
      "browser", userAgent.browser(),
      "mobile", userAgent.isMobile(),
      "created_at", passkey.createdAt());
  }
}