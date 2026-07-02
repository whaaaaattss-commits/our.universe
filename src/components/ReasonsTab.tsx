/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LoveReason } from '../types';
import { Heart, Sparkles, Plus, Trash2, RotateCcw, Shuffle, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ReasonsTabProps {
  reasons: LoveReason[];
  isEditMode: boolean;
  onAddReason: (text: string) => void;
  onDeleteReason: (id: string) => void;
}

export default function ReasonsTab({
  reasons,
  isEditMode,
  onAddReason,
  onDeleteReason,
}: ReasonsTabProps) {
  const [viewedIds, setViewedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('nasha_vselennaya_viewed_reasons_v1');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [randomReason, setRandomReason] = useState<LoveReason | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isShowingSpecial, setIsShowingSpecial] = useState(false);
  const [newReasonText, setNewReasonText] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdminCatalog, setShowAdminCatalog] = useState(false);

  const markAsViewed = (reasonId: string) => {
    setViewedIds((prev) => {
      if (prev.includes(reasonId)) return prev;
      const next = [...prev, reasonId];
      localStorage.setItem('nasha_vselennaya_viewed_reasons_v1', JSON.stringify(next));
      
      // Check if all reasons are opened
      if (next.length >= reasons.length && reasons.length > 0) {
        try {
          const stored = localStorage.getItem('nasha_vselennaya_found_secrets_v1');
          const foundSecrets = stored ? JSON.parse(stored) : {};
          foundSecrets.reasons_all = true;
          localStorage.setItem('nasha_vselennaya_found_secrets_v1', JSON.stringify(foundSecrets));
          window.dispatchEvent(new CustomEvent('reasons_secret_unlocked'));
        } catch (e) {
          console.error(e);
        }
      }
      return next;
    });
  };

  const drawRandomReason = () => {
    if (reasons.length === 0) return;
    setIsAnimating(true);

    const allReasonsViewed = viewedIds.length >= reasons.length && reasons.length > 0;

    // If it's already flipped open, flip it back to front, change the text, and flip open again
    if (isFlipped) {
      setIsFlipped(false);
      setTimeout(() => {
        // Decide if we show the special card (5% chance if all viewed, or if they click the special action)
        const showSpecial = allReasonsViewed && (Math.random() < 0.25 || isShowingSpecial);
        
        if (showSpecial) {
          setIsShowingSpecial(true);
          setRandomReason(null);
        } else {
          setIsShowingSpecial(false);
          let nextReason = randomReason;
          if (reasons.length > 1) {
            let attempts = 0;
            while (attempts < 20 && (nextReason === null || nextReason.id === randomReason?.id)) {
              const randomIndex = Math.floor(Math.random() * reasons.length);
              nextReason = reasons[randomIndex];
              attempts++;
            }
          } else {
            nextReason = reasons[0];
          }
          if (nextReason) {
            setRandomReason(nextReason);
            markAsViewed(nextReason.id);
          }
        }
        setIsFlipped(true);
        setIsAnimating(false);
      }, 350);
    } else {
      const showSpecial = allReasonsViewed && Math.random() < 0.3;
      if (showSpecial) {
        setIsShowingSpecial(true);
        setRandomReason(null);
      } else {
        setIsShowingSpecial(false);
        const randomIndex = Math.floor(Math.random() * reasons.length);
        const nextReason = reasons[randomIndex];
        setRandomReason(nextReason);
        markAsViewed(nextReason.id);
      }
      setIsFlipped(true);
      setIsAnimating(false);
    }
  };

  const handleShowSpecialDirectly = () => {
    setIsAnimating(true);
    if (isFlipped) {
      setIsFlipped(false);
      setTimeout(() => {
        setIsShowingSpecial(true);
        setRandomReason(null);
        setIsFlipped(true);
        setIsAnimating(false);
      }, 350);
    } else {
      setIsShowingSpecial(true);
      setRandomReason(null);
      setIsFlipped(true);
      setIsAnimating(false);
    }
  };

  const handleAddReasonSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReasonText.trim()) return;
    onAddReason(newReasonText.trim());
    setNewReasonText('');
    setShowAddForm(false);
  };

  return (
    <div id="reasons-tab" className="space-y-6">
      {/* Floating Sparkles Background Accents */}
      <div className="absolute top-24 right-10 text-white/5 pointer-events-none select-none font-serif text-6xl animate-pulse">✨</div>
      <div className="absolute bottom-10 left-10 text-white/5 pointer-events-none select-none font-serif text-5xl animate-bounce" style={{ animationDuration: '4s' }}>💖</div>

      {/* Header */}
      <div className="text-center space-y-2 relative z-10">
        <div className="inline-flex p-3 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400">
          <Heart className="w-6 h-6 animate-pulse fill-rose-500" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">100 причин моей любви</h2>
        <p className="text-xs md:text-sm text-white/40 max-w-md mx-auto">
          Каждая карточка хранит в себе маленькое откровение о том, за что я бесконечно ценю тебя.
        </p>
      </div>

      {/* Progress Bar */}
      {reasons.length > 0 && (
        <div className="max-w-xs mx-auto space-y-1 relative z-10 bg-slate-950/40 border border-white/5 p-3 rounded-2xl backdrop-blur-sm">
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-sans font-medium">
            <span>Открыто причин</span>
            <span className="font-mono font-bold text-rose-400">{viewedIds.length} из {reasons.length}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-500"
              style={{ width: `${(viewedIds.length / reasons.length) * 100}%` }}
            />
          </div>
          {viewedIds.length >= reasons.length && (
            <div className="pt-2 text-center">
              <button
                onClick={handleShowSpecialDirectly}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 text-[10px] font-bold uppercase tracking-wider transition-all duration-300 shadow-lg shadow-amber-500/20 hover:scale-105"
              >
                <Sparkles className="w-3 h-3 text-slate-950" />
                <span>Открыть 101-ю причину ❤️</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Flip Card Wrapper */}
      <div className="flex flex-col items-center justify-center py-4 space-y-6 relative z-10">
        <div className="relative w-64 h-85 perspective-1000">
          {/* Flipped Interactive Deck Card */}
          <div
            onClick={drawRandomReason}
            className={`w-full h-full duration-500 preserve-3d cursor-pointer relative ${
              isFlipped ? 'rotate-y-180' : ''
            } ${isAnimating ? 'scale-95' : 'scale-100'} transition-transform`}
          >
            {/* Front of Card (Cosmic Cover) */}
            <div className="absolute inset-0 backface-hidden backdrop-blur-xl bg-slate-900/90 border-2 border-amber-500/30 rounded-3xl p-6 flex flex-col justify-between items-center text-center shadow-2xl">
              {/* Top accent */}
              <div className="w-10 h-1 bg-gradient-to-r from-amber-500 to-rose-500 rounded-full" />
              
              <div className="space-y-4 my-auto">
                <div className="relative">
                  <div className="absolute -inset-1 rounded-full bg-rose-500/25 blur-sm animate-pulse" />
                  <Heart className="relative w-12 h-12 text-rose-500 fill-rose-500 mx-auto animate-pulse" />
                </div>
                <h3 className="text-base font-bold text-white font-sans tracking-wide">Что скрывает моё сердце?</h3>
                <p className="text-xs text-slate-400 font-sans">Нажми на карту или кнопку ниже, чтобы открыть причину любви</p>
              </div>

              {/* Action badge */}
              <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-bold uppercase tracking-wider">
                <Shuffle className="w-3 h-3" />
                <span>Открыть тайну</span>
              </div>
            </div>

            {/* Back of Card (The actual Love Reason text) */}
            {isShowingSpecial ? (
              <div className="absolute inset-0 backface-hidden rotate-y-180 backdrop-blur-xl bg-gradient-to-tr from-rose-950/90 via-slate-900/95 to-amber-950/90 border-2 border-amber-400/50 rounded-3xl p-6 flex flex-col justify-between items-center text-center shadow-2xl shadow-amber-500/25">
                {/* Index indicator */}
                <div className="w-full flex justify-between items-center border-b border-amber-500/20 pb-2">
                  <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider">Особенное откровение</span>
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">✨ Бесконечность</span>
                </div>

                <div className="my-auto px-1 w-full">
                  <p className="text-sm md:text-base font-bold text-amber-100 leading-relaxed font-sans italic drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    «На самом деле мне никогда не нужны были причины, чтобы любить тебя. Я люблю тебя просто за то, что ты есть.»
                  </p>
                </div>

                {/* Heart decoration */}
                <div className="relative">
                  <div className="absolute -inset-1 rounded-full bg-amber-500/20 blur-sm animate-pulse" />
                  <Heart className="relative w-7 h-7 text-amber-400 fill-amber-400 opacity-90 animate-pulse" />
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 backface-hidden rotate-y-180 backdrop-blur-xl bg-gradient-to-tr from-slate-950 to-slate-900 border-2 border-rose-500/40 rounded-3xl p-6 flex flex-col justify-between items-center text-center shadow-2xl">
                {/* Index indicator */}
                <div className="w-full flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider">Причина любви</span>
                  <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full">#{randomReason?.index || 0}</span>
                </div>

                <div className="my-auto px-1 w-full">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={randomReason?.id || 'empty'}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.25 }}
                      className="text-sm md:text-base font-medium text-slate-100 leading-relaxed font-sans italic"
                    >
                      «{randomReason?.text || 'Загрузка...'}»
                    </motion.p>
                  </AnimatePresence>
                </div>

                {/* Heart decoration */}
                <div className="relative">
                  <div className="absolute -inset-1 rounded-full bg-rose-500/20 blur-sm" />
                  <Heart className="relative w-7 h-7 text-rose-500 fill-rose-500 opacity-90 animate-pulse" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Shuffle Button */}
        <button
          onClick={drawRandomReason}
          className="flex items-center gap-2 px-6 py-3 rounded-full bg-rose-600 text-white font-bold hover:bg-rose-500 transition-all shadow-lg shadow-rose-600/30 cursor-pointer text-xs uppercase tracking-wider hover:scale-105 active:scale-95 duration-200"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {isFlipped ? 'Открыть другую причину' : 'Открыть случайную'}
        </button>
      </div>

      {/* Admin Panel for adding/deleting reasons - completely isolated to Edit mode */}
      {isEditMode && (
        <div className="space-y-4 max-w-md mx-auto pt-4 border-t border-white/5 relative z-10">
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all cursor-pointer text-xs uppercase tracking-wider"
            >
              <Plus className="w-3.5 h-3.5" />
              Добавить причину
            </button>
            <button
              onClick={() => setShowAdminCatalog(!showAdminCatalog)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700 transition-all cursor-pointer text-xs font-semibold border border-white/10"
            >
              {showAdminCatalog ? <EyeOff className="w-3.5 h-3.5 text-pink-400" /> : <Eye className="w-3.5 h-3.5 text-pink-400" />}
              {showAdminCatalog ? 'Скрыть список причин' : `Управление списком (${reasons.length})`}
            </button>
          </div>

          {/* Add Reason Form */}
          <AnimatePresence>
            {showAddForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                onSubmit={handleAddReasonSubmit}
                className="space-y-3 p-4 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-xl"
              >
                <label className="text-[10px] text-amber-400 uppercase font-bold tracking-wider block">Новая причина ({reasons.length + 1}):</label>
                <textarea
                  required
                  value={newReasonText}
                  onChange={(e) => setNewReasonText(e.target.value)}
                  placeholder="Например: Мне нравится, как ты улыбаешься, когда думаешь, что я не смотрю."
                  rows={2}
                  className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400 resize-none font-sans"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3 py-1.5 rounded-xl text-slate-400 hover:bg-white/5 text-xs font-medium"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-all"
                  >
                    Сохранить
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Admin Directory of Reasons for deletion/management */}
          <AnimatePresence>
            {showAdminCatalog && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden space-y-3"
              >
                <h3 className="text-[10px] font-bold uppercase text-slate-400 tracking-wider text-center border-b border-white/5 pb-2">
                  Список всех причин (Для удаления и редактирования)
                </h3>
                
                <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                  {reasons.map((reason) => (
                    <div
                      key={reason.id}
                      className="flex gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 items-center justify-between"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="flex-shrink-0 w-6 h-6 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center text-[10px] font-mono font-bold">
                          {reason.index}
                        </div>
                        <div className="text-[11px] text-slate-300 font-sans italic truncate max-w-[280px]">
                          {reason.text}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          if (confirm(`Удалить причину #${reason.index}?`)) {
                            onDeleteReason(reason.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-white transition-all cursor-pointer shrink-0"
                        title="Удалить"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {reasons.length === 0 && (
                    <div className="text-center p-4 text-xs text-slate-500">
                      Список причин пока пуст.
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
