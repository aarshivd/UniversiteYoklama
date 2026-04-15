'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Circle, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIconPng from 'leaflet/dist/images/marker-icon.png';
import markerIcon2xPng from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadowPng from 'leaflet/dist/images/marker-shadow.png';
import {
  Navigation,
  Target,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import type { LocationData } from '../types';
import { DEFAULT_CENTER } from '../types';

// Fix Leaflet default marker icon for Vite — import from package, no CDN
const defaultIcon = L.icon({
  iconUrl: markerIconPng,
  iconRetinaUrl: markerIcon2xPng,
  shadowUrl: markerShadowPng,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = defaultIcon;

// ═══════════════════════════════════════════════════════════════════════════════
// MAP CLICK HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

function MapClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAP CENTER UPDATER
// ═══════════════════════════════════════════════════════════════════════════════

function MapCenterUpdater({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  const prevCenter = useRef(center);

  useEffect(() => {
    if (prevCenter.current[0] !== center[0] || prevCenter.current[1] !== center[1]) {
      map.setView(center, zoom, { animate: true });
      prevCenter.current = center;
    }
  }, [center, zoom, map]);

  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOCATION PICKER
// ═══════════════════════════════════════════════════════════════════════════════

interface LocationPickerProps {
  value: LocationData;
  onChange: (location: LocationData) => void;
  tolerance?: number;
}

export default function LocationPicker({
  value,
  onChange,
  tolerance = 50,
}: LocationPickerProps) {
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset to default center on mount if no valid location
  useEffect(() => {
    if (value.latitude === 0 && value.longitude === 0) {
      onChange(DEFAULT_CENTER);
    }
  }, []);

  // Round coordinate to 6 decimal places (0.111m precision)
  const roundCoordinate = (coord: number): number => {
    return Math.round(coord * 1000000) / 1000000;
  };

  // Get current location
  const getCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Tarayıcınız konum hizmetlerini desteklemiyor');
      return;
    }

    setIsGettingLocation(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({
          latitude: roundCoordinate(position.coords.latitude),
          longitude: roundCoordinate(position.coords.longitude),
        });
        setIsGettingLocation(false);
      },
      () => {
        setError('Konum alınamadı. Lütfen konum izinlerini kontrol edin.');
        setIsGettingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, [onChange]);

  // Handle manual input
  const handleLatitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const lat = parseFloat(e.target.value);
    if (!isNaN(lat) && lat >= -90 && lat <= 90) {
      onChange({ ...value, latitude: roundCoordinate(lat) });
    }
  };

  const handleLongitudeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const lng = parseFloat(e.target.value);
    if (!isNaN(lng) && lng >= -180 && lng <= 180) {
      onChange({ ...value, longitude: roundCoordinate(lng) });
    }
  };

  // Handle map click
  const handleMapClick = (lat: number, lng: number) => {
    onChange({
      latitude: roundCoordinate(lat),
      longitude: roundCoordinate(lng),
    });
  };

  // Open in maps
  const openInMaps = () => {
    const url = `https://www.google.com/maps?q=${value.latitude},${value.longitude}`;
    window.open(url, '_blank');
  };

  const mapCenter: [number, number] = [value.latitude, value.longitude];

  return (
    <div className="space-y-4">
      {/* Interactive Map */}
      <div className="relative rounded-xl overflow-hidden border border-mtu-navy-200/30 dark:border-white/10" style={{ height: '280px' }}>
        <MapContainer
          center={mapCenter}
          zoom={16}
          scrollWheelZoom={true}
          attributionControl={false}
          style={{ height: '100%', width: '100%' }}
          className="rounded-xl z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={mapCenter} />
          <Circle
            center={mapCenter}
            radius={tolerance}
            pathOptions={{
              color: '#12A7CD',
              fillColor: '#12A7CD',
              fillOpacity: 0.15,
              weight: 2,
              dashArray: '6 4',
            }}
          />
          <MapClickHandler onClick={handleMapClick} />
          <MapCenterUpdater center={mapCenter} zoom={16} />
        </MapContainer>

        {/* Open in Google Maps button */}
        <div className="absolute top-3 right-3 z-[1000]">
          <Button
            variant="outline"
            size="sm"
            onClick={openInMaps}
            className="bg-white/90 dark:bg-mtu-navy-600/90 border-mtu-navy-200/40 dark:border-white/20 text-mtu-navy-700 dark:text-white shadow-md backdrop-blur-sm"
          >
            <Navigation className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Location Input */}
      <GlassCard variant="light" padding="md">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-mtu-navy-800 dark:text-white font-medium flex items-center gap-2">
            <Target className="w-4 h-4 text-mtu-turquoise-400" />
            Konum Bilgileri
          </h4>
          <Badge variant="primary" size="sm">
            {tolerance}m tolerans
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Enlem</label>
            <Input
              type="number"
              step="0.000001"
              min={-90}
              max={90}
              value={value.latitude}
              onChange={handleLatitudeChange}
              placeholder="36.896900"
            />
          </div>
          <div>
            <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">Boylam</label>
            <Input
              type="number"
              step="0.000001"
              min={-180}
              max={180}
              value={value.longitude}
              onChange={handleLongitudeChange}
              placeholder="34.636700"
            />
          </div>
        </div>

        {/* Get Current Location Button */}
        <Button
          variant="outline"
          onClick={getCurrentLocation}
          disabled={isGettingLocation}
          className="w-full border-mtu-navy-200/30 dark:border-white/20"
        >
          {isGettingLocation ? (
            <>
              <Spinner size="sm" className="mr-2" />
              Konum Alınıyor...
            </>
          ) : (
            <>
              Mevcut Konumu Kullan
            </>
          )}
        </Button>

        {/* Error message */}
        {error && (
          <p className="mt-2 text-sm text-mtu-orange-400">{error}</p>
        )}
      </GlassCard>
    </div>
  );
}
