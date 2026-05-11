export interface AuthenticatorFlags {
  up: boolean;
  uv: boolean;
  be: boolean;
  bs: boolean;
  at: boolean;
  ed: boolean;
}

function base64UrlToBytes(b64url: string): Uint8Array {
  let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4 !== 0) b64 += '=';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function flagsFromByte(byte: number): AuthenticatorFlags {
  return {
    up: (byte & 0x01) !== 0,
    uv: (byte & 0x04) !== 0,
    be: (byte & 0x08) !== 0,
    bs: (byte & 0x10) !== 0,
    at: (byte & 0x40) !== 0,
    ed: (byte & 0x80) !== 0,
  };
}

export function parseFlagsFromAttestation(attestationObjectB64Url: string): AuthenticatorFlags | null {
  try {
    const bytes = base64UrlToBytes(attestationObjectB64Url);
    const authData = extractAuthDataFromAttestationObject(bytes);
    if (!authData || authData.length < 33) return null;
    return flagsFromByte(authData[32]!);
  } catch {
    return null;
  }
}

export function parseFlagsFromAuthenticatorData(authenticatorDataB64Url: string): AuthenticatorFlags | null {
  try {
    const bytes = base64UrlToBytes(authenticatorDataB64Url);
    if (bytes.length < 33) return null;
    return flagsFromByte(bytes[32]!);
  } catch {
    return null;
  }
}

function extractAuthDataFromAttestationObject(cbor: Uint8Array): Uint8Array | null {
  const reader = new CborReader(cbor);
  const map = reader.readMap();
  if (!map) return null;
  const authData = map.get('authData');
  if (!(authData instanceof Uint8Array)) return null;
  return authData;
}

class CborReader {
  private pos = 0;
  constructor(private readonly buf: Uint8Array) {}

  readMap(): Map<string, unknown> | null {
    const initial = this.readByte();
    const major = initial >> 5;
    if (major !== 5) return null;
    const length = this.readLength(initial & 0x1f);
    const out = new Map<string, unknown>();
    for (let i = 0; i < length; i++) {
      const key = this.readValue();
      const value = this.readValue();
      if (typeof key === 'string') out.set(key, value);
    }
    return out;
  }

  private readByte(): number {
    return this.buf[this.pos++]!;
  }

  private readBytes(n: number): Uint8Array {
    const slice = this.buf.subarray(this.pos, this.pos + n);
    this.pos += n;
    return slice;
  }

  private readLength(info: number): number {
    if (info < 24) return info;
    if (info === 24) return this.readByte();
    if (info === 25) return (this.readByte() << 8) | this.readByte();
    if (info === 26) {
      return (
        this.readByte() * 0x1000000 +
        (this.readByte() << 16) +
        (this.readByte() << 8) +
        this.readByte()
      );
    }
    if (info === 27) {
      let n = 0;
      for (let i = 0; i < 8; i++) n = n * 256 + this.readByte();
      return n;
    }
    throw new Error('Unsupported CBOR length info');
  }

  private readValue(): unknown {
    const initial = this.readByte();
    const major = initial >> 5;
    const info = initial & 0x1f;
    switch (major) {
      case 0:
        return this.readLength(info);
      case 1:
        return -1 - this.readLength(info);
      case 2: {
        const len = this.readLength(info);
        return this.readBytes(len).slice();
      }
      case 3: {
        const len = this.readLength(info);
        return new TextDecoder().decode(this.readBytes(len));
      }
      case 4: {
        const len = this.readLength(info);
        const arr: unknown[] = [];
        for (let i = 0; i < len; i++) arr.push(this.readValue());
        return arr;
      }
      case 5: {
        const len = this.readLength(info);
        const map = new Map<unknown, unknown>();
        for (let i = 0; i < len; i++) {
          const k = this.readValue();
          const v = this.readValue();
          map.set(k, v);
        }
        return map;
      }
      case 6: {
        this.readLength(info);
        return this.readValue();
      }
      case 7: {
        if (info === 20) return false;
        if (info === 21) return true;
        if (info === 22) return null;
        if (info === 23) return undefined;
        return null;
      }
      default:
        throw new Error('Unsupported CBOR major type');
    }
  }
}

