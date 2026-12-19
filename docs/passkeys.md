# Fingerprint login (passkeys)

The owner can sign in with the fingerprint (or face, or device PIN) instead
of name, password and authenticator code. Under the hood this is a WebAuthn
passkey, verified by the api with the JDK alone, without a WebAuthn library.

## Using it

1. Sign in normally on the phone, ideally in the installed PWA.
2. Settings → Security → Fingerprint → *Add device*, enter the current
   password, touch the sensor.
3. From then on the login page shows *Sign in with fingerprint* above the
   fields on that device.

Each device gets its own passkey; the list under Settings → Security shows
them and removes one that is lost.

## Requirements

- **HTTPS.** Browsers offer WebAuthn only in a secure context: the Caddy
  setup from `server.md` or `localhost`. With `CLARITY_TLS=tls internal` the
  phone has to trust Caddy's root certificate, or the browser refuses.
- **The same address.** A passkey is bound to the origin it was made on
  (scheme, host and port). Moving Clarity to another domain or port means
  adding the devices again.
- A platform authenticator: a fingerprint sensor or face unlock on the phone,
  Touch ID, Windows Hello. Security keys are not offered on purpose
  (`authenticatorAttachment: "platform"`).

## Why it is as safe as password plus code

- Possession of the device plus the fingerprint check are the two factors.
  The api only accepts assertions with the *user verified* flag set, so a
  device that skipped the fingerprint does not get in.
- Only the public key is stored (`owner_passkey`); a leaked database hands
  out no login.
- Every login signs a fresh challenge that works once and for five minutes
  (`PasskeyChallenges`), so a recorded login cannot be replayed.
- The signed client data must name the passkey's origin and the type
  `webauthn.get`; a phishing site on another domain gets nothing usable.
- Adding a passkey needs the current password, so a stolen session alone
  cannot plant a lasting way in. Failed passkey logins count towards the same
  15 minute lockout as wrong passwords.

## What the api checks

`PasskeyAssertion` verifies, for the passkey with the given credential id:

1. `clientDataJSON.type` is `webauthn.get`, `origin` equals the stored one,
   `challenge` was issued and not used yet.
2. The authenticator data starts with SHA-256 of the relying party id (the
   host of the origin) and has the flags *user present* and *user verified*.
3. The signature over `authenticatorData ‖ SHA-256(clientDataJSON)` checks
   out with the stored key: ES256 (`SHA256withECDSA`, DER signature) or
   RS256.

Registration skips attestation (`attestation: "none"`): the panel reads the
public key with `getPublicKey()` (X.509 SubjectPublicKeyInfo) and
`getPublicKeyAlgorithm()`, so no CBOR parsing is needed. That is safe here
because adding a passkey already requires the owner's session and password.

## Demo

The demo lists no passkeys and answers adding one or a fingerprint login with
error `9000`.