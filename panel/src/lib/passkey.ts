/**
 * Fingerprint or face login through WebAuthn. The device keeps the private
 * key; the api only ever sees the public key and signatures, as base64url
 * text. Discoverable passkeys let the login skip the name, and requiring
 * user verification is what makes the device ask for the fingerprint.
 */

const REMEMBERED = "clarity.passkey";

export function toBase64Url(buffer: ArrayBuffer): string {
  let text = "";
  for (const byte of new Uint8Array(buffer)) {
    text += String.fromCharCode(byte);
  }
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(text: string): ArrayBuffer {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(text.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0)).buffer;
}

/** Whether this browser can create passkeys at all; needs https or localhost. */
export function passkeysSupported(): boolean {
  return typeof window !== "undefined" && "PublicKeyCredential" in window && window.isSecureContext;
}

/** Set once this device holds a passkey, so the login offers it first. */
export function hasRememberedPasskey(): boolean {
  return localStorage.getItem(REMEMBERED) === "1";
}

export function rememberPasskey(remembered: boolean) {
  if (remembered) {
    localStorage.setItem(REMEMBERED, "1");
  } else {
    localStorage.removeItem(REMEMBERED);
  }
}

export interface NewPasskey {
  credential_id: string;
  public_key: string;
  algorithm: number;
  origin: string;
}

/** Asks the device for a new passkey; throws if the owner cancels. */
export async function createPasskey(name: string): Promise<NewPasskey> {
  const credential = (await navigator.credentials.create({
    publicKey: {
      rp: { name: "Clarity" },
      user: { id: new TextEncoder().encode("clarity-owner"), name, displayName: name },
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        userVerification: "required",
      },
      attestation: "none",
    },
  })) as PublicKeyCredential;
  const response = credential.response as AuthenticatorAttestationResponse;
  const publicKey = response.getPublicKey();
  if (!publicKey) {
    throw new Error("unsupported key");
  }
  return {
    credential_id: credential.id,
    public_key: toBase64Url(publicKey),
    algorithm: response.getPublicKeyAlgorithm(),
    origin: window.location.origin,
  };
}

export interface PasskeySignature {
  credential_id: string;
  client_data: string;
  authenticator_data: string;
  signature: string;
}

/** Lets the device sign the api's challenge after the fingerprint check. */
export async function signWithPasskey(challenge: string): Promise<PasskeySignature> {
  const credential = (await navigator.credentials.get({
    publicKey: { challenge: fromBase64Url(challenge), userVerification: "required" },
  })) as PublicKeyCredential;
  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    credential_id: credential.id,
    client_data: toBase64Url(response.clientDataJSON),
    authenticator_data: toBase64Url(response.authenticatorData),
    signature: toBase64Url(response.signature),
  };
}

/** The owner closed the fingerprint prompt; nothing to report. */
export function isCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotAllowedError";
}