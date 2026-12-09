package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.investment.traderepublic.TradeRepublicFailure;
import de.lukasbreuer.clarity.api.web.response.ApiResponse;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

/**
 * Runs a call to Trade Republic off the request thread and turns its
 * failures into error codes: 8312 login rejected, 8313 session expired,
 * 8314 blocked by Trade Republic, 8315 not reachable.
 */
@Component
final class TradeRepublicErrors {
  private static final Map<String, Integer> CODES = Map.of("LOGIN", 8312,
    "EXPIRED", 8313, "BLOCKED", 8314, "CONNECTION", 8315);

  CompletableFuture<ApiResponse> guard(Supplier<ApiResponse> call) {
    return CompletableFuture.supplyAsync(call)
      .exceptionally(this::failureResponse);
  }

  private ApiResponse failureResponse(Throwable throwable) {
    var cause = throwable.getCause() == null ? throwable :
      throwable.getCause();
    return cause instanceof TradeRepublicFailure failure ?
      ApiResponse.error(CODES.get(failure.reason())) :
      ApiResponse.error(8315);
  }
}
