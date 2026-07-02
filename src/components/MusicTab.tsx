/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Song } from '../types';
import { Music, Play, ExternalLink, Plus, Trash2, Disc, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CometIcon = ({ className, fill = 'none' }: { className?: string; fill?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill={fill}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="18" cy="6" r="3" />
    <path d="M15.5 8.5C12 11 8 15 4 19" />
    <path d="M16 11C13 13.5 10 16.5 6 21" />
    <path d="M13 6C10 8 7 11 2 15" />
  </svg>
);

interface MusicTabProps {
  songs: Song[];
  isEditMode: boolean;
  onAddSong: (song: Omit<Song, 'id' | 'addedAt'>) => void;
  onDeleteSong: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onPlaySong?: (song: Song) => void;
}

export default function MusicTab({ songs, isEditMode, onAddSong, onDeleteSong, onToggleFavorite, onPlaySong }: MusicTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      setError('Название и исполнитель обязательны');
      return;
    }

    let finalUrl = url.trim();
    // If URL is empty, contains Spotify, or is not a YouTube Music link, convert to proper search format
    if (!finalUrl || finalUrl.toLowerCase().includes('spotify.com') || !finalUrl.toLowerCase().includes('music.youtube.com')) {
      const query = encodeURIComponent(`${title.trim()} ${artist.trim()}`);
      finalUrl = `https://music.youtube.com/search?q=${query}`;
    }

    onAddSong({ title: title.trim(), artist: artist.trim(), url: finalUrl });
    setTitle('');
    setArtist('');
    setUrl('');
    setError('');
    setShowAddForm(false);
  };

  const getGradient = (index: number) => {
    const gradients = [
      'from-rose-600/20 to-purple-600/20 border-rose-500/20 hover:border-rose-500/40 hover:shadow-rose-500/10',
      'from-purple-600/20 to-indigo-600/20 border-purple-500/20 hover:border-purple-500/40 hover:shadow-purple-500/10',
      'from-indigo-600/20 to-blue-600/20 border-indigo-500/20 hover:border-indigo-500/40 hover:shadow-indigo-500/10',
      'from-blue-600/20 to-emerald-600/20 border-blue-500/20 hover:border-blue-500/40 hover:shadow-blue-500/10',
      'from-amber-600/20 to-rose-600/20 border-amber-500/20 hover:border-amber-500/40 hover:shadow-amber-500/10',
    ];
    return gradients[index % gradients.length];
  };

  const displayedSongs = filter === 'favorites' 
    ? songs.filter(s => s.isFavorite) 
    : songs;

  const handleCardClick = (song: Song) => {
    // Generate YouTube Music search link dynamically if not already YT Music link
    const ytMusicUrl = song.url && song.url.toLowerCase().includes('music.youtube.com')
      ? song.url
      : `https://music.youtube.com/search?q=${encodeURIComponent(song.title + ' ' + song.artist)}`;
    
    if (onPlaySong) {
      onPlaySong(song);
    }
    window.open(ytMusicUrl, '_blank');
  };

  return (
    <div id="music-tab" className="space-y-6">
      {/* Floating Music Notes Back Accent */}
      <div className="absolute top-24 right-10 text-white/5 pointer-events-none select-none font-serif text-6xl animate-pulse">🎵</div>
      <div className="absolute bottom-10 left-10 text-white/5 pointer-events-none select-none font-serif text-5xl animate-bounce" style={{ animationDuration: '4s' }}>🎶</div>

      {/* Tab Header */}
      <div className="text-center space-y-2 relative z-10">
        <div className="inline-flex p-3 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.15)]">
          <Music className="w-6 h-6 animate-pulse" />
        </div>
        <h2 className="text-xl md:text-2xl font-serif tracking-widest text-white uppercase">Наш плейлист</h2>
      </div>

      {/* Filter Tabs & Add button */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 max-w-2xl mx-auto relative z-10 px-2">
        <div className="flex bg-slate-900/60 p-1 rounded-full border border-white/5">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'all'
                ? 'bg-rose-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            Все песни ({songs.length})
          </button>
          <button
            onClick={() => setFilter('favorites')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              filter === 'favorites'
                ? 'bg-rose-500 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CometIcon className="w-3.5 h-3.5 fill-current text-yellow-400" fill="currentColor" />
            Любимые ({songs.filter(s => s.isFavorite).length})
          </button>
        </div>

        {isEditMode && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-bold hover:bg-amber-400 transition-all cursor-pointer shadow-md shadow-amber-500/20 uppercase tracking-wider text-[10px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Добавить песню
          </button>
        )}
      </div>

      {/* Add Song Form Panel */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="backdrop-blur-xl bg-slate-900/95 border border-amber-500/40 rounded-2xl p-5 space-y-4 max-w-md mx-auto shadow-2xl animate-fade-in relative z-20"
        >
          <h3 className="text-base font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
            <Sparkles className="w-4 h-4" /> Добавить песню
          </h3>
          
          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Название песни</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Sweater Weather"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Исполнитель</label>
            <input
              type="text"
              required
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Например: The Neighbourhood"
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Ссылка на YouTube Music (Необязательно)</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://music.youtube.com/..."
              className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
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

      {/* Playlist Grid of Beautiful Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto relative z-10 px-2">
        <AnimatePresence mode="popLayout">
          {displayedSongs.map((song, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <motion.div
                key={song.id}
                layout
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ scale: 1.025, translateY: -3 }}
                whileTap={{ scale: 0.975 }}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => handleCardClick(song)}
                className={`group relative flex items-center gap-4 p-4 rounded-2xl border backdrop-blur-md bg-gradient-to-br ${getGradient(
                  idx
                )} transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl`}
              >
                {/* Vinyl record spinning */}
                <div className="relative flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-tr from-slate-950 to-slate-800 flex items-center justify-center border border-white/20 shadow-md">
                  <motion.div 
                    animate={isHovered ? { rotate: 360 } : { rotate: 0 }}
                    transition={isHovered ? { repeat: Infinity, duration: 4, ease: "linear" } : { duration: 0.5 }}
                    className="flex items-center justify-center"
                  >
                    <Disc className="w-7 h-7 text-rose-400/90" />
                  </motion.div>
                  <div className="absolute w-2 h-2 rounded-full bg-slate-900 border border-white/30" />
                </div>

                {/* Song Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs md:text-sm font-bold text-white truncate transition-colors group-hover:text-rose-300">
                      {song.title}
                    </h4>
                    {/* Equalizer animation */}
                    {isHovered && (
                      <div className="flex items-end gap-0.5 h-3.5 w-4 pb-0.5 shrink-0">
                        <span className="w-0.5 bg-rose-400 rounded-full animate-bounce h-1" style={{ animationDuration: '0.6s', minHeight: '3px' }}></span>
                        <span className="w-0.5 bg-rose-400 rounded-full animate-bounce h-2" style={{ animationDuration: '0.4s', animationDelay: '0.15s', minHeight: '3px' }}></span>
                        <span className="w-0.5 bg-rose-400 rounded-full animate-bounce h-1.5" style={{ animationDuration: '0.8s', animationDelay: '0.3s', minHeight: '3px' }}></span>
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5 font-sans">{song.artist}</p>
                </div>

                {/* Right Side Actions */}
                <div className="flex items-center gap-1.5 relative z-20">
                  {/* Heart button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(song.id);
                    }}
                    className={`p-2 rounded-xl border transition-all duration-300 hover:scale-110 ${
                      song.isFavorite
                        ? 'bg-yellow-500/20 border-yellow-500/40 text-yellow-400'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-yellow-400 hover:bg-yellow-500/10 hover:border-yellow-500/30'
                    }`}
                    title={song.isFavorite ? "Убрать из любимых" : "Добавить в любимые"}
                  >
                    <CometIcon className={`w-4 h-4 ${song.isFavorite ? 'text-yellow-400 drop-shadow-[0_0_6px_rgba(250,204,21,0.6)]' : ''}`} fill={song.isFavorite ? 'currentColor' : 'none'} />
                  </button>

                  {/* Delete button (Edit mode only) */}
                  {isEditMode && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSong(song.id);
                      }}
                      className="p-2 rounded-xl bg-red-950/40 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white hover:border-red-500 transition-all hover:scale-110"
                      title="Удалить песню"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {displayedSongs.length === 0 && (
          <div className="col-span-1 sm:col-span-2 text-center p-8 backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl">
            <p className="text-xs text-slate-400 font-sans">
              {filter === 'favorites' 
                ? 'Список любимых треков пока пуст. Нажмите на комету рядом с песней! ☄️' 
                : 'Плейлист пуст. Добавьте первую песню в режиме редактирования!'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
