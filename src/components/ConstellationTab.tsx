/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MemoryStar } from '../types';
import { Calendar, Plus, Trash2, X, Image as ImageIcon, Sparkles, Check, ZoomIn, ZoomOut, Move, RotateCcw } from 'lucide-react';

interface ConstellationTabProps {
  memories: MemoryStar[];
  isEditMode: boolean;
  onAddMemory: (memory: Omit<MemoryStar, 'id'>) => void;
  onDeleteMemory: (id: string) => void;
}

export default function ConstellationTab({
  memories,
  isEditMode,
  onAddMemory,
  onDeleteMemory,
}: ConstellationTabProps) {
  const [selectedStar, setSelectedStar] = useState<MemoryStar | null>(null);

  const formatDateSafe = (dateString: string, format: 'short' | 'long' = 'long') => {
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString;
      return d.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: format === 'short' ? 'short' : 'long',
        year: 'numeric',
      });
    } catch (e) {
      return dateString;
    }
  };
  const [isPlacingStar, setIsPlacingStar] = useState(false);
  const [placedCoord, setPlacedCoord] = useState<{ x: number; y: number } | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [date, setDate] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');

  // Zooming & Panning states
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: -600, y: -600 }); // Centered default
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialPan, setInitialPan] = useState({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);

  // Generate 220 beautiful persistent background ambient stars spread out on our large 2000px x 2000px canvas
  const ambientStars = useMemo(() => {
    return [...Array(220)].map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 0.8,
      animationDuration: Math.random() * 5 + 3,
      opacity: Math.random() * 0.7 + 0.2,
    }));
  }, []);

  // Center map on mount based on viewport size
  useEffect(() => {
    if (viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      const centerX = rect.width / 2 - 1000 * zoom;
      const centerY = rect.height / 2 - 1000 * zoom;
      setPan({ x: centerX, y: centerY });
    }
  }, []);

  // Sort memories chronologically so the line is drawn correctly
  const sortedMemories = [...memories].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  // Zoom handlers with constraints
  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 2.4));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5));
  };

  const handleResetView = () => {
    setZoom(1.0);
    if (viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect();
      setPan({
        x: rect.width / 2 - 1000,
        y: rect.height / 2 - 1000,
      });
    } else {
      setPan({ x: -600, y: -600 });
    }
  };

  // Dragging handlers (mouse & touch)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left-click
    
    // Ignore drags if clicking input elements or forms or detail star dialog
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('textarea') || target.closest('select') || target.closest('form')) {
      return;
    }

    setIsDragging(true);
    setHasDragged(false);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialPan(pan);
    e.preventDefault();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      setHasDragged(true);
    }

    setPan({
      x: initialPan.x + dx,
      y: initialPan.y + dy,
    });
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    if (!hasDragged) {
      // Trigger a raw coordinate click since no drag movement happened
      handleSkyClick(e.clientX, e.clientY);
    }
    setHasDragged(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input') || target.closest('textarea') || target.closest('select') || target.closest('form')) {
      return;
    }

    if (e.touches.length === 1) {
      setIsDragging(true);
      setHasDragged(false);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      setInitialPan(pan);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStart.x;
    const dy = e.touches[0].clientY - dragStart.y;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      setHasDragged(true);
    }

    setPan({
      x: initialPan.x + dx,
      y: initialPan.y + dy,
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    if (!hasDragged && e.changedTouches.length === 1) {
      handleSkyClick(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }
    setHasDragged(false);
  };

  const handleSkyClick = (clientX: number, clientY: number) => {
    if (!isEditMode || !isPlacingStar) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const rect = viewport.getBoundingClientRect();
    const vx = clientX - rect.left;
    const vy = clientY - rect.top;

    // Convert screen pixel to unscaled canvas coordinate: canvasCoord = (viewportPixel - panOffset) / zoom
    const canvasX = (vx - pan.x) / zoom;
    const canvasY = (vy - pan.y) / zoom;

    // Canvas size is 2000px * 2000px
    const x = Math.round((canvasX / 2000) * 100);
    const y = Math.round((canvasY / 2000) * 100);

    if (x >= 0 && x <= 100 && y >= 0 && y <= 100) {
      setPlacedCoord({ x, y });
    }
  };

  const handleStarClick = (e: React.MouseEvent, star: MemoryStar) => {
    e.stopPropagation();
    setSelectedStar(star);
  };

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

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !story.trim() || !date || !placedCoord) {
      setError('Пожалуйста, заполните все поля и укажите точку на карте неба');
      return;
    }

    onAddMemory({
      title,
      story,
      date,
      x: placedCoord.x,
      y: placedCoord.y,
      image: image || undefined,
    });

    // Reset Form
    setTitle('');
    setStory('');
    setDate('');
    setImage('');
    setError('');
    setPlacedCoord(null);
    setIsPlacingStar(false);
  };

  return (
    <div id="constellation-tab" className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
          <Sparkles className="w-6 h-6 animate-pulse" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Созвездие</h2>
        <p className="text-xs md:text-sm text-white/40 max-w-md mx-auto">
          Интерактивная карта нашей персональной вселенной. Свободно перемещайте звёздное небо, масштабируйте и зажигайте новые звёзды-воспоминания.
        </p>
      </div>

      {/* Edit Mode Information */}
      {isEditMode && (
        <div className="flex flex-col items-center gap-3">
          {!isPlacingStar ? (
            <button
              onClick={() => {
                setIsPlacingStar(true);
                setPlacedCoord(null);
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white font-medium hover:bg-indigo-500 transition-all shadow-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Добавить воспоминание
            </button>
          ) : (
            <div className="text-center bg-indigo-950/40 border border-indigo-500/30 rounded-2xl p-4 max-w-md animate-pulse">
              <p className="text-xs text-indigo-300 font-semibold uppercase tracking-wider">
                {!placedCoord
                  ? 'Шаг 1: Кликните в любое место на большой карте звёздного неба ниже'
                  : 'Шаг 2: Заполните детали воспоминания в форме ниже'}
              </p>
              <button
                onClick={() => {
                  setIsPlacingStar(false);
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

      {/* Main Viewport for Starry Sky Map (Cozy, larger and interactive!) */}
      <div
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative w-full h-[480px] sm:h-[600px] md:h-[650px] bg-[#020208] border border-white/10 rounded-[2.5rem] overflow-hidden select-none shadow-2xl transition-all ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${isPlacingStar && !placedCoord ? 'border-amber-500/40' : ''}`}
      >
        {/* Zoom & Navigation Control Overlay */}
        <div className="absolute top-5 right-5 z-30 flex flex-col gap-2 bg-slate-950/90 border border-white/10 p-2 rounded-2xl backdrop-blur-md shadow-2xl">
          <button
            type="button"
            onClick={handleZoomIn}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-all cursor-pointer"
            title="Приблизить"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 text-white flex items-center justify-center transition-all cursor-pointer"
            title="Отдалить"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="w-9 h-9 rounded-xl bg-indigo-500 text-slate-950 flex items-center justify-center transition-all cursor-pointer hover:bg-indigo-400"
            title="Центрировать и сбросить"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation tips */}
        <div className="absolute bottom-5 left-5 z-30 pointer-events-none bg-slate-950/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/5 flex items-center gap-2 text-white/40">
          <Move className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span className="text-[10px] font-mono uppercase tracking-widest">
            Перетаскивайте и масштабируйте карту ({Math.round(zoom * 100)}%)
          </span>
        </div>

        {/* GIGANTIC SPACE CANVAS (2000px * 2000px) */}
        <div
          ref={skyRef}
          className="absolute origin-top-left transition-transform duration-75"
          style={{
            width: '2000px',
            height: '2000px',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            background: 'radial-gradient(circle at center, #020617 0%, #030712 100%)',
          }}
        >
          {/* Deep space colorful nebulae */}
          <div className="absolute top-[20%] left-[30%] w-[600px] h-[600px] rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none" />
          <div className="absolute bottom-[25%] right-[20%] w-[700px] h-[700px] rounded-full bg-purple-500/5 blur-[140px] pointer-events-none" />
          <div className="absolute top-[60%] left-[10%] w-[500px] h-[500px] rounded-full bg-pink-500/3 blur-[100px] pointer-events-none" />
          <div className="absolute top-[40%] right-[40%] w-[450px] h-[450px] rounded-full bg-blue-500/4 blur-[90px] pointer-events-none" />

          {/* Persistent Ambient Background Stars */}
          {ambientStars.map((s) => (
            <div
              key={s.id}
              className="absolute rounded-full bg-white animate-pulse pointer-events-none"
              style={{
                width: `${s.size}px`,
                height: `${s.size}px`,
                left: `${s.x}%`,
                top: `${s.y}%`,
                animationDuration: `${s.animationDuration}s`,
                opacity: s.opacity,
              }}
            />
          ))}

          {/* SVG Drawing Layer for Connection Lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            <defs>
              <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.4" />
                <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.4" />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="1.5" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Lines connecting sorted memories */}
            {sortedMemories.map((star, idx) => {
              if (idx === 0) return null;
              const prevStar = sortedMemories[idx - 1];
              return (
                <line
                  key={`line-${idx}`}
                  x1={`${prevStar.x}%`}
                  y1={`${prevStar.y}%`}
                  x2={`${star.x}%`}
                  y2={`${star.y}%`}
                  stroke="url(#lineGrad)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  filter="url(#glow)"
                  className="animate-pulse"
                />
              );
            })}
          </svg>

          {/* Placing coordinates preview */}
          {isPlacingStar && placedCoord && (
            <div
              className="absolute z-30 flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${placedCoord.x}%`, top: `${placedCoord.y}%` }}
            >
              <div className="relative">
                <div className="absolute -inset-2 rounded-full bg-amber-500/30 animate-ping" />
                <div className="w-5 h-5 rounded-full bg-amber-400 border-2 border-slate-950 shadow-lg shadow-amber-500/50 flex items-center justify-center">
                  <Check className="w-3 h-3 text-slate-950 stroke-[3]" />
                </div>
              </div>
            </div>
          )}

          {/* Memory Star Interactive Points */}
          {sortedMemories.map((star) => {
            const isFirst = star.isFirst;
            return (
              <button
                key={star.id}
                onClick={(e) => handleStarClick(e, star)}
                className="absolute z-20 group -translate-x-1/2 -translate-y-1/2 cursor-pointer focus:outline-none pointer-events-auto"
                style={{ left: `${star.x}%`, top: `${star.y}%` }}
              >
                <div className="relative">
                  {/* Outer Glow ring */}
                  <div
                    className={`absolute -inset-3 rounded-full opacity-50 transition-all duration-300 group-hover:opacity-100 group-hover:scale-125 ${
                      isFirst
                        ? 'bg-amber-500/30 group-hover:bg-amber-400/40'
                        : 'bg-indigo-500/20 group-hover:bg-indigo-400/35'
                    }`}
                    style={{ filter: 'blur(3px)' }}
                  />

                  {/* Sparkling icon for stars */}
                  <svg
                    viewBox="0 0 24 24"
                    className={`transition-all duration-300 transform group-hover:rotate-90 group-hover:scale-125 ${
                      isFirst
                        ? 'w-7 h-7 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                        : 'w-5 h-5 text-indigo-300 drop-shadow-[0_0_4px_rgba(165,180,252,0.6)]'
                    }`}
                  >
                    <path
                      fill="currentColor"
                      d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
                    />
                  </svg>

                  {/* Floating Date Label on Hover */}
                  <span className="absolute left-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 bg-slate-900/95 border border-slate-700/50 text-slate-200 text-[10px] font-medium tracking-wider px-2.5 py-1 rounded-md whitespace-nowrap shadow-xl transition-all pointer-events-none z-40">
                    {formatDateSafe(star.date, 'short')}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: Adding Detail Form (Appears below the sky component) */}
      {isPlacingStar && placedCoord && (
        <form
          onSubmit={handleSaveMemory}
          className="backdrop-blur-xl bg-slate-900/90 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in"
        >
          <div className="flex justify-between items-center border-b border-white/5 pb-2">
            <h3 className="text-base font-bold text-amber-400 flex items-center gap-1.5 font-sans">
              <Sparkles className="w-4 h-4" /> Заполните данные новой звезды
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">
              X:{placedCoord.x}%, Y:{placedCoord.y}%
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Название события</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Наш вечер у озера"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Дата события</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 uppercase font-semibold">Фотография</label>
              <div className="relative w-full h-10 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-400 cursor-pointer overflow-hidden hover:border-amber-500/50">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {image ? (
                  <span className="text-emerald-400 flex items-center gap-1">
                    <Check className="w-4 h-4" /> Фото загружено
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <ImageIcon className="w-4 h-4" /> Выбрать файл
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Ваша история</label>
            <textarea
              required
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Коротко опишите этот момент, эмоции и детали..."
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
                setIsPlacingStar(false);
              }}
              className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5 text-sm transition-all"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-medium text-sm hover:bg-amber-400 transition-all"
            >
              Создать звезду
            </button>
          </div>
        </form>
      )}

      {/* Modal Dialog for View Memory Detail */}
      {selectedStar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md backdrop-blur-2xl bg-slate-900/95 border border-white/10 rounded-3xl p-6 shadow-2xl animate-scale-up space-y-4">
            {/* Close Button */}
            <button
              onClick={() => setSelectedStar(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Glowing Category Indicator */}
            <div className="flex items-center gap-2 text-amber-400 text-xs uppercase font-bold tracking-widest">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {formatDateSafe(selectedStar.date, 'long')}
              </span>
            </div>

            {/* Memory Star Custom Image */}
            {selectedStar.image ? (
              <div className="w-full h-48 rounded-2xl overflow-hidden border border-white/10 bg-slate-950">
                <img
                  src={selectedStar.image}
                  alt={selectedStar.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              // Warm abstract space card background placeholder
              <div className="w-full h-32 rounded-2xl bg-gradient-to-tr from-indigo-950 to-purple-950 border border-white/5 flex flex-col justify-center items-center text-center p-4">
                <Sparkles className="w-8 h-8 text-amber-400/50 mb-1" />
                <span className="text-xs text-indigo-200/50 font-sans">Звезда светит во Вселенной отношений</span>
              </div>
            )}

            {/* Title and Story Text */}
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white tracking-tight font-sans">{selectedStar.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed font-sans">{selectedStar.story}</p>
            </div>

            {/* Edit delete action inside Dialog */}
            {isEditMode && (
              <div className="pt-2 border-t border-white/5 flex justify-between items-center">
                <span className="text-xs text-slate-500 font-sans">Добавлено локально</span>
                <button
                  onClick={() => {
                    onDeleteMemory(selectedStar.id);
                    setSelectedStar(null);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs font-semibold hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Удалить звезду
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
