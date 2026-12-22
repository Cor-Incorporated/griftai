/**
 * 申込みの内容の暗号化（AES-GCM）。cor-jp.com の contact-chat（storage.ts の encryptText）と同じ形
 * 「v1.<iv>.<暗号文>」で保存する。鍵は Pages のシークレット PII_ENCRYPTION_KEY。
 */
const VERSION = 'v1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function importKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptText(secret: string, plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await importKey(secret),
    new TextEncoder().encode(plaintext)
  );
  return `${VERSION}.${toBase64(iv)}.${toBase64(new Uint8Array(ciphertext))}`;
}

export function isEncrypted(stored: string): boolean {
  return stored.startsWith(`${VERSION}.`);
}

/** 暗号化を始める前の行（JSON のまま）は、そのまま返す。 */
export async function decryptStored(secret: string | undefined, stored: string): Promise<string> {
  if (!isEncrypted(stored)) return stored;
  if (!secret) throw new Error('encryption_key_unconfigured');
  const [, iv, ciphertext] = stored.split('.');
  if (!iv || !ciphertext) throw new Error('invalid_ciphertext');
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) },
    await importKey(secret),
    fromBase64(ciphertext)
  );
  return new TextDecoder().decode(plaintext);
}
