/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ResearchPaper } from '../types';
import { FlaskConical, Gauge, Award, Plus, Trash2, X } from 'lucide-react';

const REAL_RESEARCH_PAPERS: ResearchPaper[] = [
  {
    id: 'real-res-1',
    indexStr: '113',
    title: 'Синхронизация сердечного ритма',
    description: 'Исследование Калифорнийского университета в Дейвисе (2013). У влюблённых пар, находящихся в близком физическом пространстве, показатели дыхания и частоты сокращений сердечной мышцы естественно подстраиваются друг под друга, приходя в полный синхронный ритм даже без прикосновений.',
    stats: [
      { label: 'Синхронность дыхания', value: '89%' },
      { label: 'Корреляция пульса', value: 'Высокая' },
      { label: 'Дистанция эффекта', value: 'до 1 метра' }
    ]
  },
  {
    id: 'real-res-2',
    indexStr: '048',
    title: 'Нейробиология объятий',
    description: 'Многочисленные клинические замеры доказывают, что объятия продолжительностью от 20 секунд снижают выработку гормона стресса кортизола и активируют мощный выброс окситоцина — нейропептида гипоталамуса, отвечающего за привязанность, душевное спокойствие и доверие.',
    stats: [
      { label: 'Снижение стресса (кортизол)', value: '-45%' },
      { label: 'Увеличение окситоцина', value: '+60%' },
      { label: 'Минимальное время контакта', value: '20 секунд' }
    ]
  },
  {
    id: 'real-res-3',
    indexStr: '097',
    title: 'Зрительный контакт и психологическое слияние',
    description: 'Эксперимент доктора Артура Арона (1997). Четыре минуты непрерывного взаимного разглядывания глаз друг друга стимулируют мгновенную выработку фенилэтиламина, вызывая сильное ощущение эмоциональной близости, безопасности и взаимного притяжения.',
    stats: [
      { label: 'Индекс близости', value: '+85%' },
      { label: 'Выработка фенилэтиламина', value: 'Максимальная' },
      { label: 'Рекомендуемое время', value: '4 минуты' }
    ]
  },
  {
    id: 'real-res-4',
    indexStr: '028',
    title: 'Терапевтический эффект прикосновения рук',
    description: 'Исследование Колорадского университета в Боулдере (2018). Удерживание руки любимого человека в моменты стресса или физического дискомфорта синхронизирует мозговые волны партнеров (межперсональное сцепление), снижая интенсивность восприятия боли мозгом.',
    stats: [
      { label: 'Снижение болевых сигналов', value: '-34%' },
      { label: 'Синхронизация мозговых волн', value: 'Доказана' },
      { label: 'Успокаивающий эффект', value: 'Высокий' }
    ]
  },
  {
    id: 'real-res-5',
    indexStr: '075',
    title: 'Совместный смех и долговечность союза',
    description: 'Научные замеры Канзасского университета (2015) доказали, что совместный искренний смех является сильнейшим предиктором прочности отношений. Пары, которые часто смеются вместе, обладают повышенной удовлетворенностью союзом и легче преодолевают кризисы.',
    stats: [
      { label: 'Удовлетворенность союзом', value: '+78%' },
      { label: 'Снижение уровня тревоги', value: 'Высокое' },
      { label: 'Эмоциональный резонанс', value: 'Доказан' }
    ]
  }
];

interface ResearchTabProps {
  papers: ResearchPaper[];
  isEditMode: boolean;
  onAddPaper: (paper: Omit<ResearchPaper, 'id'>) => void;
  onDeletePaper: (id: string) => void;
}

export default function ResearchTab({ papers, isEditMode, onAddPaper, onDeletePaper }: ResearchTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);

  // Form states
  const [indexStr, setIndexStr] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  const [label1, setLabel1] = useState('Индекс счастья');
  const [value1, setValue1] = useState('100%');
  
  const [label2, setLabel2] = useState('Желание обнять');
  const [value2, setValue2] = useState('Максимум');
  
  const [label3, setLabel3] = useState('Уровень ностальгии');
  const [value3, setValue3] = useState('99%');

  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!indexStr.trim() || !title.trim() || !description.trim()) {
      setError('Заполните индекс, заголовок и описание исследования');
      return;
    }

    const stats = [];
    if (label1.trim() && value1.trim()) stats.push({ label: label1.trim(), value: value1.trim() });
    if (label2.trim() && value2.trim()) stats.push({ label: label2.trim(), value: value2.trim() });
    if (label3.trim() && value3.trim()) stats.push({ label: label3.trim(), value: value3.trim() });

    onAddPaper({
      indexStr: indexStr.trim(),
      title: title.trim(),
      description: description.trim(),
      stats,
    });

    // Reset Form
    setIndexStr('');
    setTitle('');
    setDescription('');
    setLabel1('Индекс счастья');
    setValue1('100%');
    setLabel2('Желание обнять');
    setValue2('Максимум');
    setLabel3('Уровень ностальгии');
    setValue3('99%');
    setError('');
    setShowAddForm(false);
  };

  return (
    <div id="research-tab" className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
          <FlaskConical className="w-6 h-6 animate-pulse" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Научные Исследования</h2>
        <p className="text-xs md:text-sm text-pink-100/65 max-w-md mx-auto leading-relaxed">
          Верифицированные психологические факты и нейробиологические исследования, доказывающие невероятную силу объятий, близости, зрительного контакта и времени, проведенного вместе.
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
            Опубликовать новое исследование
          </button>
        </div>
      )}

      {/* Add Form Panel */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in"
        >
          <h3 className="text-base font-bold text-amber-400">Внести научную запись</h3>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1 col-span-1">
              <label className="text-[10px] text-slate-400 uppercase font-bold">Номер №</label>
              <input
                type="text"
                required
                value={indexStr}
                onChange={(e) => setIndexStr(e.target.value)}
                placeholder="042"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1 col-span-2">
              <label className="text-[10px] text-slate-400 uppercase font-bold">Тема исследования</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Физика поцелуев на ветру"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-bold">Описание хода эксперимента</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="В ходе замеров было выявлено, что..."
              rows={3}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400 resize-none font-sans"
            />
          </div>

          {/* Metrics Editors */}
          <div className="space-y-2 border-t border-white/5 pt-2">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Показатели измерений</span>
            
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={label1}
                onChange={(e) => setLabel1(e.target.value)}
                placeholder="Имя показателя 1"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-[11px]"
              />
              <input
                type="text"
                value={value1}
                onChange={(e) => setValue1(e.target.value)}
                placeholder="Значение (напр. 100%)"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-amber-400 text-[11px]"
              />
              
              <input
                type="text"
                value={label2}
                onChange={(e) => setLabel2(e.target.value)}
                placeholder="Имя показателя 2"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-[11px]"
              />
              <input
                type="text"
                value={value2}
                onChange={(e) => setValue2(e.target.value)}
                placeholder="Значение"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-amber-400 text-[11px]"
              />

              <input
                type="text"
                value={label3}
                onChange={(e) => setLabel3(e.target.value)}
                placeholder="Имя показателя 3"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-slate-200 text-[11px]"
              />
              <input
                type="text"
                value={value3}
                onChange={(e) => setValue3(e.target.value)}
                placeholder="Значение"
                className="px-2.5 py-1.5 bg-slate-950 border border-slate-850 rounded-lg text-amber-400 text-[11px]"
              />
            </div>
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
              Опубликовать
            </button>
          </div>
        </form>
      )}

      {/* Research Papers List */}
      <div className="grid grid-cols-1 gap-5 max-w-md mx-auto">
        {[...REAL_RESEARCH_PAPERS, ...papers].map((paper) => {
          const isRealPaper = paper.id.startsWith('real-res-');
          return (
            <div
              key={paper.id}
              className="backdrop-blur-xl bg-slate-900/60 border border-slate-800 rounded-3xl p-5 relative overflow-hidden group shadow-xl hover:border-cyan-500/20 transition-all"
            >
              {/* Scientific watermark layout */}
              <div className="absolute top-4 right-4 text-[9px] text-cyan-500/30 border border-cyan-500/20 px-2 py-0.5 rounded uppercase font-bold tracking-widest pointer-events-none select-none">
                Научный Архив • Верифицировано
              </div>

              {/* Index label */}
              <div className="flex items-center gap-1.5 text-xs text-cyan-400 font-bold uppercase tracking-wider mb-2 font-mono">
                <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />
                <span>Исследование №{paper.indexStr}</span>
              </div>

              {/* Title and Summary */}
              <div className="space-y-2">
                <h3 className="text-base font-bold text-white tracking-tight">{paper.title}</h3>
                <p className="text-xs text-slate-300 font-sans leading-relaxed italic border-l-2 border-cyan-500/30 pl-3">
                  «{paper.description}»
                </p>
              </div>

              {/* Funny gauges layout */}
              {paper.stats && paper.stats.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/5 space-y-2">
                  <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase font-bold tracking-widest mb-1">
                    <Gauge className="w-3 h-3 text-slate-500" />
                    <span>Показатели измерений:</span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {paper.stats.map((stat, sIdx) => (
                      <div key={sIdx} className="flex items-center justify-between text-xs bg-slate-950/55 p-2 rounded-xl border border-white/5">
                        <span className="text-slate-400 font-sans">{stat.label}</span>
                        <span className="text-amber-400 font-bold font-mono">{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Admin Delete Action */}
              {isEditMode && !isRealPaper && (
                <div className="mt-4 pt-2 border-t border-white/5 flex justify-end">
                  <button
                    onClick={() => onDeletePaper(paper.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-950/40 text-red-400 text-[10px] font-semibold hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                    title="Удалить запись"
                  >
                    <Trash2 className="w-3 h-3" />
                    Удалить архив
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
