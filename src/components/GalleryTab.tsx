/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GalleryPhoto } from '../types';
import { Image as ImageIcon, Calendar, ChevronLeft, ChevronRight, Plus, Trash2, X, Check, Edit3, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GalleryCategory {
  id: string;
  title: string;
}

interface GalleryTabProps {
  photos: GalleryPhoto[];
  isEditMode: boolean;
  onAddPhoto: (photo: Omit<GalleryPhoto, 'id'>) => void;
  onDeletePhoto: (id: string) => void;
  categories: GalleryCategory[];
  onAddCategory: (category: GalleryCategory) => void;
  onDeleteCategory: (id: string) => void;
  onRenameCategory: (id: string, newTitle: string) => void;
}

export default function GalleryTab({
  photos,
  isEditMode,
  onAddPhoto,
  onDeletePhoto,
  categories,
  onAddCategory,
  onDeleteCategory,
  onRenameCategory
}: GalleryTabProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showGalleryMsg, setShowGalleryMsg] = useState(false);
  const holdTimerRef = useRef<any>(null);

  useEffect(() => {
    if (lightboxIdx === null) {
      if (holdTimerRef.current) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setShowGalleryMsg(false);
    }
  }, [lightboxIdx]);

  const handleHoldStart = () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      setShowGalleryMsg(true);
      try {
        const stored = localStorage.getItem('nasha_vselennaya_found_secrets_v1');
        const foundSecrets = stored ? JSON.parse(stored) : {};
        foundSecrets.gallery_hold = true;
        localStorage.setItem('nasha_vselennaya_found_secrets_v1', JSON.stringify(foundSecrets));
        window.dispatchEvent(new CustomEvent('gallery_secret_unlocked'));
      } catch (err) {
        console.error(err);
      }
      
      // Auto fade out after 4 seconds
      setTimeout(() => {
        setShowGalleryMsg(false);
      }, 4000);
    }, 5000); // 5 seconds hold
  };

  const handleHoldEnd = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };
  
  // Photo Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');

  // Category Manager states
  const [showCatManager, setShowCatManager] = useState(false);
  const [newCatTitle, setNewCatTitle] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatTitle, setEditingCatTitle] = useState('');
  const [catError, setCatError] = useState('');

  // Default to first category if formCategory is empty and categories are available
  useEffect(() => {
    if (!formCategory && categories.length > 0) {
      setFormCategory(categories[0].id);
    }
  }, [categories, formCategory]);

  // Filter photos based on selection
  const filteredPhotos = activeCategory === 'all' 
    ? photos 
    : photos.filter(p => p.category === activeCategory);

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

  const handleSavePhoto = (e: React.FormEvent) => {
    e.preventDefault();
    const activeCat = formCategory || (categories[0]?.id || 'summer');
    
    if (!title.trim() || !date || !image || !description.trim()) {
      setError('Заполните все поля и прикрепите фотографию');
      return;
    }

    onAddPhoto({
      title: title.trim(),
      category: activeCat,
      date,
      description: description.trim(),
      image,
    });

    // Reset Form
    setTitle('');
    setDate('');
    setDescription('');
    setImage('');
    setError('');
    setShowAddForm(false);
  };

  // Category Management Handlers
  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatTitle.trim()) {
      setCatError('Название категории не может быть пустым');
      return;
    }

    // Generate clean ID from Cyrillic/English or timestamp
    const id = `cat-${Date.now()}`;
    onAddCategory({
      id,
      title: newCatTitle.trim()
    });

    setNewCatTitle('');
    setCatError('');
  };

  const startEditingCategory = (cat: GalleryCategory) => {
    setEditingCatId(cat.id);
    setEditingCatTitle(cat.title);
  };

  const handleSaveRename = (id: string) => {
    if (!editingCatTitle.trim()) return;
    onRenameCategory(id, editingCatTitle.trim());
    setEditingCatId(null);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIdx === null) return;
    setLightboxIdx(lightboxIdx === 0 ? filteredPhotos.length - 1 : lightboxIdx - 1);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIdx === null) return;
    setLightboxIdx(lightboxIdx === filteredPhotos.length - 1 ? 0 : lightboxIdx + 1);
  };

  return (
    <div id="gallery-tab" className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-400">
          <ImageIcon className="w-6 h-6" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Галерея</h2>
        <p className="text-xs md:text-sm text-pink-100/65 max-w-md mx-auto leading-relaxed">
          Каждый снимок здесь — это тёплое дыхание прошлого, бережно сохранённый миг нашего совместного счастья, нежности и любви, которые согревают нас в любой день.
        </p>
      </div>

      {/* Category Selection Bar */}
      <div className="flex flex-col items-center justify-center gap-3 max-w-lg mx-auto">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-pink-500 border-pink-500 text-slate-950 font-bold shadow-lg shadow-pink-500/20'
                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
            }`}
          >
            Все 🌌
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-pink-500 border-pink-500 text-slate-950 font-bold shadow-lg shadow-pink-500/20'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>

        {/* Categories Manager Button & Add Photo Button in Admin Mode */}
        {isEditMode && (
          <div className="flex flex-wrap gap-2 justify-center mt-1">
            <button
              onClick={() => setShowCatManager(!showCatManager)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700 transition-all cursor-pointer text-[11px] font-semibold border border-white/10"
            >
              <Settings className="w-3.5 h-3.5 text-pink-400" />
              Настройка категорий
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all cursor-pointer text-[11px] shadow-md shadow-amber-500/10"
            >
              <Plus className="w-3.5 h-3.5" />
              Добавить фото
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Category Manager Panel */}
      <AnimatePresence>
        {isEditMode && showCatManager && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden max-w-md mx-auto backdrop-blur-xl bg-slate-900/90 border border-pink-500/30 rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 className="text-xs font-bold text-pink-400 uppercase tracking-wider flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" /> Управление категориями
              </h3>
              <button onClick={() => setShowCatManager(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* List existing categories */}
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950/60 border border-white/5">
                  {editingCatId === cat.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={editingCatTitle}
                        onChange={(e) => setEditingCatTitle(e.target.value)}
                        className="bg-slate-900 border border-pink-500/50 rounded-lg px-2 py-1 text-xs text-white focus:outline-none flex-1"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSaveRename(cat.id)}
                        className="p-1 rounded bg-pink-500 text-slate-950 hover:bg-pink-400"
                        title="Сохранить"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingCatId(null)}
                        className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
                        title="Отмена"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs text-slate-200 pl-1 font-medium">{cat.title}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => startEditingCategory(cat)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-pink-400 hover:bg-white/5 transition-all"
                          title="Переименовать"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {categories.length > 1 && (
                          <button
                            onClick={() => {
                              if (confirm(`Вы уверены, что хотите удалить категорию "${cat.title}"? Все фотографии в ней также будут удалены.`)) {
                                onDeleteCategory(cat.id);
                                if (activeCategory === cat.id) setActiveCategory('all');
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/5 transition-all"
                            title="Удалить"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Create Category Form */}
            <form onSubmit={handleCreateCategory} className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Новая категория (напр., Путешествия)"
                  value={newCatTitle}
                  onChange={(e) => setNewCatTitle(e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-pink-500"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-pink-500 text-slate-950 font-bold hover:bg-pink-400 transition-all text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Создать
                </button>
              </div>
              {catError && <p className="text-[10px] text-red-400">{catError}</p>}
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Photo Form Panel */}
      {showAddForm && (
        <form
          onSubmit={handleSavePhoto}
          className="backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in relative z-20"
        >
          <h3 className="text-base font-bold text-amber-400">Добавить фото в альбом</h3>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 uppercase font-semibold">Название снимка</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Напр: Твоя сонная улыбка утром"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-semibold">Категория</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-semibold">Дата</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 uppercase font-semibold">Файл фотографии</label>
            <div className="relative w-full h-10 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-center text-xs text-slate-400 cursor-pointer overflow-hidden hover:border-amber-500/50">
              <input
                type="file"
                accept="image/*"
                required
                onChange={handleImageChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              {image ? (
                <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                  <Check className="w-4 h-4" /> Изображение выбрано
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <ImageIcon className="w-4 h-4" /> Выбрать снимок
                </span>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 uppercase font-semibold">Описание момента</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Короткая теплая заметка или история этого кадра..."
              rows={2}
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400 resize-none font-sans"
            />
          </div>

          {error && <p className="text-xs text-red-400 font-sans">{error}</p>}

          <div className="flex gap-2 pt-2 justify-end">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-slate-400 hover:bg-white/5 text-sm transition-all"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-medium text-sm hover:bg-amber-400 transition-all"
            >
              Сохранить
            </button>
          </div>
        </form>
      )}

      {/* Grid of Photos */}
      <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
        {filteredPhotos.map((photo, index) => (
          <div
            key={photo.id}
            onClick={() => setLightboxIdx(index)}
            className="group relative h-40 rounded-2xl overflow-hidden border border-white/5 bg-slate-900 cursor-pointer shadow-md hover:-translate-y-0.5 hover:shadow-lg transition-all"
          >
            <img
              src={photo.image}
              alt={photo.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              loading="lazy"
            />
            {/* Soft dark overlay on card bottom */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-90 p-3 flex flex-col justify-end">
              <h4 className="text-xs font-bold text-white truncate">{photo.title}</h4>
              <p className="text-[9px] text-slate-400 mt-0.5 font-sans">
                {new Date(photo.date).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>

            {/* Delete button in Edit Mode */}
            {isEditMode && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeletePhoto(photo.id);
                }}
                className="absolute top-2 right-2 p-1.5 rounded-xl bg-slate-950/70 text-red-400 hover:text-white hover:bg-red-500 transition-all cursor-pointer z-10"
                title="Удалить снимок"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {filteredPhotos.length === 0 && (
          <div className="col-span-2 text-center py-12 backdrop-blur-md bg-white/5 border border-white/5 rounded-2xl">
            <p className="text-xs text-slate-400 font-sans">Здесь пока нет фотографий этой категории.</p>
          </div>
        )}
      </div>

      {/* IMMERSIVE LIGHTBOX ALBUM VIEWER */}
      {lightboxIdx !== null && filteredPhotos[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between p-4 bg-slate-950/95 backdrop-blur-xl animate-fade-in"
          onClick={() => setLightboxIdx(null)}
        >
          {/* Header Bar */}
          <div className="flex justify-between items-center w-full max-w-lg mx-auto py-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">
                Альбом • {categories.find(c => c.id === filteredPhotos[lightboxIdx].category)?.title || 'Воспоминания'}
              </span>
              <span className="text-xs text-slate-400 font-sans flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 text-slate-500" />
                {new Date(filteredPhotos[lightboxIdx].date).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </span>
            </div>
            
            <button
              onClick={() => setLightboxIdx(null)}
              className="p-2.5 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer focus:outline-none"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Central Carousel Canvas */}
          <div className="relative flex-1 w-full max-w-lg mx-auto flex items-center justify-center p-2">
            {/* Left controller */}
            <button
              onClick={handlePrev}
              className="absolute left-1 z-30 p-2.5 rounded-full bg-slate-900/80 text-white border border-white/10 hover:bg-pink-500 hover:text-slate-950 transition-all cursor-pointer focus:outline-none"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Immersive Photo Card */}
            <div
              className="relative max-h-[60vh] rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black select-none cursor-pointer"
              onClick={(e) => e.stopPropagation()}
              onMouseDown={handleHoldStart}
              onMouseUp={handleHoldEnd}
              onMouseLeave={handleHoldEnd}
              onTouchStart={handleHoldStart}
              onTouchEnd={handleHoldEnd}
              onTouchMove={handleHoldEnd}
            >
              <img
                src={filteredPhotos[lightboxIdx].image}
                alt={filteredPhotos[lightboxIdx].title}
                className="max-h-[60vh] max-w-full object-contain mx-auto pointer-events-none"
              />

              <AnimatePresence>
                {showGalleryMsg && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm pointer-events-none z-40 text-center"
                  >
                    <span className="text-xs md:text-sm font-medium tracking-wide text-rose-200 bg-rose-950/90 px-5 py-3 rounded-2xl border border-rose-500/30 shadow-2xl">
                      🌌 Иногда стоит задержаться на воспоминаниях.
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right controller */}
            <button
              onClick={handleNext}
              className="absolute right-1 z-30 p-2.5 rounded-full bg-slate-900/80 text-white border border-white/10 hover:bg-pink-500 hover:text-slate-950 transition-all cursor-pointer focus:outline-none"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Card text description */}
          <div
            className="w-full max-w-lg mx-auto bg-slate-900/80 border border-white/5 rounded-2xl p-4 text-center space-y-1 mb-4 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-white font-sans">{filteredPhotos[lightboxIdx].title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">{filteredPhotos[lightboxIdx].description}</p>
            
            {/* Step indicators */}
            <div className="text-[10px] text-slate-500 font-mono pt-2">
              Снимок {lightboxIdx + 1} из {filteredPhotos.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
