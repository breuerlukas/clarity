package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import de.lukasbreuer.clarity.api.log.Log;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.concurrent.TimeUnit;

/**
 * Keeps every linked session alive every four minutes, because Trade
 * Republic's web session lapses after about five, and reads the depots
 * every hour or when the owner asks. A session Trade Republic ends marks
 * the link EXPIRED, and the owner logs in again.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicSync {
  private final Log log;
  private final TradeRepublicLinkRepository linkRepository;
  private final TradeRepublicWeb web;
  private final TradeRepublicSessions sessions;
  private final TradeRepublicPositions positions;

  @Scheduled(fixedDelay = 4, initialDelay = 1, timeUnit = TimeUnit.MINUTES)
  void keepAlive() {
    linkRepository.findAll().join().stream()
      .filter(TradeRepublicLink::isConnected)
      .forEach(link -> runSafely(link, false));
  }

  @Scheduled(fixedDelay = 60, initialDelay = 3, timeUnit = TimeUnit.MINUTES)
  void syncAll() {
    linkRepository.findAll().join().stream()
      .filter(TradeRepublicLink::isConnected)
      .forEach(link -> runSafely(link, true));
  }

  /**
   * @return The link after the attempt, or null if the space has none
   */
  public TradeRepublicLink syncNow(UUID spaceId) {
    return linkRepository.findById(spaceId).join()
      .filter(TradeRepublicLink::isConnected)
      .map(link -> runSafely(link, true))
      .orElse(null);
  }

  /**
   * ponytail: one lock for all links, so a refresh and a sync never race
   * on the same cookies; per-link locks if several depots get slow.
   */
  private synchronized TradeRepublicLink runSafely(
    TradeRepublicLink link, boolean readDepot
  ) {
    var cookies = sessions.cookies(link);
    try {
      web.refresh(link.deviceId(), cookies);
      link.keep(sessions.seal(cookies));
      if (readDepot) {
        read(link, cookies);
      }
    } catch (TradeRepublicFailure failure) {
      fail(link, failure);
    }
    return linkRepository.save(link).join();
  }

  private void read(TradeRepublicLink link, TradeRepublicCookies cookies) {
    var account = web.securitiesAccount(link.deviceId(), cookies);
    try (var socket = TradeRepublicSocket.open(cookies)) {
      var holdings = TradeRepublicDepot.create(socket).holdings(account);
      positions.apply(link.spaceId(), holdings, link.readToday() ?
        Map.of() : histories(socket, holdings));
    }
    link.markSynced();
  }

  /**
   * Prices from each instrument's first buy on, so the depot curve starts
   * when the money went in. Instruments without a known buy (transferred
   * in) get none.
   */
  private Map<String, List<TradeRepublicPrice>> histories(
    TradeRepublicSocket socket, List<TradeRepublicHolding> holdings
  ) {
    var firstBuys = TradeRepublicTimeline.create(socket).firstBuys();
    var history = TradeRepublicHistory.create(socket);
    return holdings.stream().filter(held -> firstBuys.containsKey(held.isin()))
      .collect(Collectors.toMap(TradeRepublicHolding::isin, held ->
        historySafely(history, held, firstBuys.get(held.isin()))));
  }

  /**
   * A missing history only leaves the curve shorter, so it never stops the
   * units and prices of today from being saved.
   */
  private List<TradeRepublicPrice> historySafely(
    TradeRepublicHistory history, TradeRepublicHolding holding,
    LocalDate since
  ) {
    try {
      return history.since(holding.isin(), holding.exchange(), since);
    } catch (TradeRepublicFailure failure) {
      log.processError(failure);
      return List.of();
    }
  }

  private void fail(TradeRepublicLink link, TradeRepublicFailure failure) {
    log.processError(failure);
    if (failure.reason().equals("EXPIRED")) {
      link.expire();
    }
    link.markFailed(failure.reason());
  }
}
