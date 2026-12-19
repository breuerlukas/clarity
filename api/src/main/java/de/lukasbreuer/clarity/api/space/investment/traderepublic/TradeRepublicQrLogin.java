package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Links a depot without phone or PIN: Trade Republic issues a challenge
 * that the panel shows as a QR code, the owner scans it with the phone and
 * approves in the app. Scanning turns the challenge into a login process,
 * which {@link TradeRepublicLogin} follows to its end.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicQrLogin {
  private final TradeRepublicLinkRepository linkRepository;
  private final TradeRepublicWeb web;
  private final TradeRepublicSessions sessions;

  /**
   * @return What the QR code has to encode
   */
  public String start(UUID spaceId) {
    var link = linkRepository.findById(spaceId).join()
      .orElseGet(() -> TradeRepublicLink.pending(spaceId));
    var cookies = TradeRepublicCookies.empty();
    var challenge = web.startQrLogin(link.deviceId(), cookies);
    link.startQrLogin(challenge.getString("challengeId"),
      sessions.seal(cookies));
    linkRepository.save(link).join();
    return challenge.optString("qrCodePayload");
  }

  /**
   * Asks whether the code was scanned; the link stops awaiting the scan
   * once it was.
   *
   * @return What the QR code has to encode now, as Trade Republic renews
   *   it while waiting; empty when unchanged or scanned
   */
  public String poll(TradeRepublicLink link) {
    var cookies = sessions.cookies(link);
    var challenge = web.qrChallenge(link.challengeId(), link.deviceId(),
      cookies);
    link.keep(sessions.seal(cookies));
    var processId = challenge.optString("processId");
    if (!processId.isEmpty()) {
      link.scanned(processId);
    }
    linkRepository.save(link).join();
    return processId.isEmpty() ? challenge.optString("qrCodePayload") : "";
  }
}