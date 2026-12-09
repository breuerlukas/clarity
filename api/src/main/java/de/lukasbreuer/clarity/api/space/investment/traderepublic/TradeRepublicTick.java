package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import java.math.BigDecimal;
import java.util.Map;

/**
 * An instrument's price at one moment, in milliseconds since the epoch.
 */
public record TradeRepublicTick(long time, BigDecimal price) {
  public Map<String, Object> information() {
    return Map.of("time", time, "price", price);
  }
}
