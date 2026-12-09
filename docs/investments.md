# Investments

The depot page lists ETF and share positions per space and shows their value
and gain; the overview shows the total next to the accounts.

## Why the owner enters positions

PSD2 only covers payment accounts, so Enable Banking returns no securities
positions. Brokers like Trade Republic offer no public API either; the
unofficial clients log in with the phone number and PIN and sign the phone
out, which does not fit a read-only, self-hosted tool. A position is
therefore entered once (name, optional ISIN, units, average buy price) and
changed when buying or selling.

## Prices

For now the owner updates the current price by hand; `price_date` records
when it last changed so the page can say how old it is. Fetching prices by
ISIN from a quote service is the next step and would run in the api only,
because the panel loads nothing from third parties.

## Price history

Every save records the position's price for that day in `investment_price`
(one row per position and day, a second change that day overwrites it).
The depot curve carries each price forward until the next one and uses
today's units for every day, since buys and sells have no history yet.

## What counts where

The depot is not everyday money: it stays out of the spending room and the
monthly budget. Value is `units × price`, gain is value minus
`units × buy price`, both in euros.