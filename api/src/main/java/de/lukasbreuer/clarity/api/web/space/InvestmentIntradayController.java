package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicIntraday;
import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicTick;
import de.lukasbreuer.clarity.api.web.request.UuidParameter;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Today's course of each position, for the depot's one-day view: a list of
 * series, one per position Trade Republic knows, empty without a link.
 * Error code 5001 unknown space.
 */
@RestController
@RequiredArgsConstructor
public final class InvestmentIntradayController {
  private final TradeRepublicIntraday intraday;

  @RequestMapping(path = "/investments/intraday/", method = RequestMethod.GET)
  public CompletableFuture<ApiResponse> today(
    @RequestParam("space") String space
  ) {
    return UuidParameter.parse(space)
      .map(spaceId -> CompletableFuture.supplyAsync(() ->
        seriesResponse(intraday.today(spaceId))))
      .orElse(ApiResponse.error(5001).future());
  }

  private ApiResponse seriesResponse(Map<UUID, List<TradeRepublicTick>> ticks) {
    return ApiResponse.success(Map.of("series", ticks.entrySet().stream()
      .map(entry -> Map.of("position", entry.getKey().toString(),
        "points", entry.getValue().stream()
          .map(TradeRepublicTick::information).toList()))
      .toList()));
  }
}
