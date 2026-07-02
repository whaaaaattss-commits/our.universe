/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPoint, Song } from '../types';
import { MapPin, Calendar, Music, Plus, Trash2, X, Image as ImageIcon, Check, Globe, ArrowRight, ArrowLeft } from 'lucide-react';

interface MapTabProps {
  mapPoints: MapPoint[];
  songs: Song[];
  isEditMode: boolean;
  onAddPoint: (point: Omit<MapPoint, 'id'>) => void;
  onDeletePoint: (id: string) => void;
}

// Helper to resolve coordinates for old x/y percentages and new lat/lng fields
export function getCoordinates(point: MapPoint): { lat: number; lng: number } {
  if (point.lat !== undefined && point.lng !== undefined) {
    return { lat: point.lat, lng: point.lng };
  }
  // Fallback for initial data by ID
  if (point.id === 'point-1') return { lat: 54.6872, lng: 25.2797 };
  if (point.id === 'point-2') return { lat: 54.6385, lng: 24.9351 };
  if (point.id === 'point-3') return { lat: 54.8985, lng: 23.9036 };
  if (point.id === 'point-4') return { lat: 55.7068, lng: 21.1443 };
  if (point.id === 'point-5') return { lat: 55.3023, lng: 21.0069 };

  // Fallback map percentage to geographic coordinates in Lithuania bounding box:
  // Lithuania bounding box: lat [53.89, 56.45], lng [20.95, 26.85]
  const lat = 56.45 - (point.y / 100) * (56.45 - 53.89);
  const lng = 20.95 + (point.x / 100) * (26.85 - 20.95);
  return { lat, lng };
}

export default function MapTab({ mapPoints, songs, isEditMode, onAddPoint, onDeletePoint }: MapTabProps) {
  const [activeMap, setActiveMap] = useState<'lithuania' | 'vilnius'>('lithuania');
  const [selectedPoint, setSelectedPoint] = useState<MapPoint | null>(null);
  const [isPlacingPin, setIsPlacingPin] = useState(false);
  const [placedCoord, setPlacedCoord] = useState<{ lat: number; lng: number; x: number; y: number } | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [cityName, setCityName] = useState('');
  const [story, setStory] = useState('');
  const [date, setDate] = useState('');
  const [image, setImage] = useState('');
  const [songId, setSongId] = useState('');
  const [error, setError] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const tempMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!containerRef.current) return;

    const initialCenter: [number, number] = activeMap === 'lithuania' ? [55.1694, 23.8813] : [54.6872, 25.2797];
    const initialZoom = activeMap === 'lithuania' ? 7 : 13;

    const mapInstance = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: false,
    });

    mapRef.current = mapInstance;

    // Use beautiful light CartoDB Voyager tiles for clear, highly readable mapping
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(mapInstance);

    const markersGroup = L.layerGroup().addTo(mapInstance);
    markersGroupRef.current = markersGroup;

    // Fix map loading sizes inside tab panels
    setTimeout(() => {
      mapInstance.invalidateSize();
    }, 250);

    return () => {
      mapInstance.remove();
      mapRef.current = null;
      markersGroupRef.current = null;
    };
  }, []);

  // Update map center/zoom on active tab swap
  useEffect(() => {
    if (!mapRef.current) return;
    const targetCenter: [number, number] = activeMap === 'lithuania' ? [55.1694, 23.8813] : [54.6872, 25.2797];
    const targetZoom = activeMap === 'lithuania' ? 7 : 13;
    
    mapRef.current.setView(targetCenter, targetZoom, {
      animate: true,
      duration: 0.8,
    });

    // Make sure sizes are correct on map tab changes
    setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 100);
  }, [activeMap]);

  // Handle placing pin clicking
  useEffect(() => {
    if (!mapRef.current) return;

    const handleMapClick = (e: L.LeafletMouseEvent) => {
      if (!isEditMode || !isPlacingPin) return;
      const { lat, lng } = e.latlng;

      // Approximate percentages for backwards-compatibility
      const yPercent = Math.round(((56.45 - lat) / (56.45 - 53.89)) * 100);
      const xPercent = Math.round(((lng - 20.95) / (26.85 - 20.95)) * 100);

      setPlacedCoord({
        lat,
        lng,
        x: Math.min(Math.max(xPercent, 0), 100),
        y: Math.min(Math.max(yPercent, 0), 100)
      });
    };

    mapRef.current.on('click', handleMapClick);

    return () => {
      mapRef.current?.off('click', handleMapClick);
    };
  }, [isEditMode, isPlacingPin]);

  // Filter map points by map type
  const filteredPoints = mapPoints.filter((point) => {
    const type = point.mapType || (point.cityName === 'Вильнюс' ? 'vilnius' : 'lithuania');
    return type === activeMap;
  });

  // Re-render markers when points or map type change
  useEffect(() => {
    if (!mapRef.current || !markersGroupRef.current) return;

    markersGroupRef.current.clearLayers();

    filteredPoints.forEach((point) => {
      const coords = getCoordinates(point);

      const pinColor = activeMap === 'lithuania' ? 'text-emerald-600' : 'text-rose-500';
      const pinFill = activeMap === 'lithuania' ? 'fill-emerald-500/15' : 'fill-rose-500/15';
      const pinShadow = activeMap === 'lithuania' ? 'drop-shadow-[0_2px_4px_rgba(5,150,105,0.4)]' : 'drop-shadow-[0_2px_4px_rgba(244,63,94,0.4)]';
      const pinPing = activeMap === 'lithuania' ? 'bg-emerald-500/25' : 'bg-rose-500/25';

      const customIcon = L.divIcon({
        html: `<div class="relative flex items-center justify-center">
                 <div class="absolute -inset-1.5 rounded-full ${pinPing} animate-ping"></div>
                 <svg class="w-6 h-6 ${pinColor} ${pinFill} ${pinShadow}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                   <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                   <circle cx="12" cy="10" r="3"></circle>
                 </svg>
               </div>`,
        className: 'custom-leaflet-pin',
        iconSize: [24, 24],
        iconAnchor: [12, 24],
      });

      const marker = L.marker([coords.lat, coords.lng], { icon: customIcon });

      marker.on('click', () => {
        setSelectedPoint(point);
      });

      marker.bindTooltip(`
        <div class="bg-slate-950/95 border border-white/10 text-white font-sans font-semibold text-[10px] py-1 px-2.5 rounded-lg shadow-xl uppercase tracking-wider">
          ${point.title}
        </div>
      `, {
        direction: 'top',
        offset: [0, -15],
        className: 'leaflet-custom-tooltip'
      });

      marker.addTo(markersGroupRef.current!);
    });
  }, [filteredPoints, activeMap]);

  // Handle temporary placement pin rendering
  useEffect(() => {
    if (!mapRef.current) return;

    if (tempMarkerRef.current) {
      tempMarkerRef.current.remove();
      tempMarkerRef.current = null;
    }

    if (isPlacingPin && placedCoord) {
      const tempIcon = L.divIcon({
        html: `<div class="relative flex items-center justify-center">
                 <div class="absolute -inset-2 rounded-full bg-rose-500/35 animate-ping"></div>
                 <svg class="w-8 h-8 text-rose-500 fill-rose-500/20 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                   <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                   <circle cx="12" cy="10" r="3"></circle>
                 </svg>
               </div>`,
        className: 'custom-leaflet-pin-temp',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });

      const marker = L.marker([placedCoord.lat, placedCoord.lng], { icon: tempIcon }).addTo(mapRef.current);
      tempMarkerRef.current = marker;
    }

    return () => {
      if (tempMarkerRef.current) {
        tempMarkerRef.current.remove();
        tempMarkerRef.current = null;
      }
    };
  }, [placedCoord, isPlacingPin]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !cityName.trim() || !story.trim() || !date || !placedCoord) {
      setError('Заполните все поля и выберите точку на карте');
      return;
    }

    onAddPoint({
      title,
      cityName,
      story,
      date,
      x: placedCoord.x,
      y: placedCoord.y,
      lat: placedCoord.lat,
      lng: placedCoord.lng,
      image: image || undefined,
      songId: songId || undefined,
      mapType: activeMap,
    });

    // Reset Form
    setTitle('');
    setCityName('');
    setStory('');
    setDate('');
    setImage('');
    setSongId('');
    setError('');
    setPlacedCoord(null);
    setIsPlacingPin(false);
  };

  const getLinkedSong = (id?: string) => {
    return songs.find((s) => s.id === id);
  };

  return (
    <div id="map-tab" className="space-y-6">
      {/* Dynamic Inline CSS to override Leaflet default tooltips */}
      <style>{`
        .leaflet-custom-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        .leaflet-custom-tooltip::before {
          display: none !important;
        }
        .leaflet-container {
          background: #f1f5f9 !important;
        }
      `}</style>

      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
          <Globe className="w-6 h-6 animate-pulse" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Карта Наших Мест</h2>
        <p className="text-xs md:text-sm text-pink-100/65 max-w-md mx-auto px-4 leading-relaxed font-sans">
          Каждая отмеченная точка на этой карте — уютное гнездышко наших воспоминаний. Наши первые свидания, долгие прогулки под звездами и теплые мгновения, согревающие сердце.
        </p>
      </div>

      {/* Segmented Controller for Maps */}
      <div className="flex justify-center p-1 bg-white/5 border border-white/10 rounded-2xl max-w-xs mx-auto">
        <button
          onClick={() => {
            setActiveMap('lithuania');
            setPlacedCoord(null);
          }}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
            activeMap === 'lithuania'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Литва
        </button>
        <button
          onClick={() => {
            setActiveMap('vilnius');
            setPlacedCoord(null);
          }}
          className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
            activeMap === 'vilnius'
              ? 'bg-emerald-500 text-slate-950 shadow-md'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Вильнюс
        </button>
      </div>

      {/* Placing Pin Instruction */}
      {isEditMode && (
        <div className="flex flex-col items-center gap-3">
          {!isPlacingPin ? (
            <button
              onClick={() => {
                setIsPlacingPin(true);
                setPlacedCoord(null);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 text-white font-medium hover:bg-emerald-500 transition-all shadow-lg cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              Отметить новое место на этой карте
            </button>
          ) : (
            <div className="text-center bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-4 max-w-md animate-pulse">
              <p className="text-xs text-emerald-300 font-semibold uppercase tracking-wider">
                {!placedCoord
                  ? `Шаг 1: Нажмите на любое место на карте ${activeMap === 'lithuania' ? 'Литвы' : 'Вильнюса'} ниже`
                  : 'Шаг 2: Заполните форму воспоминания ниже'}
              </p>
              <button
                onClick={() => {
                  setIsPlacingPin(false);
                  setPlacedCoord(null);
                }}
                className="mt-2 text-xs text-red-400 underline cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Map Frame */}
      <div className="max-w-xl mx-auto overflow-hidden rounded-[2rem] border border-white/15 shadow-2xl relative">
        <div
          ref={containerRef}
          className={`relative w-full h-[380px] md:h-[430px] ${
            isPlacingPin && !placedCoord ? 'cursor-crosshair' : ''
          }`}
          style={{ zIndex: 10 }}
        />

        {/* Zoom Controls Overlay */}
        <div className="absolute top-4 right-4 z-20 flex flex-col gap-1.5 bg-slate-950/90 border border-white/10 p-1.5 rounded-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center font-bold text-lg cursor-pointer transition-all"
            title="Приблизить"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center font-bold text-lg cursor-pointer transition-all"
            title="Отдалить"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => {
              const targetCenter: [number, number] = activeMap === 'lithuania' ? [55.1694, 23.8813] : [54.6872, 25.2797];
              const targetZoom = activeMap === 'lithuania' ? 7 : 13;
              mapRef.current?.setView(targetCenter, targetZoom);
            }}
            className="py-1 rounded-xl bg-emerald-500 text-slate-950 text-[10px] font-bold uppercase tracking-wider text-center cursor-pointer transition-all hover:bg-emerald-400"
            title="Сбросить карту"
          >
            1x
          </button>
        </div>

        {/* Map Type Watermark */}
        <div className="absolute bottom-4 left-4 z-20 pointer-events-none bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/5">
          <p className="text-[10px] font-extrabold text-white uppercase tracking-widest">
            {activeMap === 'lithuania' ? 'Спутник Литвы' : 'Спутник Вильнюса'}
          </p>
          <p className="text-[8px] text-emerald-400 font-mono tracking-wider mt-0.5">OPENSTREETMAP LIVE DATA</p>
        </div>
      </div>

      {/* Pin Detail Adding Form */}
      {isPlacingPin && placedCoord && (
        <form
          onSubmit={handleSavePin}
          className="backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in"
        >
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-base font-bold text-amber-400 flex items-center gap-1.5 font-sans">
              <MapPin className="w-4 h-4" /> Новая точка памяти
            </h3>
            <span className="text-[9px] text-slate-400 font-mono">
              LAT:{placedCoord.lat.toFixed(4)}, LNG:{placedCoord.lng.toFixed(4)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Название места</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Напр: Кафе у башни"
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Город / Район</label>
              <input
                type="text"
                required
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                placeholder="Напр: Вильнюс"
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Дата поездки</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Фото места</label>
              <div className="relative w-full h-10 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-400 cursor-pointer overflow-hidden hover:border-amber-500/50">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {image ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Check className="w-4 h-4" /> Фото готово
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <ImageIcon className="w-4 h-4" /> Выберите файл
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Связать с песней</label>
            <select
              value={songId}
              onChange={(e) => setSongId(e.target.value)}
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            >
              <option value="">-- Без песни --</option>
              {songs.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.artist})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Наша история этого места</label>
            <textarea
              required
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Что там произошло? Какими были наши эмоции?"
              rows={3}
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400 resize-none font-sans"
            />
          </div>

          {error && <p className="text-xs text-red-400 font-sans">{error}</p>}

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={() => {
                setPlacedCoord(null);
                setIsPlacingPin(false);
              }}
              className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5 text-sm transition-all"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-medium text-sm hover:bg-amber-400 transition-all"
            >
              Поставить метку
            </button>
          </div>
        </form>
      )}

      {/* Modal Dialog for View Pin detail */}
      {selectedPoint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
          <div className="relative w-full max-w-md backdrop-blur-2xl bg-slate-900/95 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4">
            {/* Close */}
            <button
              onClick={() => setSelectedPoint(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Date and Location Title */}
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(selectedPoint.date).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
              <span className="text-slate-500">•</span>
              <span>{selectedPoint.cityName}</span>
            </div>

            {/* Image display */}
            {selectedPoint.image ? (
              <div className="w-full h-44 rounded-2xl overflow-hidden border border-white/10 bg-slate-950">
                <img
                  src={selectedPoint.image}
                  alt={selectedPoint.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-full h-24 rounded-2xl bg-gradient-to-tr from-emerald-950/40 to-slate-900 border border-white/5 flex flex-col justify-center items-center text-center p-3">
                <MapPin className="w-6 h-6 text-emerald-400/50 mb-1" />
                <span className="text-[11px] text-emerald-200/50 uppercase tracking-widest font-mono">Обзор из космоса</span>
              </div>
            )}

            {/* Stories */}
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-white font-sans">{selectedPoint.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed font-sans">{selectedPoint.story}</p>
            </div>

            {/* Linked song indicator */}
            {selectedPoint.songId && getLinkedSong(selectedPoint.songId) && (
              <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-2xl text-xs">
                <Music className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-400 font-semibold truncate text-[10px] uppercase">Связанная песня</p>
                  <p className="text-white font-medium truncate">
                    {getLinkedSong(selectedPoint.songId)?.title} - {getLinkedSong(selectedPoint.songId)?.artist}
                  </p>
                </div>
                <a
                  href={getLinkedSong(selectedPoint.songId)?.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all flex items-center gap-1 cursor-pointer scale-90"
                >
                  Слушать
                </a>
              </div>
            )}

            {/* Edit action */}
            {isEditMode && (
              <div className="pt-2 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => {
                    onDeletePoint(selectedPoint.id);
                    setSelectedPoint(null);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs font-semibold hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Удалить метку
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
