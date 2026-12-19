package de.lukasbreuer.clarity.api.web.authentication;

import de.lukasbreuer.clarity.api.owner.LoginThrottle;
import de.lukasbreuer.clarity.api.owner.passkey.Passkey;
import de.lukasbreuer.clarity.api.owner.passkey.PasskeyAssertion;
import de.lukasbreuer.clarity.api.owner.passkey.PasskeyChallenges;
import de.lukasbreuer.clarity.api.owner.passkey.PasskeyRepository;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import de.lukasbreuer.clarity.api.web.security.ClientAddress;
import de.lukasbreuer.clarity.api.web.security.PublicEndpoint;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Signing in with a passkey instead of name, password and code: the device
 * signs a fresh challenge after checking fingerprint or face. Possession of
 * the device plus that check are the two factors. Failures count towards the
 * same lockout as the password login. Error codes: 1000 not accepted, 1001
 * too many attempts.
 */
@RestController
@RequiredArgsConstructor
public final class PasskeyLoginController {
  private final PasskeyRepository passkeyRepository;
  private final PasskeyChallenges challenges;
  private final LoginThrottle throttle;
  private final SessionIssuer sessionIssuer;

  @PublicEndpoint
  @RequestMapping(path = "/login/passkey/challenge/",
    method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> challenge() {
    return ApiResponse.success(Map.of("challenge", challenges.issue()))
      .future();
  }

  @PublicEndpoint
  @RequestMapping(path = "/login/passkey/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> login(
    HttpServletRequest request, @RequestBody String payload,
    HttpServletResponse response
  ) {
    var address = ClientAddress.of(request).value();
    if (throttle.isBlocked(address)) {
      return ApiResponse.error(1001).future();
    }
    var body = ApiRequestBody.of(payload, response);
    var assertion = PasskeyAssertion.of(body.getString("client_data", 4096),
      body.getString("authenticator_data", 2048),
      body.getString("signature", 2048));
    if (!challenges.redeem(assertion.challenge())) {
      return refuse(address);
    }
    return passkeyRepository
      .findByCredentialId(body.getString("credential_id", 1024))
      .thenCompose(passkey -> login(request, response, address, assertion,
        passkey.orElse(null)));
  }

  private CompletableFuture<ApiResponse> login(
    HttpServletRequest request, HttpServletResponse response, String address,
    PasskeyAssertion assertion, Passkey passkey
  ) {
    if (passkey == null || !assertion.isValidFor(passkey)) {
      return refuse(address);
    }
    throttle.reset(address);
    return sessionIssuer.issue(request, response);
  }

  private CompletableFuture<ApiResponse> refuse(String address) {
    throttle.recordFailure(address);
    return ApiResponse.error(1000).future();
  }
}