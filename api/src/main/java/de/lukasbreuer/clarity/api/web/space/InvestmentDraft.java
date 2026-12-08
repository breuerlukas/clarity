package de.lukasbreuer.clarity.api.web.space;

import de.lukasbreuer.clarity.api.space.investment.InvestmentPosition;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * A position as the panel sends it, checked: a name, an optional ISIN, a
 * quantity above zero with at most six decimals (brokers sell fractions),
 * and a buy price and current price per unit of at least zero with at most
 * four decimals.
 */
record InvestmentDraft(
  String name, String isin, BigDecimal quantity, BigDecimal buyPrice,
  BigDecimal price
) {
  private static final Pattern ISIN = Pattern.compile("[A-Z]{2}[A-Z0-9]{10}");
  private static final BigDecimal MAXIMUM = new BigDecimal("1000000000");

  static Optional<InvestmentDraft> parse(ApiRequestBody body) {
    var isin = body.getString("isin", 12).trim().toUpperCase();
    try {
      var draft = new InvestmentDraft(body.getString("name", 80).trim(),
        isin.isEmpty() ? null : isin,
        new BigDecimal(body.getString("quantity", 24)),
        new BigDecimal(body.getString("buy_price", 24)),
        new BigDecimal(body.getString("price", 24)));
      return Optional.of(draft).filter(InvestmentDraft::isValid);
    } catch (Exception exception) {
      return Optional.empty();
    }
  }

  private boolean isValid() {
    return !name.isEmpty() && (isin == null || ISIN.matcher(isin).matches()) &&
      quantity.signum() > 0 && fits(quantity, 6) && buyPrice.signum() >= 0 &&
      fits(buyPrice, 4) && price.signum() >= 0 && fits(price, 4);
  }

  private boolean fits(BigDecimal number, int decimals) {
    return number.stripTrailingZeros().scale() <= decimals &&
      number.compareTo(MAXIMUM) < 0;
  }

  InvestmentPosition create(UUID spaceId) {
    return InvestmentPosition.create(UUID.randomUUID(), spaceId, name, isin,
      quantity, buyPrice, price, LocalDate.now(), System.currentTimeMillis());
  }

  InvestmentPosition applyTo(InvestmentPosition position) {
    position.edit(name, isin, quantity, buyPrice, price, LocalDate.now());
    return position;
  }
}