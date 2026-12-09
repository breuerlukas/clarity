package de.lukasbreuer.clarity.api.space.investment;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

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

  /**
   * Adds prices for the days that have none yet; days already known keep
   * theirs, since a price the owner entered wins over a fetched one.
   */
  public CompletableFuture<InvestmentPosition> backfill(
    InvestmentPosition position, Map<LocalDate, BigDecimal> prices
  ) {
    return priceRepository.findByPositionIdInOrderByDate(
        List.of(position.id()))
      .thenApply(known -> missing(position, prices, known))
      .thenCompose(priceRepository::saveAll)
      .thenApply(_ -> position);
  }

  private List<InvestmentPrice> missing(
    InvestmentPosition position, Map<LocalDate, BigDecimal> prices,
    List<InvestmentPrice> known
  ) {
    var knownDates = known.stream().map(InvestmentPrice::date)
      .collect(Collectors.toSet());
    return prices.entrySet().stream()
      .filter(price -> !knownDates.contains(price.getKey()))
      .map(price -> InvestmentPrice.create(UUID.randomUUID(), position.id(),
        price.getKey(), price.getValue()))
      .toList();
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