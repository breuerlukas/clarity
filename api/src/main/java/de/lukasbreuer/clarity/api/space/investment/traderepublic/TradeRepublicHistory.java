package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.stream.IntStream;

/**
 * Reads an instrument's closing prices: daily ones since a day, picking the
 * shortest range Trade Republic offers that still reaches back to it, or
 * the latest trading day in steps of minutes.
 */
@RequiredArgsConstructor(staticName = "create")
public final class TradeRepublicHistory {
  private static final ZoneId BERLIN = ZoneId.of("Europe/Berlin");
  private final TradeRepublicSocket socket;

  public List<TradeRepublicPrice> since(
    String isin, String exchange, LocalDate since
  ) {
    return ticks(isin, exchange, range(since)).stream()
      .map(tick -> new TradeRepublicPrice(Instant.ofEpochMilli(tick.time())
        .atZone(BERLIN).toLocalDate(), tick.price()))
      .filter(price -> !price.date().isBefore(since)).toList();
  }

  /**
   * The latest trading day in steps of a few minutes.
   */
  public List<TradeRepublicTick> today(String isin, String exchange) {
    return ticks(isin, exchange, "1d");
  }

  private List<TradeRepublicTick> ticks(
    String isin, String exchange, String range
  ) {
    var response = socket.request(new JSONObject()
      .put("type", "aggregateHistoryLight").put("id", isin + "." + exchange)
      .put("range", range));
    return ticks(response.optJSONArray("aggregates", new JSONArray()));
  }

  String range(LocalDate since) {
    var days = ChronoUnit.DAYS.between(since, LocalDate.now(BERLIN));
    if (days <= 28) {
      return "1m";
    }
    if (days <= 88) {
      return "3m";
    }
    if (days <= 360) {
      return "1y";
    }
    return days <= 1820 ? "5y" : "max";
  }

  List<TradeRepublicTick> ticks(JSONArray aggregates) {
    return IntStream.range(0, aggregates.length())
      .mapToObj(aggregates::getJSONObject)
      .filter(aggregate -> aggregate.has("time") && aggregate.has("close"))
      .map(aggregate -> new TradeRepublicTick(aggregate.getLong("time"),
        aggregate.getBigDecimal("close")))
      .toList();
  }
}