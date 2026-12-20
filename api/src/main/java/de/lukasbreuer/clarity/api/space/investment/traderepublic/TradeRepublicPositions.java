package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPositionRepository;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPriceHistory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Writes Trade Republic's holdings into the space's positions, matched by
 * ISIN: known positions get units and buy price, new ones are added with
 * Trade Republic's price, together with the earlier prices it knows.
 * Known positions keep their price, which QuoteSync takes from Lang &
 * Schwarz with the trading day it is from: Trade Republic's ticker carries
 * no such day and differs by the spread, so stamping it with today made a
 * closed weekend look like a loss. Positions Trade Republic no longer
 * reports are left alone, since the owner may keep them by hand.
 * ponytail: an instrument Lang & Schwarz does not list keeps the price it
 * was added with; date the ticker's price if such a position shows up.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicPositions {
  private final InvestmentPositionRepository positionRepository;
  private final InvestmentPriceHistory priceHistory;

  public void apply(
    UUID spaceId, List<TradeRepublicHolding> holdings,
    Map<String, List<TradeRepublicPrice>> histories
  ) {
    var positions = positionRepository.findBySpaceIdOrderByCreatedAt(spaceId)
      .join();
    holdings.forEach(holding -> positionRepository
      .save(updated(spaceId, positions, holding))
      .thenCompose(priceHistory::record)
      .thenCompose(saved -> priceHistory.backfill(saved,
        histories.getOrDefault(holding.isin(), List.of()).stream()
          .collect(Collectors.toMap(TradeRepublicPrice::date,
            TradeRepublicPrice::price, (first, _) -> first))))
      .join());
  }

  private InvestmentPosition updated(
    UUID spaceId, List<InvestmentPosition> positions,
    TradeRepublicHolding holding
  ) {
    var position = positions.stream()
      .filter(known -> Objects.equals(known.isin(), holding.isin()))
      .findFirst()
      .orElseGet(() -> InvestmentPosition.create(UUID.randomUUID(), spaceId,
        holding.name(), holding.isin(), holding.quantity(),
        holding.buyPrice(), holding.price(), LocalDate.now(),
        System.currentTimeMillis()));
    position.edit(position.name(), holding.isin(), holding.quantity(),
      holding.buyPrice(), position.price(), LocalDate.now());
    return position;
  }
}
