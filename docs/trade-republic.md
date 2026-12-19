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

The panel offers the QR login first, which needs neither phone nor PIN:
`POST .../login/qr-challenges` without a body answers `challengeId` and
`qrCodePayload`, the text the QR code encodes. The owner scans it with the
phone's camera (the app has no scanner) and approves in the app. Polling
`GET .../qr-challenges/{id}` returns a renewed `qrCodePayload` while
waiting and a `processId` once scanned; from then on it is the same
process as above. A scanned challenge is single-use (409
`ALREADY_PROCESSED`), a lapsed one answers 404; both mean starting over.
The QR login ends after the same 24 hours as the one with phone and PIN.
This flow follows the open-source project Sure and has not been run
against a real account from Clarity yet.

## Session

The web session lapses after about five minutes unless refreshed, so the
api refreshes every link every four minutes (`GET /api/v1/auth/web/session`).
Refreshing renews only the short `tr_session` cookie. The `tr_refresh`
cookie is a JWT that ends 24 hours after the login and is never rotated, so
the link turns `EXPIRED` about once a day and the owner logs in again. No
web request is known to extend it; only the app login (device reset) lasts,
and that logs the phone out.

A 403 with `WAF_TOKEN_REQUIRED` or `MISSING_REQUIRED_HEADER` is the bot
protection, not an ended session: it counts as `BLOCKED` and keeps the
cookies, otherwise one blocked call would end the link hours early.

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