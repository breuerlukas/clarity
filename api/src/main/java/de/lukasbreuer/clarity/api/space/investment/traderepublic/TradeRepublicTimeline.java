package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;

/**
 * Finds when each instrument was first bought, from the timeline of
 * transactions: orders, savings plans, round-ups and saveback. The list
 * item's icon ("logos/IE00B4L5Y983/v2") names the ISIN, so no details are
 * needed. Pages run newest first and end at a missing cursor.
 */
@RequiredArgsConstructor(staticName = "create")
public final class TradeRepublicTimeline {
  private static final Set<String> BUYS = Set.of("ORDER_EXECUTED",
    "SAVINGS_PLAN_EXECUTED", "TRADE_INVOICE", "TRADING_SAVINGSPLAN_EXECUTED",
    "TRADING_TRADE_EXECUTED", "SAVINGS_PLAN_INVOICE_CREATED",
    "BENEFITS_SPARE_CHANGE_EXECUTION", "BENEFITS_SAVEBACK_EXECUTION",
    "SPARE_CHANGE_AGGREGATE", "SAVEBACK_AGGREGATE");
  private static final int MAXIMUM_PAGES = 100;
  private final TradeRepublicSocket socket;

  public Map<String, LocalDate> firstBuys() {
    var firstBuys = new HashMap<String, LocalDate>();
    Object cursor = JSONObject.NULL;
    for (var page = 0; page < MAXIMUM_PAGES && cursor != null; page++) {
      var response = socket.request(new JSONObject()
        .put("type", "timelineTransactions").put("after", cursor));
      collect(response.optJSONArray("items", new JSONArray()), firstBuys);
      cursor = nextCursor(response);
    }
    return firstBuys;
  }

  /**
   * @return The cursor of the next page, or null on the last one
   */
  private Object nextCursor(JSONObject response) {
    var after = response.optJSONObject("cursors", new JSONObject())
      .opt("after");
    return JSONObject.NULL.equals(after) ? null : after;
  }

  void collect(JSONArray items, Map<String, LocalDate> firstBuys) {
    IntStream.range(0, items.length()).mapToObj(items::getJSONObject)
      .filter(this::isBuy)
      .forEach(item -> firstBuys.merge(isin(item), date(item),
        (known, found) -> found.isBefore(known) ? found : known));
  }

  private boolean isBuy(JSONObject item) {
    return BUYS.contains(item.optString("eventType").toUpperCase()) &&
      !item.optString("status").equalsIgnoreCase("canceled") &&
      !isin(item).isEmpty();
  }

  /**
   * @return The ISIN inside the icon path, or empty if it names none
   */
  String isin(JSONObject item) {
    var parts = item.optString("icon").split("/");
    return parts.length > 1 && parts[1].matches("[A-Z]{2}[A-Z0-9]{10}") ?
      parts[1] : "";
  }

  LocalDate date(JSONObject item) {
    return LocalDate.parse(item.getString("timestamp").substring(0, 10));
  }
}
