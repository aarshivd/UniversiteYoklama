import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setDPoPNonce, getDPoPNonce, _testResetDPoPState } from '../dpopProof';

beforeEach(() => {
  _testResetDPoPState();
  vi.useRealTimers();
});

describe('setDPoPNonce / getDPoPNonce', () => {
  it('returns undefined when no nonce set', () => {
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('returns nonce after setting', () => {
    setDPoPNonce('test-nonce-value');
    expect(getDPoPNonce()).toBe('test-nonce-value');
  });

  it('clears nonce when set to undefined', () => {
    setDPoPNonce('some-nonce');
    setDPoPNonce(undefined);
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('nonce expires after ttl', () => {
    vi.useFakeTimers();
    setDPoPNonce('expiring-nonce', 1000);
    vi.advanceTimersByTime(1001);
    expect(getDPoPNonce()).toBeUndefined();
  });

  it('nonce remains valid before ttl expires', () => {
    vi.useFakeTimers();
    setDPoPNonce('valid-nonce', 5000);
    vi.advanceTimersByTime(4999);
    expect(getDPoPNonce()).toBe('valid-nonce');
  });

  it('overwrites an existing nonce when set again', () => {
    vi.useFakeTimers();
    setDPoPNonce('first-nonce', 10000);
    vi.advanceTimersByTime(100);
    setDPoPNonce('second-nonce', 10000);
    expect(getDPoPNonce()).toBe('second-nonce');
  });

  it('replaces expired nonce with new one', () => {
    vi.useFakeTimers();
    setDPoPNonce('old-nonce', 500);
    vi.advanceTimersByTime(501);
    expect(getDPoPNonce()).toBeUndefined();
    setDPoPNonce('new-nonce', 10000);
    expect(getDPoPNonce()).toBe('new-nonce');
  });
});

describe('_testResetDPoPState', () => {
  it('clears nonce state', () => {
    setDPoPNonce('nonce');
    _testResetDPoPState();
    expect(getDPoPNonce()).toBeUndefined();
  });
});
