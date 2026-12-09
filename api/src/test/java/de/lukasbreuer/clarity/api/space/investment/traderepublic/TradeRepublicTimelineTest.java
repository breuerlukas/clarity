package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import org.json.JSONArray;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

final class TradeRepublicTimelineTest {
  private final TradeRepublicTimeline timeline =
    TradeRepublicTimeline.create(null);

  @Test
  void keepsTheEarliestBuyPerIsinAndSkipsTheRest() {
    var items = new JSONArray("""
      [{"eventType": "SAVINGS_PLAN_EXECUTED", "icon": "logos/IE00B4L5Y983/v2",
        "timestamp": "2025-03-02T09:00:00.000+0000"},
       {"eventType": "trading_savingsplan_executed",
        "icon": "logos/IE00B4L5Y983/v2",
        "timestamp": "2024-11-02T09:00:00.000+0000"},
       {"eventType": "ORDER_EXECUTED", "icon": "logos/US0378331005/v2",
        "status": "CANCELED", "timestamp": "2024-01-02T09:00:00.000+0000"},
       {"eventType": "PAYMENT_INBOUND", "icon": "logos/bank/v2",
        "timestamp": "2024-01-02T09:00:00.000+0000"}]""");
    var firstBuys = new HashMap<String, LocalDate>();
    timeline.collect(items, firstBuys);
    assertEquals(Map.of("IE00B4L5Y983", LocalDate.of(2024, 11, 2)),
      firstBuys);
  }
}
