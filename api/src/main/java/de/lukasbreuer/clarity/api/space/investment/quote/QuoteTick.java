package de.lukasbreuer.clarity.api.space.investment.quote;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;

/**
 * An instrument's price in euros at one moment, in milliseconds since the
 * epoch. Its day is the trading day in Germany, where the quotes are from.
 */
public record QuoteTick(long time, BigDecimal price) {
  private static final ZoneId BERLIN = ZoneId.of("Europe/Berlin");

  public LocalDate date() {
    return Instant.ofEpochMilli(time).atZone(BERLIN).toLocalDate();
  }

  public Map<String, Object> information() {
    return Map.of("time", time, "price", price);
  }
}