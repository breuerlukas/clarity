package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * An instrument's closing price on one day, from Trade Republic's history.
 */
public record TradeRepublicPrice(LocalDate date, BigDecimal price) {
}
