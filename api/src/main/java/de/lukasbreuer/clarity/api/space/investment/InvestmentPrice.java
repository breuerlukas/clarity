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
import java.util.Map;
import java.util.UUID;

/**
 * The price of one position on one day, so the panel can draw how the depot
 * developed. One row per position and day; a later change that day
 * overwrites it.
 */
@Entity
@Table(name = "investment_price")
@Getter
@Accessors(fluent = true)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(staticName = "create")
public final class InvestmentPrice {
  @Id
  @Column(name = "id", nullable = false, updatable = false)
  private UUID id;
  @Column(name = "position_id", nullable = false, updatable = false)
  private UUID positionId;
  @Column(name = "date", nullable = false, updatable = false)
  private LocalDate date;
  @Column(name = "price", nullable = false, precision = 19, scale = 4)
  private BigDecimal price;

  public void change(BigDecimal price) {
    this.price = price;
  }

  public Map<String, Object> information() {
    return Map.of("position", positionId.toString(), "date", date.toString(),
      "price", price);
  }
}