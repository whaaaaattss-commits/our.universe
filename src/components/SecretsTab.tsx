/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SecretBonus } from '../types';
import { Lock, Unlock, Sparkles, HelpCircle, Eye, EyeOff } from 'lucide-react';

interface SecretsTabProps {
  secrets: SecretBonus[];
  isEditMode: boolean;
  onUnlockSecret: (code: string) => void;
  onResetSecrets: () => void;
}

export default function SecretsTab({ secrets, isEditMode, onUnlockSecret, onResetSecrets }: SecretsTabProps) {
  const [revealedSecretId, setRevealedSecretId] = useState<string | null>(null);

  const getSecretIcon = (code: string) => {
    switch (code) {
      case 'moon_7':
        return '🌙';
      case 'seconds_heart':
        return '💓';
      default:
        return '🌌';
    }
  };

  const getSecretHint = (code: string) => {
    switch (code) {
      case 'moon_7':
        return 'Пасхалка: Нажмите на Луну в правом верхнем углу шапки приложения ровно 7 раз!';
      case 'seconds_heart':
        return 'Пасхалка: Нажмите на карточку «секунд» в таймере отношений на главном экране!';
      default:
        return 'Выполните скрытое действие во Вселенной отношений.';
    }
  };

  return (
    <div id="secrets-tab" className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-500">
          <Sparkles className="w-6 h-6 animate-spin" style={{ animationDuration: '8s' }} />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Секреты Вселенной</h2>
        <p className="text-xs md:text-sm text-white/40 max-w-md mx-auto">
          Наша история полна тайн. Выполняйте секретные действия в приложении, чтобы разгадать космические шифры и прочесть скрытые послания.
        </p>
      </div>

      {/* Secrets Grid */}
      <div className="grid grid-cols-1 gap-4 max-w-md mx-auto">
        {secrets.map((secret) => {
          const unlocked = secret.isUnlocked;
          const isViewing = revealedSecretId === secret.id;

          return (
            <div
              key={secret.id}
              className={`backdrop-blur-xl border rounded-3xl p-5 relative overflow-hidden transition-all ${
                unlocked
                  ? 'bg-gradient-to-tr from-amber-500/10 to-slate-900 border-amber-500/30 shadow-lg shadow-amber-500/5'
                  : 'bg-slate-900/40 border-slate-850 opacity-80'
              }`}
            >
              {/* Top Row - Status Badge & Icon */}
              <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl filter drop-shadow-md" role="img" aria-label="secret icon">
                    {getSecretIcon(secret.code)}
                  </span>
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-widest font-sans">
                    {unlocked ? 'Шифр разгадан ✨' : 'Секретный сигнал'}
                  </span>
                </div>

                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                    unlocked
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-400 animate-pulse'
                      : 'bg-slate-950 border-slate-800 text-slate-500'
                  }`}
                >
                  {unlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                </div>
              </div>

              {/* Title & Conditions */}
              <div className="space-y-1.5">
                <h3 className={`text-base font-bold ${unlocked ? 'text-white' : 'text-slate-500'}`}>
                  {unlocked ? secret.title : 'Засекреченное послание'}
                </h3>
                <p className="text-xs text-slate-400 font-sans leading-relaxed">
                  {getSecretHint(secret.code)}
                </p>
              </div>

              {/* Unlocked Message Display */}
              {unlocked ? (
                <div className="mt-4 pt-4 border-t border-white/5 space-y-3">
                  <button
                    onClick={() => setRevealedSecretId(isViewing ? null : secret.id)}
                    className="flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                  >
                    {isViewing ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Скрыть послание
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Расшифровать послание
                      </>
                    )}
                  </button>

                  {isViewing && (
                    <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 animate-scale-up">
                      <p className="text-xs text-amber-100/90 leading-relaxed font-sans italic whitespace-pre-wrap select-text">
                        « {secret.content} »
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                /* Admin trigger tool inside ordinary user row for convenience */
                isEditMode && (
                  <div className="mt-4 pt-2 border-t border-white/5 flex justify-end">
                    <button
                      onClick={() => onUnlockSecret(secret.code)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 text-[10px] font-bold hover:bg-amber-400 transition-all cursor-pointer"
                    >
                      Имитировать открытие
                    </button>
                  </div>
                )
              )}
            </div>
          );
        })}
      </div>

      {/* --- EXTRA SECRET CHAMBERS & EASTER EGGS --- */}
      <div className="max-w-md mx-auto pt-8 border-t border-white/5 space-y-6">
        <h3 className="text-sm font-semibold uppercase text-slate-400 tracking-wider text-center flex items-center justify-center gap-1.5">
          <span>🪐</span> Космические Аномалии
        </h3>

        {/* 1. Synth Sound player */}
        <div className="p-5 rounded-3xl bg-slate-900/50 border border-white/5 space-y-3 backdrop-blur-md text-center">
          <p className="text-[10px] text-amber-400 font-mono uppercase tracking-widest">Аномалия №01: Звуковое Эхо</p>
          <h4 className="text-sm font-bold text-white">Резонанс Сердец</h4>
          <p className="text-xs text-slate-400 font-sans leading-relaxed">
            Нажмите на кнопку, чтобы запустить звуковые волны нашей любви, синтезированные в реальном времени.
          </p>
          <button
            type="button"
            onClick={() => {
              try {
                const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
                if (!AudioContext) return;
                const ctx = new AudioContext();
                const freqs = [261.63, 329.63, 392.00, 523.25]; // C major
                freqs.forEach((f, i) => {
                  const osc = ctx.createOscillator();
                  const gain = ctx.createGain();
                  osc.type = 'sine';
                  osc.frequency.setValueAtTime(f, ctx.currentTime);
                  gain.gain.setValueAtTime(0, ctx.currentTime);
                  gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.1);
                  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3 + i * 0.4);
                  osc.connect(gain);
                  gain.connect(ctx.destination);
                  osc.start();
                  osc.stop(ctx.currentTime + 3.5 + i * 0.4);
                });
              } catch (e) {
                console.error(e);
              }
            }}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold hover:bg-amber-400 hover:text-slate-950 transition-all cursor-pointer"
          >
            <span>🔊</span> Настроить частоту
          </button>
        </div>

        {/* 2. Interactive star-connection heart puzzle */}
        <StarConnectionPuzzle />

        {/* 3. ROT13 Cipher Decrypter */}
        <CipherDecoder />
      </div>

      {/* Dev Reset Action */}
      {isEditMode && (
        <div className="flex justify-center pt-6">
          <button
            onClick={onResetSecrets}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-850 text-xs transition-all cursor-pointer"
          >
            Сбросить прогресс всех секретов
          </button>
        </div>
      )}
    </div>
  );
}

function StarConnectionPuzzle() {
  const [activeStars, setActiveStars] = useState<number[]>([]);
  const [puzzleSolved, setPuzzleSolved] = useState(false);

  // 5 Star Coordinates forming a heart shape
  const stars = [
    { id: 1, x: 50, y: 80, label: 'Сближение' },
    { id: 2, x: 20, y: 45, label: 'Доверие' },
    { id: 3, x: 35, y: 20, label: 'Гармония' },
    { id: 4, x: 65, y: 20, label: 'Нежность' },
    { id: 5, x: 80, y: 45, label: 'Вечность' },
  ];

  const handleStarClick = (id: number) => {
    if (puzzleSolved) return;
    if (activeStars.includes(id)) {
      setActiveStars(activeStars.filter((s) => s !== id));
      return;
    }
    const updated = [...activeStars, id];
    setActiveStars(updated);
    if (updated.length === 5) {
      setPuzzleSolved(true);
    }
  };

  return (
    <div className="p-5 rounded-3xl bg-slate-900/50 border border-white/5 space-y-4 backdrop-blur-md relative overflow-hidden">
      <p className="text-[10px] text-rose-400 font-mono uppercase tracking-widest text-center">Аномалия №02: Нити Судьбы</p>
      <h4 className="text-sm font-bold text-white text-center">Гравитация Созвездий</h4>
      <p className="text-xs text-slate-400 font-sans leading-relaxed text-center">
        Соедините все 5 звёзд в созвездии, чтобы открыть скрытое послание.
      </p>

      {/* SVG Container with absolute points */}
      <div className="relative w-full h-48 bg-slate-950/80 border border-white/5 rounded-2xl overflow-hidden mt-2">
        {/* Connection lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {activeStars.map((starId, index) => {
            if (index === 0) return null;
            const from = stars.find((s) => s.id === activeStars[index - 1]);
            const to = stars.find((s) => s.id === starId);
            if (!from || !to) return null;
            return (
              <line
                key={index}
                x1={`${from.x}%`}
                y1={`${from.y}%`}
                x2={`${to.x}%`}
                y2={`${to.y}%`}
                className="stroke-rose-500 stroke-[2] animate-pulse"
                style={{ filter: 'drop-shadow(0 0 4px #ef4444)' }}
              />
            );
          })}
          {puzzleSolved && (
            <line
              x1={`${stars[4].x}%`}
              y1={`${stars[4].y}%`}
              x2={`${stars[0].x}%`}
              y2={`${stars[0].y}%`}
              className="stroke-rose-500 stroke-[2]"
              style={{ filter: 'drop-shadow(0 0 4px #ef4444)' }}
            />
          )}
        </svg>

        {/* Placing stars */}
        {stars.map((star) => {
          const isActive = activeStars.includes(star.id);
          return (
            <button
              key={star.id}
              type="button"
              onClick={() => handleStarClick(star.id)}
              className="absolute group focus:outline-none -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${star.x}%`, top: `${star.y}%` }}
            >
              <span
                className={`flex items-center justify-center w-6 h-6 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'bg-rose-500 text-white scale-110 shadow-[0_0_10px_#f43f5e]'
                    : 'bg-slate-900 border border-white/10 text-slate-400 hover:border-rose-500/50 hover:text-rose-400'
                }`}
              >
                ✦
              </span>
              <span className="absolute top-7 left-1/2 -translate-x-1/2 text-[8px] font-mono tracking-wider opacity-0 group-hover:opacity-100 bg-slate-950 text-white px-1 py-0.5 rounded whitespace-nowrap transition-opacity">
                {star.label}
              </span>
            </button>
          );
        })}
      </div>

      {puzzleSolved && (
        <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/20 text-center animate-scale-up space-y-2 mt-3">
          <p className="text-xs text-rose-300 italic font-serif">
            «Ты соединила наши звёзды в созвездие любви. Расстояние не имеет значения, пока наши души светят на одной частоте. Люблю тебя безумно!»
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveStars([]);
              setPuzzleSolved(false);
            }}
            className="text-[9px] uppercase tracking-wider text-rose-400 font-bold hover:underline"
          >
            Сбросить созвездие
          </button>
        </div>
      )}
    </div>
  );
}

function CipherDecoder() {
  const [shift, setShift] = useState(3);
  const [inputText, setInputText] = useState('ТЫ МОЯ ВСЕЛЕННАЯ');
  const [cipherText, setCipherText] = useState('');

  // Simple Caesar Cipher Decrypter
  React.useEffect(() => {
    const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
    const lowerAlphabet = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
    
    let result = '';
    for (let i = 0; i < inputText.length; i++) {
      const char = inputText[i];
      const idx = alphabet.indexOf(char);
      const lowerIdx = lowerAlphabet.indexOf(char);

      if (idx !== -1) {
        const newIdx = (idx + shift) % alphabet.length;
        result += alphabet[newIdx];
      } else if (lowerIdx !== -1) {
        const newIdx = (lowerIdx + shift) % lowerAlphabet.length;
        result += lowerAlphabet[newIdx];
      } else {
        result += char;
      }
    }
    setCipherText(result);
  }, [inputText, shift]);

  return (
    <div className="p-5 rounded-3xl bg-slate-900/50 border border-white/5 space-y-4 backdrop-blur-md">
      <p className="text-[10px] text-cyan-400 font-mono uppercase tracking-widest text-center">Аномалия №03: Шифратор</p>
      <h4 className="text-sm font-bold text-white text-center">Гравитационный Дешифратор</h4>
      <p className="text-xs text-slate-400 font-sans leading-relaxed text-center">
        Зашифруйте тайное послание сдвигом гравитационных полей (Цезарь) и отправьте любимому человеку!
      </p>

      <div className="space-y-3 pt-2">
        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Сдвиг полей: {shift}</label>
          <input
            type="range"
            min="1"
            max="32"
            value={shift}
            onChange={(e) => setShift(parseInt(e.target.value))}
            className="w-full accent-cyan-500 cursor-pointer"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Открытый текст</label>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Введите текст на русском..."
            className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="p-3.5 rounded-2xl bg-cyan-950/20 border border-cyan-500/15">
          <p className="text-[9px] text-cyan-400 uppercase font-bold tracking-wider mb-1">Шифр:</p>
          <p className="text-sm font-mono font-bold text-white tracking-widest text-center py-1 break-words">
            {cipherText}
          </p>
        </div>
      </div>
    </div>
  );
}
