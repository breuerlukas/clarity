package de.lukasbreuer.clarity.api.space.investment.quote;

import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Today's course of positions from public quotes, for the depot's one-day
 * view. Kept five minutes per ISIN, so switching ranges does not reach the
 * exchange each time. Positions without an ISIN or without quotes are left
 * out.
 */
@Component
@RequiredArgsConstructor
public final class QuoteIntraday {
  private static final long KEEP_MILLIS = 5 * 60 * 1000;
  private final LangSchwarzQuotes quotes;
  private final Map<String, Answer> answers = new ConcurrentHashMap<>();

  private record Answer(long at, List<QuoteTick> ticks) {
  }

  public Map<UUID, List<QuoteTick>> today(List<InvestmentPosition> positions) {
    return positions.stream().filter(position -> position.isin() != null)
      .map(position -> Map.entry(position.id(), ticks(position.isin())))
      .filter(entry -> !entry.getValue().isEmpty())
      .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
  }

  private List<QuoteTick> ticks(String isin) {
    var kept = answers.get(isin);
    if (kept != null && System.currentTimeMillis() - kept.at() < KEEP_MILLIS) {
      return kept.ticks();
    }
    var ticks = quotes.today(isin);
    answers.put(isin, new Answer(System.currentTimeMillis(), ticks));
    return ticks;
  }
}