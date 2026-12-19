package de.lukasbreuer.clarity.api.space.investment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * An ETF or share the owner holds in a space: how many units, what one cost
 * on average and what one is worth now. Brokers offer no read access through
 * PSD2, so the owner keeps the position up to date, by hand or through
 * Trade Republic; with an ISIN its price follows public quotes. The panel
 * works out value and gain. The depot is not everyday money and stays out
 * of the spending room.
 */
@Entity
@Table(name = "investment_position")
@Getter
@Accessors(fluent = true)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(staticName = "create")
public final class InvestmentPosition {
  @Id
  @Column(name = "id", nullable = false, updatable = false)
  private UUID id;
  @Column(name = "space_id", nullable = false, updatable = false)
  private UUID spaceId;
  @Column(name = "name", nullable = false)
  private String name;
  @Column(name = "isin")
  private String isin;
  @Column(name = "quantity", nullable = false, precision = 19, scale = 6)
  private BigDecimal quantity;
  @Column(name = "buy_price", nullable = false, precision = 19, scale = 4)
  private BigDecimal buyPrice;
  @Column(name = "price", nullable = false, precision = 19, scale = 4)
  private BigDecimal price;
  @Column(name = "price_date", nullable = false)
  private LocalDate priceDate;
  @Column(name = "created_at", nullable = false, updatable = false)
  private long createdAt;

  /**
   * The price date only moves when the price itself changes, so it keeps
   * saying how old the price is.
   */
  public void edit(
    String name, String isin, BigDecimal quantity, BigDecimal buyPrice,
    BigDecimal price, LocalDate today
  ) {
    if (this.price.compareTo(price) != 0) {
      this.priceDate = today;
    }
    this.name = name;
    this.isin = isin;
    this.quantity = quantity;
    this.buyPrice = buyPrice;
    this.price = price;
  }

  /**
   * A fetched price with the trading day it is from, which may lie before
   * today on a weekend.
   */
  public void quote(BigDecimal price, LocalDate date) {
    this.price = price;
    this.priceDate = date;
  }

  public Map<String, Object> information() {
    var information = new HashMap<String, Object>();
    information.put("id", id.toString());
    information.put("space", spaceId.toString());
    information.put("name", name);
    information.put("isin", isin);
    information.put("quantity", quantity);
    information.put("buy_price", buyPrice);
    information.put("price", price);
    information.put("price_date", priceDate.toString());
    information.put("created_at", createdAt);
    return information;
  }
}