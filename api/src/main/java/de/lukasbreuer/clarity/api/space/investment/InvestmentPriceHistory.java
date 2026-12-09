package de.lukasbreuer.clarity.api.space.investment;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Keeps the daily prices of positions: records today's price whenever a
 * position is saved, and hands out the prices of a set of positions.
 */
@Component
@RequiredArgsConstructor
public final class InvestmentPriceHistory {
  private final InvestmentPriceRepository priceRepository;

  public CompletableFuture<InvestmentPosition> record(
    InvestmentPosition position
  ) {
    return priceRepository.findByPositionIdAndDate(position.id(),
        position.priceDate())
      .thenApply(existing -> existing.map(price -> changed(price, position))
        .orElseGet(() -> InvestmentPrice.create(UUID.randomUUID(),
          position.id(), position.priceDate(), position.price())))
      .thenCompose(priceRepository::save)
      .thenApply(_ -> position);
  }

  private InvestmentPrice changed(
    InvestmentPrice price, InvestmentPosition position
  ) {
    price.change(position.price());
    return price;
  }

  public CompletableFuture<List<InvestmentPrice>> prices(
    List<InvestmentPosition> positions
  ) {
    return priceRepository.findByPositionIdInOrderByDate(
      positions.stream().map(InvestmentPosition::id).toList());
  }

  public void forget(InvestmentPosition position) {
    priceRepository.deleteByPositionId(position.id());
  }
}