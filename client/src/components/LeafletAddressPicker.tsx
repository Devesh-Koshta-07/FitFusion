import React, { useEffect, useRef, useState } from 'react';

interface LeafletAddressPickerProps {
  value: {
    lat?: number;
    lng?: number;
  };
  onChange: (coords: { lat: number; lng: number }) => void;
}

declare global {
  interface Window {
    L?: any;
    __fitusionLeafletPromise?: Promise<any>;
  }
}

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
const LEAFLET_CSS_ID = 'fitusion-leaflet-css';

function loadLeaflet() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Leaflet only loads in the browser.'));
  }

  if (window.L) {
    return Promise.resolve(window.L);
  }

  if (window.__fitusionLeafletPromise) {
    return window.__fitusionLeafletPromise;
  }

  if (!document.getElementById(LEAFLET_CSS_ID)) {
    const link = document.createElement('link');
    link.id = LEAFLET_CSS_ID;
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }

  window.__fitusionLeafletPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error('Failed to load Leaflet.'));
    document.body.appendChild(script);
  });

  return window.__fitusionLeafletPromise;
}

export function LeafletAddressPicker({ value, onChange }: LeafletAddressPickerProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [status, setStatus] = useState('Click anywhere on the map to place a delivery pin.');

  useEffect(() => {
    let isCancelled = false;

    void loadLeaflet()
      .then((L) => {
        if (isCancelled || !mapElementRef.current || mapRef.current) {
          return;
        }

        const initialCenter =
          typeof value.lat === 'number' && typeof value.lng === 'number'
            ? [value.lat, value.lng]
            : DEFAULT_CENTER;

        mapRef.current = L.map(mapElementRef.current, {
          center: initialCenter,
          zoom: typeof value.lat === 'number' && typeof value.lng === 'number' ? 13 : 5,
          zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(mapRef.current);

        if (typeof value.lat === 'number' && typeof value.lng === 'number') {
          markerRef.current = L.marker([value.lat, value.lng], { draggable: true }).addTo(mapRef.current);
          markerRef.current.on('dragend', () => {
            const next = markerRef.current.getLatLng();
            onChange({ lat: Number(next.lat.toFixed(6)), lng: Number(next.lng.toFixed(6)) });
          });
        }

        mapRef.current.on('click', (event: any) => {
          const next = {
            lat: Number(event.latlng.lat.toFixed(6)),
            lng: Number(event.latlng.lng.toFixed(6)),
          };

          if (!markerRef.current) {
            markerRef.current = L.marker([next.lat, next.lng], { draggable: true }).addTo(mapRef.current);
            markerRef.current.on('dragend', () => {
              const dragged = markerRef.current.getLatLng();
              onChange({ lat: Number(dragged.lat.toFixed(6)), lng: Number(dragged.lng.toFixed(6)) });
            });
          } else {
            markerRef.current.setLatLng([next.lat, next.lng]);
          }

          onChange(next);
        });
      })
      .catch(() => {
        if (!isCancelled) {
          setStatus('Map could not load right now. You can still type the delivery address manually.');
        }
      });

    return () => {
      isCancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, [onChange, value.lat, value.lng]);

  useEffect(() => {
    if (!mapRef.current || !window.L || typeof value.lat !== 'number' || typeof value.lng !== 'number') {
      return;
    }

    const coords: [number, number] = [value.lat, value.lng];
    mapRef.current.setView(coords, 13);

    if (!markerRef.current) {
      markerRef.current = window.L.marker(coords, { draggable: true }).addTo(mapRef.current);
      markerRef.current.on('dragend', () => {
        const dragged = markerRef.current.getLatLng();
        onChange({ lat: Number(dragged.lat.toFixed(6)), lng: Number(dragged.lng.toFixed(6)) });
      });
    } else {
      markerRef.current.setLatLng(coords);
    }
  }, [onChange, value.lat, value.lng]);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatus('Your browser does not support location access.');
      return;
    }

    setStatus('Finding your current location...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
        onChange(coords);
        setStatus('Current location pinned. You can drag the marker or click another spot.');
      },
      () => {
        setStatus('Location access was blocked. Click on the map to place the pin manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#0d1719]">
      <div ref={mapElementRef} className="h-[320px] w-full" />
      <div className="flex flex-col gap-3 border-t border-white/8 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-white/50">{status}</p>
        <button type="button" onClick={useCurrentLocation} className="btn-ghost !px-4 !py-2.5 text-sm">
          Use current location
        </button>
      </div>
    </div>
  );
}
