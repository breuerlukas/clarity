# Manual accounts

An account the owner keeps by hand, for money no bank connection reads
(a building-society contract, an account abroad, a loan).

- It is stored like any other account: one `bank_connection` row with the
  session id `manual` and `valid_until = 0`, and one `bank_account` row
  under it. Everything that lists accounts shows it without knowing the
  difference.
- Because its consent never was valid, the sync skips it and no consent
  notification is sent for it. `BankConnection.isManual()` tells it apart
  where that matters: removing it does not call Enable Banking.
- `POST /accounts/manual/create/` (`space`, `bank`, `name`, `balance`,
  `spending`) creates one, `POST /accounts/manual/balance/` (`id`,
  `balance`) changes its balance. It is removed with
  `POST /connections/delete/`, hidden and moved like any account.
- It has a balance only. There are no bookings on it, so it does not show
  up in transactions, statistics or the balance curve's history.
