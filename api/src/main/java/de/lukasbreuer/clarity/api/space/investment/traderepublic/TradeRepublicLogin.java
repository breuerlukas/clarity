package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;

/**
 * Links a depot: phone and PIN start a login, which the owner confirms in
 * the Trade Republic app or with a code from it; the panel polls until the
 * process is done. The PIN only passes through and is never stored.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicLogin {
  private static final Set<String> DONE = Set.of("CONFIRMED", "COMPLETED");
  private final TradeRepublicLinkRepository linkRepository;
  private final TradeRepublicWeb web;
  private final TradeRepublicSessions sessions;

  public TradeRepublicLink start(UUID spaceId, String phone, String pin) {
    var link = linkRepository.findById(spaceId).join()
      .orElseGet(() -> TradeRepublicLink.create(spaceId,
        UUID.randomUUID().toString(), "PENDING", null, null, null, null));
    var cookies = TradeRepublicCookies.empty();
    var processId = web.startLogin(phone, pin, link.deviceId(), cookies);
    link.startLogin(processId, sessions.seal(cookies));
    return linkRepository.save(link).join();
  }

  /**
   * @param code The code from the app, or empty while waiting for the
   *   confirmation
   * @return The action Trade Republic still requires, empty once linked
   */
  public String advance(TradeRepublicLink link, String code) {
    var cookies = sessions.cookies(link);
    if (!code.isEmpty()) {
      web.verifyCode(link.processId(), code, link.deviceId(), cookies);
    }
    var process = web.loginProcess(link.processId(), link.deviceId(),
      cookies);
    var finished = DONE.contains(process.optString("status"));
    if (finished) {
      link.connect(sessions.seal(cookies));
    } else {
      link.keep(sessions.seal(cookies));
    }
    linkRepository.save(link).join();
    return finished ? "" : requiredAction(process);
  }

  private String requiredAction(JSONObject process) {
    return process.optString("requiredAction", "APP_CONFIRMATION");
  }
}
