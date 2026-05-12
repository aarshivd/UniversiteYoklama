import { setDPoPNonce, getDPoPNonce } from '../security/dpopProof';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-uuid' }));
jest.mock('@noble/hashes/sha2.js', () => ({ sha256: jest.fn() }));
jest.mock('../security/dpopKeyStore', () => ({
  getDPoPKeyPair: jest.fn(),
  signDPoP: jest.fn(),
}));

describe('setDPoPNonce / getDPoPNonce (mobile)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setDPoPNonce(undefined);
    jest.setSystemTime(0);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns undefined when no nonce set', () => {
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('returns nonce after setting', () => {
    setDPoPNonce('test-nonce');
    expect(getDPoPNonce()).toBe('test-nonce');
  });

  it('clears nonce when set to undefined', () => {
    setDPoPNonce('some-nonce');
    setDPoPNonce(undefined);
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('nonce expires after 4 minutes', () => {
    setDPoPNonce('expiring');
    jest.advanceTimersByTime(4 * 60_000 + 1);
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('nonce is valid just before expiry', () => {
    setDPoPNonce('valid-nonce');
    jest.advanceTimersByTime(4 * 60_000 - 1);
    expect(getDPoPNonce()).toBe('valid-nonce');
  });
});
