package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

/**
 * Reads the positions of a depot over an open socket: the portfolio gives
 * ISIN, units and average buy price, the instrument its short name and
 * exchange, and the ticker on that exchange the last price.
 */
@RequiredArgsConstructor(staticName = "create")
public final class TradeRepublicDepot {
  private final TradeRepublicSocket socket;

  public List<TradeRepublicHolding> holdings(String securitiesAccount) {
    var portfolio = socket.request(new JSONObject(Map.of(
      "type", "compactPortfolioByType", "secAccNo", securitiesAccount)));
    return positions(portfolio).stream().map(this::holding).toList();
  }

  /**
   * Positions are grouped by type (shares, ETFs, …) in categories.
   */
  List<JSONObject> positions(JSONObject portfolio) {
    var categories = portfolio.optJSONArray("categories", new JSONArray());
    return objects(categories).stream()
      .flatMap(category -> objects(
        category.optJSONArray("positions", new JSONArray())).stream())
      .filter(position -> position.has("netSize"))
      .toList();
  }

  private List<JSONObject> objects(JSONArray array) {
    return IntStream.range(0, array.length())
      .mapToObj(array::getJSONObject).toList();
  }

  private TradeRepublicHolding holding(JSONObject position) {
    var isin = position.optString("isin", position.optString("instrumentId"));
    var instrument = socket.request(new JSONObject(Map.of(
      "type", "instrument", "id", isin)));
    var exchange = instrument.optJSONArray("exchangeIds", new JSONArray())
      .optString(0, "LSX");
    var ticker = socket.request(new JSONObject(Map.of(
      "type", "ticker", "id", isin + "." + exchange)));
    return new TradeRepublicHolding(isin,
      instrument.optString("shortName", isin),
      position.getBigDecimal("netSize"),
      position.optBigDecimal("averageBuyIn", BigDecimal.ZERO),
      ticker.getJSONObject("last").getBigDecimal("price"), exchange);
  }
}
