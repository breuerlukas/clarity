package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPositionRepository;
import de.lukasbreuer.clarity.api.space.investment.quote.QuoteIntraday;
import de.lukasbreuer.clarity.api.space.investment.quote.QuoteTick;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicIntraday;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicTick;
import de.lukasbreuer.clarity.api.web.request.UuidParameter;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Today's course of each position, for the depot's one-day view: a list of
 * series, one per position with an ISIN, from public quotes. Trade Republic
 * is only asked for positions the public quotes do not cover, and only if
 * the space is linked. Error code 5001 unknown space.
 */
@RestController
@RequiredArgsConstructor
public final class InvestmentIntradayController {
  private final InvestmentPositionRepository positionRepository;
  private final QuoteIntraday quotes;
  private final TradeRepublicIntraday tradeRepublic;

  @RequestMapping(path = "/investments/intraday/", method = RequestMethod.GET)
  public CompletableFuture<ApiResponse> today(
    @RequestParam("space") String space
  ) {
    return UuidParameter.parse(space)
      .map(spaceId -> positionRepository
        .findBySpaceIdOrderByCreatedAt(spaceId)
        .thenApply(positions -> seriesResponse(series(spaceId, positions))))
      .orElse(ApiResponse.error(5001).future());
  }

  private Map<UUID, List<Map<String, Object>>> series(
    UUID spaceId, List<InvestmentPosition> positions
  ) {
    var series = new HashMap<UUID, List<Map<String, Object>>>();
    quotes.today(positions).forEach((position, ticks) -> series.put(position,
      ticks.stream().map(QuoteTick::information).toList()));
    if (positions.stream().anyMatch(position -> position.isin() != null &&
      !series.containsKey(position.id()))) {
      tradeRepublic.today(spaceId).forEach((position, ticks) ->
        series.putIfAbsent(position, ticks.stream()
          .map(TradeRepublicTick::information).toList()));
    }
    return series;
  }

  private ApiResponse seriesResponse(
    Map<UUID, List<Map<String, Object>>> series
  ) {
    return ApiResponse.success(Map.of("series", series.entrySet().stream()
      .map(entry -> Map.of("position", entry.getKey().toString(),
        "points", entry.getValue()))
      .toList()));
  }
}