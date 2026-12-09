# Trade Republic

Trade Republic offers no public API and PSD2 covers no depots, so the depot
is read through the unofficial web access that app.traderepublic.com uses
(the same one the open-source client `pytr` uses). It is undocumented and
may break whenever Trade Republic changes it; positions then simply stop
updating and stay editable by hand.

## Login

The v2 web login: `POST /api/v2/auth/web/login` with phone number and PIN
starts a process, the owner confirms it in the app (or types a code when
`requiredAction` is `AUTHENTICATOR_VERIFICATION`), and the panel polls
`GET .../processes/{id}` until it is `CONFIRMED` or `COMPLETED`. The phone
stays logged in. The PIN only passes through and is never stored; the
session cookies are kept encrypted with `SecretBox`.

## Session

The web session lapses after about five minutes unless refreshed, so the
api refreshes every link every four minutes (`GET /api/v1/auth/web/session`).
How long Trade Republic lets a refreshed session live is not documented;
when it ends, the link turns `EXPIRED` and the owner logs in again.

## Reading the depot

Every hour, over `wss://api.traderepublic.com`: `compactPortfolioByType`
(positions grouped in `categories[].positions[]` with `isin`, `netSize`,
`averageBuyIn`), `instrument` per ISIN (`shortName`, `exchangeIds`) and
`ticker` on the first exchange (`last.price`). Positions are matched by ISIN
within the space; ones Trade Republic no longer reports are left alone.

## History

On the first read of a day the timeline (`timelineTransactions`, paged by
`cursors.after`) gives each ISIN's first buy: orders, savings plans,
round-ups and saveback, with the ISIN taken from the item's `icon`
(`logos/IE00B4L5Y983/v2`). From that day on `aggregateHistoryLight`
(`aggregates[].time` in ms, `.close`) fills in daily prices; days already
known keep theirs. `aggregateHistory` without `Light` is refused as an
unknown topic.

## One day

The depot's one-day view asks `aggregateHistoryLight` with range `1d`
live, per position, and keeps the answer five minutes. The panel sums it
up hour by hour.

## Errors

8310 no login running, 8311 phone or PIN malformed, 8312 login rejected,
8313 session ended, 8314 blocked (rate limit or bot protection), 8315 not
reachable.