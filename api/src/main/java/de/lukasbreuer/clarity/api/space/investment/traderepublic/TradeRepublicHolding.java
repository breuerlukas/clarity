package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import java.math.BigDecimal;

/**
 * One position as Trade Republic reports it, prices per unit in euros, and
 * the exchange its price comes from.
 */
public record TradeRepublicHolding(
  String isin, String name, BigDecimal quantity, BigDecimal buyPrice,
  BigDecimal price, String exchange
) {
}
