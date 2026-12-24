import { randomBytes } from "node:crypto";

interface Asn1Node {
  tag: number;
  start: number;
  length: number;
  end: number;
}

function readAsn1Node(bytes: Uint8Array, offset: number): Asn1Node {
  if (offset >= bytes.length) {
    throw new Error("DER inválido: offset fora dos limites.");
  }
  const tag = bytes[offset];
  const firstLen = bytes[offset + 1];
  if (firstLen === undefined) {
    throw new Error("DER inválido: comprimento ausente.");
  }

  let length = 0;
  let contentStart = offset + 2;

  if ((firstLen & 0x80) === 0) {
    length = firstLen;
  } else {
    const numOctets = firstLen & 0x7f;
    if (numOctets === 0 || numOctets > 4 || contentStart + numOctets > bytes.length) {
      throw new Error("DER inválido: comprimento estendido incorreto.");
    }
    for (let i = 0; i < numOctets; i += 1) {
      length = (length << 8) | bytes[contentStart + i];
    }
    contentStart += numOctets;
  }

  const end = contentStart + length;
  if (end > bytes.length) {
    throw new Error("DER inválido: nó ultrapassa o buffer.");
  }

  return { tag, start: contentStart, length, end };
}

const BIGINT_ZERO = BigInt(0);
const BIGINT_ONE = BigInt(1);
const BIGINT_EIGHT = BigInt(8);
const BIGINT_BYTE_MASK = BigInt(0xff);

function bytesToBigInt(bytes: Uint8Array): bigint {
  let result = BIGINT_ZERO;
  for (const byte of bytes) {
    result = (result << BIGINT_EIGHT) | BigInt(byte);
  }
  return result;
}

function bigIntToFixedBytes(value: bigint, size: number): Uint8Array {
  const out = new Uint8Array(size);
  let current = value;
  for (let i = size - 1; i >= 0; i -= 1) {
    out[i] = Number(current & BIGINT_BYTE_MASK);
    current >>= BIGINT_EIGHT;
  }
  return out;
}

function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  if (modulus === BIGINT_ONE) return BIGINT_ZERO;
  let result = BIGINT_ONE;
  let b = ((base % modulus) + modulus) % modulus;
  let e = exponent;
  while (e > BIGINT_ZERO) {
    if (e & BIGINT_ONE) {
      result = (result * b) % modulus;
    }
    e >>= BIGINT_ONE;
    b = (b * b) % modulus;
  }
  return result;
}

function pemToDerBytes(pem: string): Uint8Array {
  const base64 = pem
    .replace(/-----BEGIN [A-Z0-9 ]+-----/g, "")
    .replace(/-----END [A-Z0-9 ]+-----/g, "")
    .replace(/\s+/g, "");
  if (!base64) {
    throw new Error("Chave pública RSA vazia.");
  }
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/**
 * Lê um SPKI X.509 PEM (ou PKCS#1 RSAPublicKey PEM) e extrai módulo `n`,
 * expoente `e` e tamanho em bytes `keyBytes`.
 */
function parseRsaPublicKeyPem(pem: string): {
  n: bigint;
  e: bigint;
  keyBytes: number;
} {
  const der = pemToDerBytes(pem);
  const outer = readAsn1Node(der, 0);
  if (outer.tag !== 0x30) {
    throw new Error("Chave pública RSA inválida: esperado SEQUENCE raiz.");
  }

  const first = readAsn1Node(der, outer.start);
  let rsaSeqStart: number;

  if (first.tag === 0x02) {
    // PKCS#1 RSAPublicKey direta: SEQUENCE { INTEGER n, INTEGER e }
    rsaSeqStart = outer.start;
  } else if (first.tag === 0x30) {
    // X.509 SPKI: SEQUENCE { AlgorithmIdentifier, BIT STRING { SEQUENCE { n, e } } }
    const bitString = readAsn1Node(der, first.end);
    if (bitString.tag !== 0x03 || bitString.length < 2) {
      throw new Error("Chave pública RSA inválida: BIT STRING ausente.");
    }
    // Primeiro byte do BIT STRING indica bits não usados (0x00).
    const innerSeq = readAsn1Node(der, bitString.start + 1);
    if (innerSeq.tag !== 0x30) {
      throw new Error("Chave pública RSA inválida: SEQUENCE interna ausente.");
    }
    rsaSeqStart = innerSeq.start;
  } else {
    throw new Error("Formato de chave pública RSA não reconhecido.");
  }

  const nNode = readAsn1Node(der, rsaSeqStart);
  const eNode = readAsn1Node(der, nNode.end);
  if (nNode.tag !== 0x02 || eNode.tag !== 0x02) {
    throw new Error("Chave pública RSA inválida: módulo ou expoente ausentes.");
  }

  let nSlice = der.subarray(nNode.start, nNode.end);
  while (nSlice.length > 1 && nSlice[0] === 0x00) {
    nSlice = nSlice.subarray(1);
  }
  const eSlice = der.subarray(eNode.start, eNode.end);

  const n = bytesToBigInt(nSlice);
  const e = bytesToBigInt(eSlice);
  return { n, e, keyBytes: nSlice.length };
}

function pkcs1PadType2(message: Uint8Array, keyBytes: number): Uint8Array {
  if (message.length > keyBytes - 11) {
    throw new Error("Senha muito longa para criptografia RSA PKCS#1 v1.5.");
  }

  const padded = new Uint8Array(keyBytes);
  padded[0] = 0x00;
  padded[1] = 0x02;

  const padLen = keyBytes - message.length - 3;
  let offset = 2;
  while (offset < 2 + padLen) {
    const chunk = randomBytes(Math.max(16, 2 + padLen - offset));
    for (let i = 0; i < chunk.length && offset < 2 + padLen; i += 1) {
      if (chunk[i] !== 0x00) {
        padded[offset] = chunk[i];
        offset += 1;
      }
    }
  }

  padded[2 + padLen] = 0x00;
  padded.set(message, 3 + padLen);
  return padded;
}

/**
 * Criptografa a senha usando RSAES-PKCS1-v1_5 compatível com JSEncrypt
 * (usado pelo portal Lyceum da UEMG) e 100% compatível com Cloudflare workerd.
 */
export function encryptLyceumPassword(
  password: string,
  publicKeyPem: string
): string {
  const { n, e, keyBytes } = parseRsaPublicKeyPem(publicKeyPem);
  const message = new Uint8Array(Buffer.from(password, "utf8"));
  const em = pkcs1PadType2(message, keyBytes);
  const m = bytesToBigInt(em);
  const c = modPow(m, e, n);
  const cipherBytes = bigIntToFixedBytes(c, keyBytes);
  return Buffer.from(cipherBytes).toString("base64");
}
