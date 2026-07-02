/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { 
  MapPin, Compass, Clock, Check, RotateCcw, Star, Navigation, 
  Sparkles, Map, Flag, X, Footprints, Bus, ChevronRight, HelpCircle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import L from 'leaflet';
import { MapPoint } from '../types';

interface WalkPlannerTabProps {
  onAddPoint: (point: Omit<MapPoint, 'id'>) => void;
  mapPoints: MapPoint[];
}

// Interfaces for routes
interface RouteStep {
  text: string;
  icon: string;
}

interface WalkRoute {
  title: string;
  distance: string;
  duration: string;
  description: string;
  steps: RouteStep[];
  coordinates: [number, number][]; // lat, lng points for polyline
  endName: string;
  endLatLng: { lat: number; lng: number };
}

// 1. Curated real Vilnius walking routes based on themes
const VILNIUS_PRESETS: Record<string, WalkRoute[]> = {
  parks: [
    {
      title: 'Зеленое сердце Бернардинов',
      distance: '1.9 км',
      duration: '35 минут',
      description: 'Живописный маршрут, проходящий сквозь старинный Бернардинский сад у подножия Трех Крестов, вдоль берега извилистой реки Вильняле.',
      coordinates: [
        [54.6872, 25.2797], // Cathedral Square
        [54.6853, 25.2894], // Pilies st.
        [54.6835, 25.2905], // Bernardinu st.
        [54.6826, 25.2941], // Bernardine Garden
        [54.6811, 25.2965]  // Near River bend
      ],
      steps: [
        { text: 'Начните прогулку от величественной Кафедральной площади у подножия башни 📍', icon: '📍' },
        { text: 'Поднимитесь по оживленной пешеходной улице Pilies, любуясь барочными фасадами (350 м) 🚶', icon: '🚶' },
        { text: 'Сверните на тихую, усыпанную брусчаткой улочку Bernardinų с её уютными арочными сводами (200 м) ↩️', icon: '↩️' },
        { text: 'Войдите в прохладу Бернардинского сада, поверните на аллею вдоль журчащей реки Вильняле (600 м) 🌳', icon: '🌳' },
        { text: 'Пройдите мимо старинного фонтана в самом центре парка и загадайте совместное желание у воды (400 м) ✨', icon: '✨' },
        { text: 'Завершите у скрытой летней террасы кофейни на набережной с чашечкой ароматного какао (150 м) ☕', icon: '☕' }
      ],
      endName: 'Кофейня у Бернардинского сада',
      endLatLng: { lat: 54.6811, lng: 25.2965 }
    }
  ],
  streets: [
    {
      title: 'Секреты Старого Города',
      distance: '1.6 км',
      duration: '30 минут',
      description: 'Прогулка по самым узким, романтичным улочкам старого Вильнюса, скрывающим тайные дворики и мягкий вечерний свет фонарей.',
      coordinates: [
        [54.6872, 25.2797], // Cathedral
        [54.6845, 25.2862], // St. John church
        [54.6828, 25.2881], // Literatu st.
        [54.6798, 25.2891]  // Subaciaus view
      ],
      steps: [
        { text: 'Начните от центральной площади около памятника Гедимину 📍', icon: '📍' },
        { text: 'Пройдите через тихий дворик Вильнюсского Университета к костелу Святых Иоаннов (400 м) 🏛️', icon: '🏛️' },
        { text: 'Сверните на знаменитую улицу Literatų, чтобы рассмотреть необычные арт-плитки на стенах (300 м) 🎨', icon: '🎨' },
        { text: 'Пройдите по узкому переулку к старинной Пятницкой церкви, вдыхая аромат кофе из местных лавок (450 м) 🚶', icon: '🚶' },
        { text: 'Завершите маршрут на смотровой площадке Субачяус, откуда открывается лучший панорамный вид на крыши (450 м) 🌅', icon: '🌅' }
      ],
      endName: 'Смотровая площадка Субачяус',
      endLatLng: { lat: 54.6798, lng: 25.2891 }
    }
  ],
  interesting: [
    {
      title: 'Арт-маршрут свободной Республики',
      distance: '2.1 км',
      duration: '45 минут',
      description: 'Яркое путешествие по Республике Ужупис — району художников, поэтов и влюбленных, наполненному уличным искусством и ветром свободы.',
      coordinates: [
        [54.6806, 25.2925], // Uzupis bridge
        [54.6803, 25.2952], // Uzupis Angel
        [54.6795, 25.2965], // Constitution
        [54.6782, 25.2955], // Tibet Square
        [54.6791, 25.2930]  // Art incubator
      ],
      steps: [
        { text: 'Начните прогулку у Русалочки прямо под главным Ужупским мостом 🌉', icon: '🌉' },
        { text: 'Поднимитесь к знаменитому бронзовому Ангелу Ужуписа — сердцу этого района (300 м) 🎺', icon: '🎺' },
        { text: 'Пройдите по улице Paupio, где на зеркальных досках висит Конституция Ужуписа (400 м) 📜', icon: '📜' },
        { text: 'Сверните в тихий сквер Тибета с его цветными молитвенными флажками (250 м) 🏮', icon: '🏮' },
        { text: 'Спуститесь к реке через Арт-Инкубатор с его удивительными уличными инсталляциями и качелями у воды (450 м) 🎨', icon: '🎨' },
        { text: 'Закончите маршрут на уютной набережной у Вильняле, где можно послушать шум воды (200 м) 🌊', icon: '🌊' }
      ],
      endName: 'Арт-набережная Ужуписа',
      endLatLng: { lat: 54.6791, lng: 25.2930 }
    }
  ]
};

// Generic fallback routes if they select custom start points (calculates loop offsets dynamically!)
const GENERATE_DYNAMIC_ROUTE = (startLat: number, startLng: number, theme: string, durationStr: string): WalkRoute => {
  let distance = '1.5 км';
  let duration = '30 минут';
  let coeff = 0.003; // ~300 meters coordinate offset

  if (durationStr === '1h') {
    distance = '2.8 км';
    duration = '1 час';
    coeff = 0.006;
  } else if (durationStr === '2h') {
    distance = '4.5 км';
    duration = '2 часа';
    coeff = 0.01;
  } else if (durationStr === 'infinite') {
    distance = '6.0 км';
    duration = 'Пока не надоест';
    coeff = 0.014;
  }

  // Generate 5 coordinate points in a beautiful loop starting and ending near the start point
  const coords: [number, number][] = [
    [startLat, startLng],
    [startLat + coeff * 0.4, startLng + coeff * 0.7],
    [startLat + coeff * 0.9, startLng + coeff * 0.3],
    [startLat + coeff * 0.5, startLng - coeff * 0.4],
    [startLat + coeff * 0.1, startLng - coeff * 0.1] // Ends near starting point
  ];

  let themeTitle = 'Уютный круиз';
  let themeDesc = 'Персональный исследовательский маршрут, созданный специально для вас.';
  let endName = 'Уютное кафе на финише';

  if (theme === 'parks') {
    themeTitle = 'Зелёный оазис у дома';
    themeDesc = 'Маршрут, проложенный через ближайшие тихие аллеи, скверы и парковые дорожки для максимального единения с природой.';
    endName = 'Тенистая лавочка в сквере';
  } else if (theme === 'streets') {
    themeTitle = 'Архитектурная мозаика';
    themeDesc = 'Путь по живописным улочкам с красивыми фасадами домов, милыми кофейнями и скрытыми проходами.';
    endName = 'Старинный дворик с гирляндами';
  } else if (theme === 'evening') {
    themeTitle = 'Романтика вечерних огней';
    themeDesc = 'Маршрут, спроектированный с учетом красивой подсветки улиц и фонарей. Идеален для прогулки под луной.';
    endName = 'Теплый павильон с какао';
  }

  return {
    title: themeTitle,
    distance,
    duration,
    description: themeDesc,
    coordinates: coords,
    steps: [
      { text: 'Начните прогулку от Вашей отправной точки 📍', icon: '📍' },
      { text: 'Двигайтесь по тихой пешеходной дорожке в северо-восточном направлении (300 м) 🚶', icon: '🚶' },
      { text: 'Поверните налево, проходя мимо красивого здания с интересными деталями фасада (400 м) ↩️', icon: '↩️' },
      { text: 'Пройдите через уютную зеленую зону или скверик, прислушиваясь к шелесту листьев (500 м) 🌳', icon: '🌳' },
      { text: 'Сверните на узкий тротуар, украшенный цветами или вечерней иллюминацией (350 м) ✨', icon: '✨' },
      { text: 'Завершите маршрут в тихом романтичном месте, где можно обсудить прошедший день (200 м) ☕', icon: '☕' }
    ],
    endName,
    endLatLng: { lat: coords[4][0], lng: coords[4][1] }
  };
};

export default function WalkPlannerTab({ onAddPoint, mapPoints }: WalkPlannerTabProps) {
  // Navigation screen states: 'setup' | 'loading' | 'result' | 'active' | 'feedback'
  const [screen, setScreen] = useState<'setup' | 'loading' | 'result' | 'active' | 'feedback'>('setup');

  // Form selections
  const [startPoint, setStartPoint] = useState<'current' | 'home' | 'map'>('current');
  const [duration, setDuration] = useState<string>('1h');
  const [routeType, setRouteType] = useState<string>('parks');
  
  // Checks
  const [avoidVisited, setAvoidVisited] = useState<boolean>(true);
  const [addNewPoint, setAddNewPoint] = useState<boolean>(true);
  const [onlyWalking, setOnlyWalking] = useState<boolean>(true);
  const [allowTransport, setAllowTransport] = useState<boolean>(false);

  // Map Point Selector states
  const [selectedCoord, setSelectedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [isSelectingOnMap, setIsSelectingOnMap] = useState<boolean>(false);

  // Result States
  const [generatedRoute, setGeneratedRoute] = useState<WalkRoute | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [rating, setRating] = useState<number>(0);
  const [isRatingSubmitted, setIsRatingSubmitted] = useState<boolean>(false);
  const [walkTimer, setWalkTimer] = useState<number>(0);

  // Form states for memory saving
  const [memoryTitle, setMemoryTitle] = useState('');
  const [memoryStory, setMemoryStory] = useState('');

  // Refs for maps
  const setupMapRef = useRef<HTMLDivElement>(null);
  const setupLeafletMap = useRef<L.Map | null>(null);
  const setupMarker = useRef<L.Marker | null>(null);

  const routeMapRef = useRef<HTMLDivElement>(null);
  const routeLeafletMap = useRef<L.Map | null>(null);

  // Timer effect
  useEffect(() => {
    let interval: any;
    if (screen === 'active') {
      interval = setInterval(() => {
        setWalkTimer((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [screen]);

  // Leaflet Map for choosing START POINT on map
  useEffect(() => {
    if (startPoint === 'map' && isSelectingOnMap && setupMapRef.current) {
      // Destroy previous map if any
      if (setupLeafletMap.current) {
        setupLeafletMap.current.remove();
        setupLeafletMap.current = null;
      }

      const map = L.map(setupMapRef.current, {
        center: [54.6872, 25.2797], // Vilnius
        zoom: 12,
        zoomControl: false,
        attributionControl: false
      });
      setupLeafletMap.current = map;

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        subdomains: 'abcd',
        maxZoom: 20
      }).addTo(map);

      // Handle Map Clicks
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        setSelectedCoord({ lat, lng });

        if (setupMarker.current) {
          setupMarker.current.setLatLng(e.latlng);
        } else {
          const customPin = L.divIcon({
            html: `<div class="relative flex items-center justify-center">
                     <div class="absolute -inset-1 rounded-full bg-indigo-500/30 animate-pulse"></div>
                     <svg class="w-6 h-6 text-indigo-500 fill-indigo-500/10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                       <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                       <circle cx="12" cy="10" r="3"></circle>
                     </svg>
                   </div>`,
            className: 'start-pin-icon',
            iconSize: [24, 24],
            iconAnchor: [12, 24]
          });
          setupMarker.current = L.marker(e.latlng, { icon: customPin }).addTo(map);
        }
      });

      // Force refresh size
      setTimeout(() => {
        map.invalidateSize();
      }, 200);
    }

    return () => {
      if (setupLeafletMap.current) {
        setupLeafletMap.current.remove();
        setupLeafletMap.current = null;
        setupMarker.current = null;
      }
    };
  }, [startPoint, isSelectingOnMap]);

  // Leaflet Map for showing Route Polyline
  useEffect(() => {
    if ((screen === 'result' || screen === 'active') && generatedRoute && routeMapRef.current) {
      // Delay briefly to allow DOM to render and prevent grey Leaflet issues
      setTimeout(() => {
        if (!routeMapRef.current) return;
        
        if (routeLeafletMap.current) {
          routeLeafletMap.current.remove();
          routeLeafletMap.current = null;
        }

        const coords = generatedRoute.coordinates;
        const startPoint = coords[0];
        const endPoint = coords[coords.length - 1];

        const map = L.map(routeMapRef.current, {
          center: startPoint,
          zoom: 14,
          zoomControl: false,
          attributionControl: false
        });
        routeLeafletMap.current = map;

        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          subdomains: 'abcd',
          maxZoom: 20
        }).addTo(map);

        // Start Pin Icon
        const startIcon = L.divIcon({
          html: `<div class="relative flex items-center justify-center">
                   <div class="absolute -inset-1.5 rounded-full bg-emerald-500/20 animate-ping"></div>
                   <svg class="w-6 h-6 text-emerald-500 fill-emerald-500/10 drop-shadow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                     <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                     <circle cx="12" cy="10" r="3"></circle>
                   </svg>
                 </div>`,
          className: 'route-start-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 24]
        });

        // End Pin Icon
        const endIcon = L.divIcon({
          html: `<div class="relative flex items-center justify-center">
                   <div class="absolute -inset-1.5 rounded-full bg-indigo-500/20 animate-pulse"></div>
                   <svg class="w-6 h-6 text-indigo-500 fill-indigo-500/10 drop-shadow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                     <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                     <circle cx="12" cy="10" r="3"></circle>
                   </svg>
                 </div>`,
          className: 'route-end-pin',
          iconSize: [24, 24],
          iconAnchor: [12, 24]
        });

        L.marker(startPoint, { icon: startIcon }).addTo(map).bindTooltip('Старт 📍', { permanent: true, className: 'leaflet-tooltip-custom' });
        L.marker(endPoint, { icon: endIcon }).addTo(map).bindTooltip('Финиш ☕', { permanent: true, className: 'leaflet-tooltip-custom' });

        // Draw Route Polyline
        const polyline = L.polyline(coords, {
          color: '#6366f1',
          weight: 5,
          opacity: 0.8,
          lineJoin: 'round',
          dashArray: screen === 'active' ? '8, 8' : undefined
        }).addTo(map);

        // Zoom fit bounds
        map.fitBounds(polyline.getBounds(), { padding: [40, 40] });

        map.invalidateSize();
      }, 300);
    }

    return () => {
      if (routeLeafletMap.current) {
        routeLeafletMap.current.remove();
        routeLeafletMap.current = null;
      }
    };
  }, [screen, generatedRoute]);

  // Handle route compilation trigger
  const handleGenerateRoute = () => {
    setScreen('loading');
    
    // Simulate smart cozy path computation
    setTimeout(() => {
      let lat = 54.6872;
      let lng = 25.2797;

      if (startPoint === 'home') {
        // Fallback or center coordinates representing "Home"
        lat = 54.6791;
        lng = 25.2894;
      } else if (startPoint === 'map' && selectedCoord) {
        lat = selectedCoord.lat;
        lng = selectedCoord.lng;
      }

      // Check if we can pick from real Vilnius presets or generate dynamically
      const presets = VILNIUS_PRESETS[routeType];
      if (presets && presets.length > 0 && startPoint === 'current') {
        // Pick one randomly
        const picked = presets[Math.floor(Math.random() * presets.length)];
        setGeneratedRoute(picked);
      } else {
        // Generate a custom coordinate offset walk loop
        const dynamic = GENERATE_DYNAMIC_ROUTE(lat, lng, routeType, duration);
        setGeneratedRoute(dynamic);
      }
      
      setScreen('result');
      setActiveStepIdx(0);
      setWalkTimer(0);
    }, 2000);
  };

  // Open Route Navigation Mode
  const handleStartNavigation = () => {
    setScreen('active');
  };

  // End Walk and transition to Feedback
  const handleFinishWalk = () => {
    setScreen('feedback');
    setRating(0);
    setIsRatingSubmitted(false);
    if (generatedRoute) {
      setMemoryTitle(generatedRoute.title);
      setMemoryStory(`Мы отлично погуляли по этому маршруту! Прошли ${generatedRoute.distance} за ${generatedRoute.duration}. Больше всего запомнилась точка: ${generatedRoute.endName}.`);
    }
  };

  // Submit Feedback & Add to memory map if rated highly
  const handleSaveToMap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatedRoute) return;

    // Approximate dynamic percentages for compatibility
    const lat = generatedRoute.endLatLng.lat;
    const lng = generatedRoute.endLatLng.lng;
    const yPercent = Math.round(((56.45 - lat) / (56.45 - 53.89)) * 100);
    const xPercent = Math.round(((lng - 20.95) / (26.85 - 20.95)) * 100);

    onAddPoint({
      title: memoryTitle || generatedRoute.endName,
      cityName: 'Вильнюс',
      story: memoryStory,
      date: new Date().toISOString().split('T')[0],
      x: Math.min(Math.max(xPercent, 0), 100),
      y: Math.min(Math.max(yPercent, 0), 100),
      lat,
      lng,
      mapType: 'vilnius'
    });

    setIsRatingSubmitted(true);
  };

  // Format active timer
  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [
      hrs > 0 ? String(hrs).padStart(2, '0') : null,
      String(mins).padStart(2, '0'),
      String(secs).padStart(2, '0')
    ].filter(Boolean).join(':');
  };

  return (
    <div id="walk-planner-tab" className="space-y-6">
      {/* Styles to override Leaflet tooltip overlays */}
      <style>{`
        .leaflet-tooltip-custom {
          background: rgba(15, 23, 42, 0.9) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          color: white !important;
          border-radius: 0.5rem !important;
          font-size: 9px !important;
          font-weight: bold !important;
          padding: 2px 6px !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.5) !important;
        }
        .leaflet-tooltip-custom::before {
          display: none !important;
        }
      `}</style>

      {/* Screen 1: SETUP FORM */}
      {screen === 'setup' && (
        <div className="max-w-md mx-auto space-y-6">
          {/* Section Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Куда сегодня?</h2>
            <p className="text-xs md:text-sm text-pink-100/65 max-w-sm mx-auto leading-relaxed font-sans">
              Не знаете, куда отправиться сегодня? Ответьте на несколько вопросов, и я составлю для вас особенный, уютный маршрут для совместной прогулки.
            </p>
          </div>

          <div className="backdrop-blur-xl bg-slate-900/60 border border-indigo-500/15 rounded-3xl p-6 space-y-5 shadow-2xl">
            {/* Question 1: Start Location */}
            <div className="space-y-2">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-widest flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" /> Откуда начинается прогулка?
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { setStartPoint('current'); setIsSelectingOnMap(false); }}
                  className={`py-2.5 px-2 rounded-xl text-xs font-semibold border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    startPoint === 'current'
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Navigation className="w-4 h-4" />
                  <span className="text-[10px] text-center leading-tight">Моё место</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setStartPoint('home'); setIsSelectingOnMap(false); }}
                  className={`py-2.5 px-2 rounded-xl text-xs font-semibold border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    startPoint === 'home'
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <Map className="w-4 h-4" />
                  <span className="text-[10px] text-center leading-tight">Наш Дом</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setStartPoint('map'); setIsSelectingOnMap(true); }}
                  className={`py-2.5 px-2 rounded-xl text-xs font-semibold border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    startPoint === 'map'
                      ? 'bg-indigo-600 border-indigo-500 text-white'
                      : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span className="text-[10px] text-center leading-tight">Точка на карте</span>
                </button>
              </div>

              {/* Map Selection Frame if Map choice is active */}
              {startPoint === 'map' && isSelectingOnMap && (
                <div className="mt-3 space-y-2 animate-fade-in">
                  <div className="h-36 rounded-2xl overflow-hidden border border-white/10 relative">
                    <div ref={setupMapRef} className="w-full h-full" />
                  </div>
                  <p className="text-[9px] text-slate-400 font-sans italic text-center">
                    {selectedCoord 
                      ? `Точка выбрана: [${selectedCoord.lat.toFixed(4)}, ${selectedCoord.lng.toFixed(4)}]` 
                      : 'Кликните по карте выше, чтобы выбрать точку старта'}
                  </p>
                </div>
              )}
            </div>

            {/* Question 2: Duration */}
            <div className="space-y-2">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-widest flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-400" /> Сколько времени хотите гулять?
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: '30m', label: '30 мин' },
                  { id: '1h', label: '1 час' },
                  { id: '2h', label: '2 часа' },
                  { id: 'infinite', label: '∞' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDuration(item.id)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                      duration === item.id
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 3: Theme */}
            <div className="space-y-2">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-widest flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Какой маршрут хочется сегодня?
              </label>
              <div className="grid grid-cols-2 gap-2 text-left">
                {[
                  { id: 'parks', label: '🌳 Через парки' },
                  { id: 'streets', label: '🏙️ Красивые улицы' },
                  { id: 'interesting', label: '📸 Интересные места' },
                  { id: 'walk', label: '🚶 Максимум прогулки' },
                  { id: 'cozy', label: '☕ Уютные места' },
                  { id: 'evening', label: '🌙 Вечерний маршрут' },
                  { id: 'random', label: '🎲 Полностью случайный' },
                  { id: 'surprise', label: '✨ Удиви меня' }
                ].map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setRouteType(theme.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all text-left flex items-center gap-1.5 cursor-pointer ${
                      routeType === theme.id
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'bg-slate-950/60 border-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {theme.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Question 4: Toggle Settings */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <label className="text-[10px] text-slate-400 uppercase font-bold tracking-widest block mb-1">
                Дополнительные параметры:
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs text-slate-300 font-medium select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidVisited}
                    onChange={(e) => setAvoidVisited(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  Избегать мест, где мы уже были
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 font-medium select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addNewPoint}
                    onChange={(e) => setAddNewPoint(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  Добавить новое место на нашу карту
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 font-medium select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyWalking}
                    onChange={(e) => {
                      setOnlyWalking(e.target.checked);
                      if (e.target.checked) setAllowTransport(false);
                    }}
                    className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  Только пешком
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-300 font-medium select-none cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowTransport}
                    onChange={(e) => {
                      setAllowTransport(e.target.checked);
                      if (e.target.checked) setOnlyWalking(false);
                    }}
                    className="rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  Можно использовать транспорт
                </label>
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerateRoute}
              disabled={startPoint === 'map' && !selectedCoord}
              className={`w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-lg shadow-indigo-600/20 uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-pointer ${
                startPoint === 'map' && !selectedCoord ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-98'
              }`}
            >
              <Compass className="w-4 h-4" />
              Построить маршрут
            </button>
          </div>
        </div>
      )}

      {/* Screen 2: LOADING PROGRESS STATE */}
      {screen === 'loading' && (
        <div className="max-w-md mx-auto py-16 flex flex-col items-center justify-center space-y-6 text-center">
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin" />
            <Compass className="w-10 h-10 text-indigo-400 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-serif tracking-widest text-white uppercase">Прокладываем уютный путь...</h3>
            <p className="text-xs text-slate-400 font-sans max-w-xs leading-relaxed animate-pulse">
              Анализируем тихие парковые зоны, соединяем романтичные улочки и создаем неповторимую атмосферу для вашей прогулки.
            </p>
          </div>
        </div>
      )}

      {/* Screen 3: ROUTE RESULT OVERVIEW */}
      {screen === 'result' && generatedRoute && (
        <div className="max-w-md mx-auto space-y-5 animate-scale-up">
          {/* Header back button */}
          <button
            onClick={() => setScreen('setup')}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            ← Вернуться к настройкам
          </button>

          {/* Map Preview card */}
          <div className="backdrop-blur-xl bg-slate-900/60 border border-indigo-500/15 rounded-3xl p-5 space-y-4 shadow-2xl overflow-hidden relative">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className="text-[9px] bg-indigo-500/15 text-indigo-300 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-widest">
                  Предлагаемый маршрут
                </span>
                <h3 className="text-lg font-bold text-white font-serif">{generatedRoute.title}</h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block font-semibold">Расстояние</span>
                <span className="text-sm font-bold text-amber-400 font-mono">{generatedRoute.distance}</span>
              </div>
            </div>

            {/* Simulated Interactive Map Display */}
            <div className="h-48 rounded-2xl overflow-hidden border border-white/10 relative">
              <div ref={routeMapRef} className="w-full h-full" style={{ zIndex: 10 }} />
            </div>

            {/* Stats list */}
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950/60 border border-white/5 rounded-2xl text-center">
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">Время в пути</span>
                <span className="text-xs font-bold text-white font-sans">{generatedRoute.duration}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase block font-semibold">Финишная локация</span>
                <span className="text-xs font-bold text-indigo-300 truncate block px-2">{generatedRoute.endName}</span>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed font-sans italic pl-3 border-l-2 border-indigo-500/40">
              « {generatedRoute.description} »
            </p>

            {/* Launch navigation button */}
            <button
              onClick={handleStartNavigation}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              Открыть маршрут
            </button>
          </div>
        </div>
      )}

      {/* Screen 4: ACTIVE WALK NAVIGATION MODE */}
      {screen === 'active' && generatedRoute && (
        <div className="max-w-md mx-auto space-y-5 animate-scale-up">
          {/* Header bar */}
          <div className="flex justify-between items-center bg-slate-950/70 border border-white/5 px-4 py-3 rounded-2xl">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
              <span className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider">Прогулка активна</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">В пути</span>
              <span className="text-xs font-bold text-white font-mono">{formatTime(walkTimer)}</span>
            </div>
          </div>

          {/* Interactive Step Navigator */}
          <div className="backdrop-blur-xl bg-slate-900/60 border border-indigo-500/15 rounded-3xl p-5 space-y-4 shadow-2xl relative">
            <h3 className="text-base font-bold text-white font-serif">{generatedRoute.title}</h3>

            {/* Map Frame also visible during active navigation */}
            <div className="h-44 rounded-2xl overflow-hidden border border-white/10 relative">
              <div ref={routeMapRef} className="w-full h-full" style={{ zIndex: 10 }} />
            </div>

            {/* List of navigational steps */}
            <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
              {generatedRoute.steps.map((step, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveStepIdx(idx)}
                  className={`p-3 rounded-xl border text-xs font-sans flex items-start gap-3 transition-all cursor-pointer ${
                    activeStepIdx === idx
                      ? 'bg-indigo-500/15 border-indigo-500/30 text-white'
                      : 'bg-slate-950/40 border-white/5 text-slate-400'
                  }`}
                >
                  <span className="text-sm shrink-0">{step.icon}</span>
                  <div className="flex-1">
                    <p className={activeStepIdx === idx ? 'font-semibold' : ''}>{step.text}</p>
                  </div>
                  {activeStepIdx > idx && (
                    <span className="text-emerald-500 shrink-0">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive check buttons */}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (activeStepIdx < generatedRoute.steps.length - 1) {
                    setActiveStepIdx(activeStepIdx + 1);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all text-xs uppercase"
              >
                Следующий шаг →
              </button>
              <button
                onClick={handleFinishWalk}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all text-xs uppercase"
              >
                Финиш 🎉
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Screen 5: POST-WALK FEEDBACK & MEMORY CREATION */}
      {screen === 'feedback' && generatedRoute && (
        <div className="max-w-md mx-auto space-y-5 animate-scale-up">
          <div className="backdrop-blur-xl bg-slate-900/60 border border-indigo-500/15 rounded-3xl p-6 text-center space-y-5 shadow-2xl relative overflow-hidden">
            <div className="inline-flex p-4 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-3xl animate-bounce">
              <Flag className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg md:text-xl font-bold text-white font-serif tracking-widest uppercase">Поздравляем!</h3>
              <p className="text-xs text-slate-400 font-sans">Вы отлично прошлись вместе. Время прогулки составило: {formatTime(walkTimer)}</p>
            </div>

            {/* Rating Question */}
            <div className="space-y-2 py-3 border-y border-white/5">
              <p className="text-sm text-slate-200 font-medium">Как вам сегодняшний маршрут?</p>
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1 focus:outline-none transition-all hover:scale-125 cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= rating
                          ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]'
                          : 'text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Special memory saving block (for 4 or 5 stars) */}
            <AnimatePresence>
              {rating >= 4 && !isRatingSubmitted && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <form onSubmit={handleSaveToMap} className="bg-slate-950/60 border border-white/5 rounded-2xl p-4 text-left space-y-3 mt-2">
                    <p className="text-xs text-indigo-300 font-bold uppercase tracking-wider text-center flex items-center justify-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Добавить в Кару Мест!
                    </p>
                    <p className="text-[10px] text-slate-400 font-sans leading-relaxed text-center">
                      Отличный результат! Хотите автоматически добавить конечную точку прогулки («{generatedRoute.endName}») в ваш общий раздел «Карта мест»?
                    </p>

                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase font-semibold">Название метки</label>
                      <input
                        type="text"
                        required
                        value={memoryTitle}
                        onChange={(e) => setMemoryTitle(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white text-xs focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] text-slate-400 uppercase font-semibold">Наша история</label>
                      <textarea
                        required
                        value={memoryStory}
                        onChange={(e) => setMemoryStory(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-white text-xs focus:outline-none focus:border-indigo-500 resize-none font-sans"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Сохранить на Карте воспоминаний
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>

            {isRatingSubmitted && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                <span className="text-emerald-400 font-semibold text-xs flex items-center justify-center gap-1">
                  <Check className="w-4 h-4" /> Точка прогулки занесена в архив Кары Мест!
                </span>
              </div>
            )}

            {/* Back button */}
            <div className="pt-2">
              <button
                onClick={() => setScreen('setup')}
                className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-400 hover:text-white transition-all text-xs uppercase font-bold cursor-pointer"
              >
                Вернуться на главную
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
