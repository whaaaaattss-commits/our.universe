/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TimeCapsuleLetter } from '../types';
import { Hourglass, Lock, Unlock, Mail, Plus, Trash2, X, AlertTriangle, Calendar, Check } from 'lucide-react';

interface CapsuleTabProps {
  letters: TimeCapsuleLetter[];
  isEditMode: boolean;
  onAddLetter: (letter: Omit<TimeCapsuleLetter, 'id' | 'isOpened'>) => void;
  onDeleteLetter: (id: string) => void;
}

export default function CapsuleTab({ letters, isEditMode, onAddLetter, onDeleteLetter }: CapsuleTabProps) {
  const [activeLetter, setActiveLetter] = useState<TimeCapsuleLetter | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [countdowns, setCountdowns] = useState<{ [key: string]: string }>({});

  // Form states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [category, setCategory] = useState<'birthday' | 'anniversary' | 'valentines' | 'future' | 'other'>('future');
  const [error, setError] = useState('');

  // Update countdowns for locked letters
  useEffect(() => {
    const updateTimers = () => {
      const newCountdowns: { [key: string]: string } = {};

      letters.forEach((letter) => {
        const unlockTime = new Date(letter.unlockDate).getTime();
        const now = new Date().getTime();
        const diff = unlockTime - now;

        if (diff > 0) {
          const days = Math.floor(diff / (1000 * 60 * 60 * 24));
          const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60)) / 1000); // simplify format
          
          let parts = [];
          if (days > 0) parts.push(`${days}д`);
          if (hours > 0) parts.push(`${hours}ч`);
          parts.push(`${Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))}м`);

          newCountdowns[letter.id] = parts.join(' ');
        } else {
          newCountdowns[letter.id] = 'unlocked';
        }
      });

      setCountdowns(newCountdowns);
    };

    updateTimers();
    const interval = setInterval(updateTimers, 60000); // Update every minute
    return () => clearInterval(interval);
  }, [letters]);

  const handleSaveLetter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim() || !unlockDate) {
      setError('Заполните все поля для создания капсулы времени');
      return;
    }

    onAddLetter({
      title,
      content,
      unlockDate,
      category,
      author: 'Я',
    });

    setTitle('');
    setContent('');
    setUnlockDate('');
    setCategory('future');
    setError('');
    setShowAddForm(false);
  };

  const isLocked = (letter: TimeCapsuleLetter) => {
    const unlockTime = new Date(letter.unlockDate).getTime();
    const now = new Date().getTime();
    return unlockTime > now;
  };

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'birthday':
        return '🎂 День рождения';
      case 'anniversary':
        return '🌌 Годовщина отношений';
      case 'valentines':
        return '❤️ 14 февраля';
      case 'future':
        return '⏳ Письмо в будущее';
      default:
        return '✉️ Особое событие';
    }
  };

  return (
    <div id="capsule-tab" className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-400">
          <Hourglass className="w-6 h-6 animate-spin" style={{ animationDuration: '10s' }} />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Временная Капсула</h2>
        <p className="text-xs md:text-sm text-white/40 max-w-md mx-auto">
          Наши письма и признания, запечатанные сургучной печатью до заветного дня. Время откроет всё в свой час.
        </p>
      </div>

      {/* Edit Trigger */}
      {isEditMode && (
        <div className="flex justify-center">
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-medium hover:bg-amber-400 transition-all cursor-pointer text-xs"
          >
            <Plus className="w-4 h-4" />
            Запечатать новое письмо
          </button>
        </div>
      )}

      {/* Form panel */}
      {showAddForm && (
        <form
          onSubmit={handleSaveLetter}
          className="backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in"
        >
          <h3 className="text-base font-bold text-amber-400">Создать послание в будущее</h3>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 uppercase font-semibold">Заголовок письма</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Напр: Твоему собору в день 20-летия"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-semibold">Повод / Категория</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              >
                <option value="anniversary">Годовщина отношений</option>
                <option value="birthday">День рождения</option>
                <option value="valentines">14 февраля</option>
                <option value="future">Просто в будущее</option>
                <option value="other">Особая дата</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-semibold">Дата открытия</label>
              <input
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-400 uppercase font-semibold">Текст письма</label>
            <textarea
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Напишите всё, что чувствуете сейчас, чтобы запечатать эти эмоции..."
              rows={4}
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
              Запечатать
            </button>
          </div>
        </form>
      )}

      {/* Letters List */}
      <div className="grid grid-cols-1 gap-4 max-w-md mx-auto">
        {letters.map((letter) => {
          const locked = isLocked(letter);
          const timeText = countdowns[letter.id];

          return (
            <div
              key={letter.id}
              onClick={() => {
                if (!locked) {
                  setActiveLetter(letter);
                }
              }}
              className={`group relative p-4 rounded-2xl border backdrop-blur-md transition-all ${
                locked
                  ? 'bg-slate-900/40 border-slate-800 opacity-75 select-none'
                  : 'bg-gradient-to-tr from-violet-950/20 to-slate-900/60 border-violet-500/20 cursor-pointer hover:-translate-y-1 hover:border-violet-500/40'
              }`}
            >
              {/* Category Indicator */}
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                <span>{getCategoryLabel(letter.category)}</span>
                <span className="font-sans font-normal text-slate-500">
                  до {new Date(letter.unlockDate).toLocaleDateString('ru-RU', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>

              {/* Title and Lock block */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                    locked
                      ? 'bg-slate-950 border-slate-800 text-slate-500'
                      : 'bg-violet-500/10 border-violet-500/20 text-violet-400 group-hover:bg-violet-500 group-hover:text-slate-950 group-hover:border-violet-500'
                  }`}
                >
                  {locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-semibold truncate ${locked ? 'text-slate-500' : 'text-white'}`}>
                    {letter.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5 font-sans truncate">
                    {locked ? 'Письмо запечатано' : 'Капсула времени открыта'}
                  </p>
                </div>

                {/* Status Countdown Pill */}
                {locked && timeText && (
                  <div className="px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-[10px] font-mono text-amber-400 flex items-center gap-1">
                    <Hourglass className="w-3 h-3 animate-spin" style={{ animationDuration: '4s' }} />
                    <span>{timeText}</span>
                  </div>
                )}
              </div>

              {/* Delete inside list in Edit mode */}
              {isEditMode && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteLetter(letter.id);
                  }}
                  className="absolute top-2 right-2 p-1 rounded-lg bg-red-950/40 text-red-400 hover:text-white hover:bg-red-500 transition-all cursor-pointer"
                  title="Удалить капсулу"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}

        {letters.length === 0 && (
          <div className="text-center p-8 backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl">
            <p className="text-xs text-slate-400 font-sans">Капсул времени пока нет. Запечатайте первое послание!</p>
          </div>
        )}
      </div>

      {/* FULL-SCREEN IMMERSIVE LETTER VIEW */}
      {activeLetter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fade-in">
          <div
            className="relative w-full max-w-md bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/5 via-slate-900 to-slate-950 border border-amber-500/20 rounded-3xl p-6 shadow-2xl animate-scale-up space-y-4 max-h-[85vh] overflow-y-auto"
            style={{
              backgroundImage: 'radial-gradient(circle at center, rgba(139, 92, 246, 0.05) 0%, rgba(3, 7, 18, 0.95) 100%)',
            }}
          >
            {/* Close Button */}
            <button
              onClick={() => setActiveLetter(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Letter Header */}
            <div className="text-center pb-4 border-b border-white/5 space-y-1">
              <div className="inline-flex p-2.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 mb-2">
                <Mail className="w-5 h-5 animate-bounce" />
              </div>
              <p className="text-[10px] text-amber-400 font-bold uppercase tracking-widest">Капсула Времени Вскрыта</p>
              <h3 className="text-lg font-bold text-white tracking-tight">{activeLetter.title}</h3>
              <p className="text-xs text-slate-400 font-sans">
                Написано: {new Date(activeLetter.unlockDate).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>

            {/* Custom styled handwriting letter container */}
            <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl relative shadow-inner">
              <p className="text-sm text-amber-100/90 leading-relaxed font-sans italic whitespace-pre-wrap select-text">
                {activeLetter.content}
              </p>
            </div>

            {/* Letter Footer Signature */}
            <div className="text-right pt-2 space-y-0.5">
              <p className="text-xs text-slate-500 font-sans">С любовью,</p>
              <p className="text-sm font-semibold text-amber-400 font-sans">{activeLetter.author}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
