'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Navigation,
  Target,
  Crosshair,
  Plus,
  Minus,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import type { LocationData } from '../types';
import { DEFAULT_CENTER } from '../types';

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
  const [zoomLevel, setZoomLevel] = useState(15);

  // Reset to default center on mount if no valid location
  useEffect(() => {
    if (value.latitude === 0 && value.longitude === 0) {
      onChange(DEFAULT_CENTER);
    }
  }, []);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 1, 20));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 1, 10));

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
      (_err) => {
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

  // Open in maps
  const openInMaps = () => {
    const url = `https://www.google.com/maps?q=${value.latitude},${value.longitude}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4">
      {/* Map Preview (Static) */}
      <div className="relative rounded-xl overflow-hidden bg-mtu-navy-100/60 dark:bg-mtu-navy-700 h-48 border border-mtu-navy-200/30 dark:border-white/10">
        {/* Static map background */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="w-12 h-12 text-mtu-turquoise-400 mx-auto mb-2" />
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
              {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
            </p>
          </div>
        </div>

        {/* Tolerance circle indicator */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-24 h-24 rounded-full border-2 border-dashed border-mtu-turquoise-400/50"
          />
        </div>

        {/* Zoom controls */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleZoomIn}
            className="bg-white/90 dark:bg-mtu-navy-600/90 border-mtu-navy-200/40 dark:border-white/20 text-mtu-navy-700 dark:text-white"
            aria-label="Yakınlaştır"
          >
            <Plus className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={handleZoomOut}
            className="bg-white/90 dark:bg-mtu-navy-600/90 border-mtu-navy-200/40 dark:border-white/20 text-mtu-navy-700 dark:text-white"
            aria-label="Uzaklaştır"
          >
            <Minus className="w-4 h-4" />
          </Button>
          <span className="text-xs text-center text-mtu-navy-600 dark:text-white/60 mt-1 font-medium">{zoomLevel}x</span>
        </div>

        {/* Actions overlay */}
        <div className="absolute top-2 right-2 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={openInMaps}
            className="bg-white/90 dark:bg-mtu-navy-600/90 border-mtu-navy-200/40 dark:border-white/20 text-mtu-navy-700 dark:text-white"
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
              <Crosshair className="w-4 h-4 mr-2" />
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
