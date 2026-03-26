import { create } from 'zustand';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  isMockLocation: boolean;
  isWithinGeofence: boolean;
  distanceFromClassroom: number | null;
  setLocation: (lat: number, lng: number) => void;
  setMockDetected: (isMock: boolean) => void;
  setGeofenceStatus: (within: boolean, distance: number) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  latitude: null,
  longitude: null,
  isMockLocation: false,
  isWithinGeofence: false,
  distanceFromClassroom: null,
  setLocation: (lat, lng) => set({ latitude: lat, longitude: lng }),
  setMockDetected: (isMock) => set({ isMockLocation: isMock }),
  setGeofenceStatus: (within, distance) => set({ isWithinGeofence: within, distanceFromClassroom: distance }),
}));
