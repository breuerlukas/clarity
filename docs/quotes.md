# Public quotes

Positions with an ISIN get their price from public quotes, so the depot
moves without a broker session. Trade Republic is only needed to learn
which positions there are (units, buy price).

- **Source:** the Lang & Schwarz exchange, through the JSON endpoints its
  own website (`www.ls-tc.de/_rpc/json`) uses. No account, no key, prices
  in euros. These endpoints are not a documented API and may change; all
  access is in `space/investment/quote/LangSchwarzQuotes`, the only class
  to touch then.
- **Lookup:** `/.lstc/instrument/search/main?q=<ISIN>` gives the
  `instrumentId`; `/instrument/chart/dataForInstrument?instrumentId=…&
  series=history|intraday&marketId=1&quotetype=mid` gives `[time ms,
  price]` pairs under `series.<name>.data`.
- **What leaves the server:** the ISINs of the positions, nothing else.
- **Schedule:** `QuoteSync` runs every 15 minutes. It sets each position's
  price to the latest quote with its trading day and fills in the days
  since the position was added that have no price yet. A price already
  stored for a past day stays.
- **Not covered:** a position without an ISIN, or one the exchange does
  not list, keeps the price entered by hand. A price entered by hand for a
  position with quotes is replaced at the next run.
- **One-day view:** `/investments/intraday/` answers from the quotes and
  asks Trade Republic only for positions they do not cover.
