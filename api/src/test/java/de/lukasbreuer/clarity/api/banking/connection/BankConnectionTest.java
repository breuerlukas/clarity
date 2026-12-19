package de.lukasbreuer.clarity.api.banking.connection;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

final class BankConnectionTest {
  @Test
  void manualConnectionIsNeverSynced() {
    var manual = BankConnection.manual(UUID.randomUUID(), "Bausparkasse");
    assertTrue(manual.isManual());
    assertFalse(manual.isValid());
  }

  @Test
  void bankConnectionIsNotManual() {
    var bank = BankConnection.create(UUID.randomUUID(), "session", "Openbank",
      "DE", Long.MAX_VALUE, 0, UUID.randomUUID());
    assertFalse(bank.isManual());
    assertTrue(bank.isValid());
  }
}