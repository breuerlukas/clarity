package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.SpaceRepository;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPositionRepository;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPrice;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPriceHistory;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;
import de.lukasbreuer.clarity.api.web.request.UuidParameter;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;

/**
 * The ETF and share positions of a space with their daily prices: list,
 * create, change and delete them. Saving a position records its price for
 * the day. Error codes: 5001 unknown space, 8300 unknown position, 8301
 * invalid position.
 */
@RestController
@RequiredArgsConstructor
public final class InvestmentController {
  private final SpaceRepository spaceRepository;
  private final InvestmentPositionRepository positionRepository;
  private final InvestmentPriceHistory priceHistory;

  @RequestMapping(path = "/investments/", method = RequestMethod.GET)
  public CompletableFuture<ApiResponse> findPositions(
    @RequestParam("space") String space
  ) {
    var spaceId = UuidParameter.parse(space);
    if (spaceId.isEmpty()) {
      return ApiResponse.error(5001).future();
    }
    return positionRepository.findBySpaceIdOrderByCreatedAt(spaceId.get())
      .thenCompose(positions -> priceHistory.prices(positions)
        .thenApply(prices -> positionsResponse(positions, prices)));
  }

  private ApiResponse positionsResponse(
    List<InvestmentPosition> positions, List<InvestmentPrice> prices
  ) {
    return ApiResponse.success(Map.of(
      "positions", positions.stream().map(InvestmentPosition::information)
        .toList(),
      "prices", prices.stream().map(InvestmentPrice::information).toList()));
  }

  @RequestMapping(path = "/investments/create/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> create(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var spaceId = body.getUUID("space");
    var draft = InvestmentDraft.parse(body);
    if (spaceId == null) {
      return ApiResponse.error(5001).future();
    }
    if (draft.isEmpty()) {
      return ApiResponse.error(8301).future();
    }
    return spaceRepository.existsById(spaceId)
      .thenCompose(exists -> exists ?
        save(draft.get().create(spaceId)) :
        ApiResponse.error(5001).future());
  }

  @RequestMapping(path = "/investments/update/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> update(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var body = ApiRequestBody.of(payload, response);
    var positionId = body.getUUID("id");
    var draft = InvestmentDraft.parse(body);
    if (positionId == null) {
      return ApiResponse.error(8300).future();
    }
    if (draft.isEmpty()) {
      return ApiResponse.error(8301).future();
    }
    return positionRepository.findById(positionId)
      .thenCompose(position -> position.map(draft.get()::applyTo)
        .map(this::save)
        .orElse(ApiResponse.error(8300).future()));
  }

  private CompletableFuture<ApiResponse> save(InvestmentPosition position) {
    return positionRepository.save(position)
      .thenCompose(priceHistory::record).thenApply(saved ->
      ApiResponse.success(Map.of("position", saved.information())));
  }

  @RequestMapping(path = "/investments/delete/", method = RequestMethod.POST)
  public CompletableFuture<ApiResponse> delete(
    @RequestBody String payload, HttpServletResponse response
  ) {
    var positionId = ApiRequestBody.of(payload, response).getUUID("id");
    if (positionId == null) {
      return ApiResponse.error(8300).future();
    }
    return positionRepository.findById(positionId).thenCompose(this::delete);
  }

  private CompletableFuture<ApiResponse> delete(
    Optional<InvestmentPosition> position
  ) {
    return position.map(found -> positionRepository.delete(found)
        .thenApply(_ -> forgotten(found)))
      .orElse(ApiResponse.error(8300).future());
  }

  private ApiResponse forgotten(InvestmentPosition position) {
    priceHistory.forget(position);
    return ApiResponse.success();
  }
}