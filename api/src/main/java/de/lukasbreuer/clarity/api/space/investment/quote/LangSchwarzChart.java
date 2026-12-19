package de.lukasbreuer.clarity.api.space.investment.quote;

import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;

import java.util.List;
import java.util.stream.IntStream;

/**
 * Reads the chart data Lang & Schwarz answers with: under "series" one
 * entry per requested series ("history", "intraday"), each a list of
 * [time in ms, price] pairs, oldest first. Pairs without a price, as on a
 * day without trading, are left out.
 */
@RequiredArgsConstructor(staticName = "of")
public final class LangSchwarzChart {
  private final JSONObject json;

  public List<QuoteTick> ticks(String series) {
    var points = json.optJSONObject("series", new JSONObject())
      .optJSONObject(series, new JSONObject())
      .optJSONArray("data", new JSONArray());
    return IntStream.range(0, points.length())
      .mapToObj(points::optJSONArray)
      .filter(point -> point != null && point.length() == 2 &&
        !point.isNull(0) && !point.isNull(1))
      .map(point -> new QuoteTick(point.getLong(0), point.getBigDecimal(1)))
      .toList();
  }
}