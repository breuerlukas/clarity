package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import org.json.JSONObject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

final class TradeRepublicDepotTest {
  private final TradeRepublicDepot depot = TradeRepublicDepot.create(null);

  @Test
  void flattensCategoriesAndSkipsEntriesWithoutUnits() {
    var portfolio = new JSONObject("""
      {"categories": [
        {"categoryType": "fund", "positions": [
          {"isin": "IE00B4L5Y983", "netSize": "1.5", "averageBuyIn": "80"}]},
        {"categoryType": "stocks", "positions": [
          {"isin": "US0378331005", "netSize": "2"},
          {"isin": "DE0007164600"}]}]}""");
    var positions = depot.positions(portfolio);
    assertEquals(2, positions.size());
    assertEquals("US0378331005", positions.get(1).getString("isin"));
  }

  @Test
  void readsAnEmptyPortfolio() {
    assertEquals(0, depot.positions(new JSONObject()).size());
  }
}
