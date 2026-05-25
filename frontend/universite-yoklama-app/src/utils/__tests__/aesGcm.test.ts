import { getNow } from '@/utils/timeUtils';
import { describe, it, expect } from 'vitest';
import { encryptWithPin, decryptWithPin, buildRecoveryKitText, AesGcmError } from '../aesGcm';

describe('encryptWithPin / decryptWithPin', () => {
  it('roundtrip: encrypts and decrypts back to original', async () => {
    const plain = 'secret message for yoklama';
    const pin = '1234';
    const encrypted = await encryptWithPin(plain, pin);
    const decrypted = await decryptWithPin(encrypted, pin);
    expect(decrypted).toBe(plain);
  });

  it('produces different ciphertext for same input (random IV)', async () => {
    const plain = 'same input';
    const pin = 'abcd';
    const e1 = await encryptWithPin(plain, pin);
    const e2 = await encryptWithPin(plain, pin);
    expect(e1).not.toBe(e2);
  });

  it('decryption fails with wrong pin', async () => {
    const encrypted = await encryptWithPin('hello', '1234');
    await expect(decryptWithPin(encrypted, '9999')).rejects.toBeInstanceOf(AesGcmError);
  });

  it('decryption fails with corrupted ciphertext', async () => {
    await expect(decryptWithPin('bm90YmFzZTY0', '1234')).rejects.toBeInstanceOf(AesGcmError);
  });

  it('rejects pin shorter than 4 characters', async () => {
    await expect(encryptWithPin('data', '123')).rejects.toBeInstanceOf(AesGcmError);
  });

  it('encrypts empty string', async () => {
    const encrypted = await encryptWithPin('', '1234');
    const decrypted = await decryptWithPin(encrypted, '1234');
    expect(decrypted).toBe('');
  });

  it('encrypts unicode content', async () => {
    const plain = 'Türkçe içerik: öğrenci yoklaması';
    const pin = 'pin1';
    const encrypted = await encryptWithPin(plain, pin);
    const decrypted = await decryptWithPin(encrypted, pin);
    expect(decrypted).toBe(plain);
  });

  it('encrypted output is base64 string', async () => {
    const encrypted = await encryptWithPin('test', '1234');
    expect(() => atob(encrypted)).not.toThrow();
  });
});

describe('buildRecoveryKitText', () => {
  it('includes all provided codes', () => {
    const codes = ['code-alpha', 'code-beta', 'code-gamma'];
    const result = buildRecoveryKitText(codes, getNow().toISOString());
    for (const code of codes) {
      expect(result).toContain(code);
    }
  });

  it('includes header markers', () => {
    const result = buildRecoveryKitText(['c1'], getNow().toISOString());
    expect(result).toContain('MTÜ Yoklama');
    expect(result).toContain('ENCRYPTED KIT BELOW');
  });

  it('handles empty code array', () => {
    const result = buildRecoveryKitText([], getNow().toISOString());
    expect(result).toContain('MTÜ Yoklama');
  });
});
