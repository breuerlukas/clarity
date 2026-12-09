package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.Getter;
import lombok.experimental.Accessors;

/**
 * Why a call to Trade Republic failed, as a short reason the panel
 * translates: LOGIN (phone or PIN wrong, code rejected), EXPIRED (session
 * ended), BLOCKED (rate limit or bot protection) or CONNECTION.
 */
@Getter
@Accessors(fluent = true)
public final class TradeRepublicFailure extends RuntimeException {
  public static TradeRepublicFailure of(String reason, String detail) {
    return new TradeRepublicFailure(reason, detail);
  }

  public static TradeRepublicFailure forStatus(int status, String body) {
    if (status == 401 || status == 403) {
      return of(body.contains("waf") ? "BLOCKED" : "EXPIRED", body);
    }
    if (status == 429) {
      return of("BLOCKED", body);
    }
    return of(status == 400 ? "LOGIN" : "CONNECTION", body);
  }

  private final String reason;

  private TradeRepublicFailure(String reason, String detail) {
    super(reason + ": " + detail);
    this.reason = reason;
  }
}
