package de.lukasbreuer.clarity.api.space.investment.quote;

import de.lukasbreuer.clarity.api.log.Log;
import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Public quotes of the Lang & Schwarz exchange, read from the endpoints its
 * own website uses: no account and no key. An instrument is found by its
 * ISIN and then asked for its daily closing prices or today's course, both
 * in euros. Only the ISIN leaves the server. Any failure answers with
 * nothing, so a missing quote never breaks the depot.
 * See docs/quotes.md.
 */
@Component
@RequiredArgsConstructor
public final class LangSchwarzQuotes {
  private static final String HOST = "https://www.ls-tc.de/_rpc/json";
  private static final String CHART = "/instrument/chart/dataForInstrument" +
    "?marketId=1&quotetype=mid&localeId=2&instrumentId=";
  private final Log log;
  private final HttpClient client = HttpClient.newBuilder()
    .connectTimeout(Duration.ofSeconds(10)).build();
  private final Map<String, Long> instruments = new ConcurrentHashMap<>();

  /**
   * Daily closing prices as far back as the exchange knows the instrument,
   * the last one being the latest price of the current trading day.
   */
  public List<QuoteTick> history(String isin) {
    return chart(isin, "history");
  }

  /**
   * The latest trading day in steps of a few minutes.
   */
  public List<QuoteTick> today(String isin) {
    return chart(isin, "intraday");
  }

  private List<QuoteTick> chart(String isin, String series) {
    return instrument(isin)
      .flatMap(instrument -> ask(CHART + instrument + "&series=" + series))
      .map(body -> LangSchwarzChart.of(new JSONObject(body)).ticks(series))
      .orElse(List.of());
  }

  private Optional<Long> instrument(String isin) {
    var known = instruments.get(isin);
    if (known != null) {
      return Optional.of(known);
    }
    var found = ask("/.lstc/instrument/search/main?localeId=2&q=" + isin)
      .flatMap(body -> match(new JSONArray(body), isin));
    found.ifPresent(instrument -> instruments.put(isin, instrument));
    return found;
  }

  private Optional<Long> match(JSONArray results, String isin) {
    return results.toList().stream().map(Map.class::cast)
      .filter(result -> isin.equals(result.get("isin")))
      .map(result -> ((Number) result.get("instrumentId")).longValue())
      .findFirst();
  }

  private Optional<String> ask(String path) {
    var request = HttpRequest.newBuilder(URI.create(HOST + path))
      .timeout(Duration.ofSeconds(20)).header("Accept", "application/json")
      .GET().build();
    try {
      var response = client.send(request,
        HttpResponse.BodyHandlers.ofString());
      return Optional.of(response.body())
        .filter(_ -> response.statusCode() == 200);
    } catch (Exception failure) {
      log.processError(failure);
      return Optional.empty();
    }
  }
}