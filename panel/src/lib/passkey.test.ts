import { describe, expect, it } from "vitest";
import { fromBase64Url, toBase64Url } from "@/lib/passkey";

describe("base64url", () => {
  it("round-trips every byte without padding or url-unsafe characters", () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
    const text = toBase64Url(bytes.buffer);
    expect(text).not.toMatch(/[+/=]/);
    expect(new Uint8Array(fromBase64Url(text))).toEqual(bytes);
  });

  it("reads what the api and browsers write", () => {
    expect(new Uint8Array(fromBase64Url("_-8"))).toEqual(new Uint8Array([255, 239]));
  });
});