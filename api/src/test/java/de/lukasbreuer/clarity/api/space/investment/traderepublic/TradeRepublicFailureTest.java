package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

final class TradeRepublicFailureTest {
  @Test
  void mapsStatusCodesToReasons() {
    assertEquals("EXPIRED", TradeRepublicFailure.forStatus(401, "").reason());
    assertEquals("BLOCKED",
      TradeRepublicFailure.forStatus(403, "aws-waf").reason());
    assertEquals("BLOCKED", TradeRepublicFailure.forStatus(403,
      "{\"errorCode\":\"WAF_TOKEN_REQUIRED\"}").reason());
    assertEquals("BLOCKED", TradeRepublicFailure.forStatus(403,
      "{\"errorCode\":\"MISSING_REQUIRED_HEADER\"}").reason());
    assertEquals("BLOCKED", TradeRepublicFailure.forStatus(429, "").reason());
    assertEquals("LOGIN", TradeRepublicFailure.forStatus(400, "").reason());
    assertEquals("LOGIN", TradeRepublicFailure.forStatus(404, "").reason());
    assertEquals("LOGIN", TradeRepublicFailure.forStatus(409, "").reason());
    assertEquals("CONNECTION",
      TradeRepublicFailure.forStatus(502, "").reason());
  }
}
