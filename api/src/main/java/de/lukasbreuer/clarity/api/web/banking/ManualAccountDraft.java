package de.lukasbreuer.clarity.api.web.banking;

import de.lukasbreuer.clarity.api.banking.account.BankAccount;
import de.lukasbreuer.clarity.api.banking.connection.BankConnection;
import de.lukasbreuer.clarity.api.web.request.ApiRequestBody;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

/**
 * An account kept by hand as the panel sends it, checked: where it is
 * held, its name, and a balance in euros with at most two decimals, which
 * may be negative for a loan or an overdrawn account.
 */
record ManualAccountDraft(
  String bank, String name, BigDecimal balance, boolean spending
) {
  private static final String MANUAL_UID = "manual";
  private static final BigDecimal MAXIMUM = new BigDecimal("1000000000");

  static Optional<ManualAccountDraft> parse(ApiRequestBody body) {
    return balance(body).map(balance -> new ManualAccountDraft(
        body.getString("bank", 60).trim(), body.getString("name", 60).trim(),
        balance, body.getBoolean("spending")))
      .filter(draft -> !draft.bank().isEmpty() && !draft.name().isEmpty());
  }

  static Optional<BigDecimal> balance(ApiRequestBody body) {
    try {
      return Optional.of(new BigDecimal(body.getString("balance", 24)))
        .filter(balance -> balance.stripTrailingZeros().scale() <= 2)
        .filter(balance -> balance.abs().compareTo(MAXIMUM) < 0);
    } catch (NumberFormatException _) {
      return Optional.empty();
    }
  }

  BankConnection connection(UUID spaceId) {
    return BankConnection.manual(spaceId, bank);
  }

  BankAccount account(BankConnection connection) {
    return BankAccount.create(UUID.randomUUID(), connection.id(), MANUAL_UID,
      null, name, "EUR", balance, 0, 0, null, spending, null, null);
  }
}