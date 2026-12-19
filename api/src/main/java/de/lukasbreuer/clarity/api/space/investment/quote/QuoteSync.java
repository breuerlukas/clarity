package de.lukasbreuer.clarity.api.space.investment.quote;

import de.lukasbreuer.clarity.api.log.Log;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPositionRepository;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPriceHistory;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * Keeps the price of every position with an ISIN current from public
 * quotes, every quarter of an hour, so the depot moves without a broker
 * session; Trade Republic is only needed to learn which positions there
 * are. Days since the position was added that have no price yet are filled
 * in as well. A position without an ISIN, or one the exchange does not
 * know, keeps the price the owner entered.
 */
@Component
@RequiredArgsConstructor
public final class QuoteSync {
  private static final ZoneId BERLIN = ZoneId.of("Europe/Berlin");
  private final Log log;
  private final LangSchwarzQuotes quotes;
  private final InvestmentPositionRepository positionRepository;
  private final InvestmentPriceHistory priceHistory;

  @Scheduled(fixedDelay = 15, initialDelay = 2, timeUnit = TimeUnit.MINUTES)
  void syncAll() {
    positionRepository.findAll().join().stream()
      .filter(position -> position.isin() != null)
      .forEach(this::syncSafely);
  }

  /**
   * One position failing, as when it was deleted meanwhile, never stops
   * the others.
   */
  private void syncSafely(InvestmentPosition position) {
    try {
      var ticks = quotes.history(position.isin());
      if (!ticks.isEmpty()) {
        apply(position, ticks);
      }
    } catch (RuntimeException failure) {
      log.processError(failure);
    }
  }

  private void apply(InvestmentPosition position, List<QuoteTick> ticks) {
    var latest = ticks.getLast();
    position.quote(latest.price(), latest.date());
    positionRepository.save(position).join();
    priceHistory.record(position).join();
    priceHistory.backfill(position, daily(ticks, addedOn(position))).join();
  }

  private LocalDate addedOn(InvestmentPosition position) {
    return Instant.ofEpochMilli(position.createdAt()).atZone(BERLIN)
      .toLocalDate();
  }

  Map<LocalDate, BigDecimal> daily(List<QuoteTick> ticks, LocalDate since) {
    return ticks.stream().filter(tick -> !tick.date().isBefore(since))
      .collect(Collectors.toMap(QuoteTick::date, QuoteTick::price,
        (_, later) -> later));
  }
}