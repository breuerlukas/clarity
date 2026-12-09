package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import de.lukasbreuer.clarity.api.log.Log;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.space.investment.InvestmentPositionRepository;
import lombok.RequiredArgsConstructor;
import org.json.JSONArray;
import org.json.JSONObject;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Today's course of every linked position, for the depot's one-day view.
 * Asked live and kept five minutes, so switching ranges does not reach
 * Trade Republic each time. Without a link, or when Trade Republic fails,
 * the answer is empty and the panel says so.
 * ponytail: reads the cookies without the sync's lock; a refresh at the
 * same moment can fail one request, which the next one repeats.
 */
@Component
@RequiredArgsConstructor
public final class TradeRepublicIntraday {
  private static final long KEEP_MILLIS = 5 * 60 * 1000;
  private final Log log;
  private final TradeRepublicLinkRepository linkRepository;
  private final TradeRepublicSessions sessions;
  private final InvestmentPositionRepository positionRepository;
  private final Map<UUID, Answer> answers = new ConcurrentHashMap<>();

  private record Answer(long at, Map<UUID, List<TradeRepublicTick>> ticks) {
  }

  public Map<UUID, List<TradeRepublicTick>> today(UUID spaceId) {
    var kept = answers.get(spaceId);
    if (kept != null && System.currentTimeMillis() - kept.at() < KEEP_MILLIS) {
      return kept.ticks();
    }
    var ticks = linkRepository.findById(spaceId).join()
      .filter(TradeRepublicLink::isConnected)
      .map(this::askSafely).orElse(Map.of());
    answers.put(spaceId, new Answer(System.currentTimeMillis(), ticks));
    return ticks;
  }

  private Map<UUID, List<TradeRepublicTick>> askSafely(
    TradeRepublicLink link
  ) {
    try (var socket = TradeRepublicSocket.open(sessions.cookies(link))) {
      return positionRepository.findBySpaceIdOrderByCreatedAt(link.spaceId())
        .join().stream().filter(position -> position.isin() != null)
        .collect(Collectors.toMap(InvestmentPosition::id,
          position -> ticks(socket, position.isin())));
    } catch (TradeRepublicFailure failure) {
      log.processError(failure);
      return Map.of();
    }
  }

  private List<TradeRepublicTick> ticks(
    TradeRepublicSocket socket, String isin
  ) {
    var instrument = socket.request(new JSONObject()
      .put("type", "instrument").put("id", isin));
    var exchange = instrument.optJSONArray("exchangeIds", new JSONArray())
      .optString(0, "LSX");
    return TradeRepublicHistory.create(socket).today(isin, exchange);
  }
}
