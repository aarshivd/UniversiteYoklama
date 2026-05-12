import type { LocationResult } from '../location/locationService';

const mockPlatform = { OS: 'android' as string };

jest.mock('react-native', () => ({
  Platform: mockPlatform,
}));

describe('isMockLocation (android)', () => {
  beforeEach(() => {
    mockPlatform.OS = 'android';
    jest.resetModules();
  });

  it('returns true when isMock is true', () => {
    const { isMockLocation } = require('../security/mockDetector');
    const loc = { isMock: true } as LocationResult;
    expect(isMockLocation(loc)).toBe(true);
  });

  it('returns false when isMock is false', () => {
    const { isMockLocation } = require('../security/mockDetector');
    const loc = { isMock: false } as LocationResult;
    expect(isMockLocation(loc)).toBe(false);
  });

  it('returns false when isMock is undefined', () => {
    const { isMockLocation } = require('../security/mockDetector');
    const loc = {} as LocationResult;
    expect(isMockLocation(loc)).toBe(false);
  });
});

describe('isMockLocation (ios)', () => {
  beforeEach(() => {
    mockPlatform.OS = 'ios';
    jest.resetModules();
  });

  it('always returns false on ios regardless of isMock', () => {
    const { isMockLocation } = require('../security/mockDetector');
    const loc = { isMock: true } as LocationResult;
    expect(isMockLocation(loc)).toBe(false);
  });
});
