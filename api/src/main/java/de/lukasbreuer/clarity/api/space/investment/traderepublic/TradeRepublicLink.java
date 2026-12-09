package de.lukasbreuer.clarity.api.space.investment.traderepublic;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.experimental.Accessors;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * The Trade Republic depot linked to a space. The PIN is never stored: once
 * the session ends, the owner logs in again and confirms in the app. Status
 * is PENDING during the login, CONNECTED while the session lives and
 * EXPIRED once Trade Republic ends it.
 */
@Entity
@Table(name = "trade_republic_link")
@Getter
@Accessors(fluent = true)
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor(staticName = "create")
public final class TradeRepublicLink {
  @Id
  @Column(name = "space_id", nullable = false, updatable = false)
  private UUID spaceId;
  @Column(name = "device_id", nullable = false, updatable = false)
  private String deviceId;
  @Column(name = "status", nullable = false)
  private String status;
  @Column(name = "process_id")
  private String processId;
  @Column(name = "encrypted_cookies", length = 20000)
  private String encryptedCookies;
  @Column(name = "synced_at")
  private Long syncedAt;
  @Column(name = "last_error", length = 100)
  private String lastError;

  public void startLogin(String processId, String encryptedCookies) {
    this.status = "PENDING";
    this.processId = processId;
    this.encryptedCookies = encryptedCookies;
    this.lastError = null;
  }

  public void connect(String encryptedCookies) {
    this.status = "CONNECTED";
    this.processId = null;
    this.encryptedCookies = encryptedCookies;
  }

  public void keep(String encryptedCookies) {
    this.encryptedCookies = encryptedCookies;
  }

  public void expire() {
    this.status = "EXPIRED";
    this.encryptedCookies = null;
  }

  public void markSynced() {
    this.syncedAt = System.currentTimeMillis();
    this.lastError = null;
  }

  public void markFailed(String error) {
    this.lastError = error;
  }

  /**
   * The price history only needs fetching on the first read of a day.
   */
  public boolean readToday() {
    return syncedAt != null && Instant.ofEpochMilli(syncedAt)
      .atZone(ZoneId.systemDefault()).toLocalDate().equals(LocalDate.now());
  }

  public boolean isConnected() {
    return "CONNECTED".equals(status);
  }

  public Map<String, Object> information() {
    var information = new HashMap<String, Object>();
    information.put("status", status);
    information.put("synced_at", syncedAt);
    information.put("last_error", lastError);
    return information;
  }
}
