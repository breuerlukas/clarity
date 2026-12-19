package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.Getter;
import lombok.experimental.Accessors;

import java.util.Set;
import java.util.regex.Pattern;

/**
 * Why a call to Trade Republic failed, as a short reason the panel
 * translates: LOGIN (phone or PIN wrong, code rejected), EXPIRED (session
 * ended), BLOCKED (rate limit or bot protection) or CONNECTION. A 403
 * carrying WAF_TOKEN_REQUIRED or MISSING_REQUIRED_HEADER is the bot
 * protection, not the end of the session, so the link must survive it.
 * A login or QR challenge that lapsed (404) or was already used (409)
 * counts as LOGIN, since only starting over helps.
 */
@Getter
@Accessors(fluent = true)
public final class TradeRepublicFailure extends RuntimeException {
  private static final Set<Integer> LOGIN_OVER = Set.of(400, 404, 409);
  private static final Pattern BOT_PROTECTION = Pattern.compile(
    "waf|MISSING_REQUIRED_HEADER", Pattern.CASE_INSENSITIVE);

  public static TradeRepublicFailure of(String reason, String detail) {
    return new TradeRepublicFailure(reason, detail);
  }

  public static TradeRepublicFailure forStatus(int status, String body) {
    if (status == 401 || status == 403) {
      return of(BOT_PROTECTION.matcher(body).find() ? "BLOCKED" :
        "EXPIRED", body);
    }
    if (status == 429) {
      return of("BLOCKED", body);
    }
    return of(LOGIN_OVER.contains(status) ? "LOGIN" : "CONNECTION", body);
  }

  private final String reason;

  private TradeRepublicFailure(String reason, String detail) {
    super(reason + ": " + detail);
    this.reason = reason;
  }
}
