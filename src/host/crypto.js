import { sha256 } from "@noble/hashes/sha256";
import { hmac } from "@noble/hashes/hmac";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";

const bytes = (value) =>
  typeof value === "string" ? utf8ToBytes(value) : value;
export const randomUUID = () => globalThis.crypto.randomUUID();
export const randomBytes = (length) => {
  const value = globalThis.crypto.getRandomValues(new Uint8Array(length));
  return {
    toString: (encoding) => {
      if (encoding !== "hex") throw Error("Unsupported encoding");
      return bytesToHex(value);
    },
  };
};
export function createHash(algorithm) {
  if (algorithm !== "sha256") throw Error("Unsupported hash");
  const chunks = [];
  return {
    update(value) {
      chunks.push(bytes(value));
      return this;
    },
    digest(encoding) {
      if (encoding !== "hex") throw Error("Unsupported encoding");
      const state = sha256.create();
      for (const chunk of chunks) state.update(chunk);
      return bytesToHex(state.digest());
    },
  };
}
export function createHmac(algorithm, key) {
  if (algorithm !== "sha256") throw Error("Unsupported hash");
  const state = hmac.create(sha256, bytes(key));
  return {
    update(value) {
      state.update(bytes(value));
      return this;
    },
    digest(encoding) {
      if (encoding !== "hex") throw Error("Unsupported encoding");
      return bytesToHex(state.digest());
    },
  };
}
