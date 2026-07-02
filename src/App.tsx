/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AppState, Song, MemoryStar, LoveReason, MapPoint, TimeCapsuleLetter, QuizQuestion, ResearchPaper, GalleryPhoto } from './types';
import { loadAppState, saveAppState } from './stateLoader';
import { DAILY_PHRASES } from './initialData';
import { seedFirebaseIfEmpty, subscribeToFirebaseState, updateFirebaseSlice } from './lib/firebase';

// Sub-components
import StarsBackground from './components/StarsBackground';
import Counter from './components/Counter';
import MusicTab from './components/MusicTab';
import ConstellationTab from './components/ConstellationTab';
import ReasonsTab from './components/ReasonsTab';
import MapTab from './components/MapTab';
import GalleryTab from './components/GalleryTab';
import CapsuleTab from './components/CapsuleTab';
import WalkPlannerTab from './components/WalkPlannerTab';
import ResearchTab from './components/ResearchTab';
import SecretsTab from './components/SecretsTab';

// Icons
import {
  Heart,
  Lock,
  Unlock,
  Moon,
  ArrowLeft,
  Music,
  Sparkles,
  MapPin,
  Image as ImageIcon,
  Hourglass,
  HelpCircle,
  FlaskConical,
  Settings,
  X,
  RefreshCw,
  Key,
  Menu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<string>('home');
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [showPasscodeModal, setShowPasscodeModal] = useState<boolean>(false);
  const [passcodeInput, setPasscodeInput] = useState<string>('');
  const [passcodeError, setPasscodeError] = useState<string>('');
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  // Easter Eggs triggers
  const [moonClicks, setMoonClicks] = useState(0);
  const [titleClicks, setTitleClicks] = useState(0);
  const [secretAlert, setSecretAlert] = useState<string | null>(null);

  // Drawer Sidebar Toggle
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Phrase of the day cycle
  const [phraseIdx, setPhraseIdx] = useState(() => {
    const day = new Date().getDate();
    return day % DAILY_PHRASES.length;
  });

  // Special dates & Final letter states
  const [songSecretUnlockedAlert, setSongSecretUnlockedAlert] = useState<boolean>(false);
  const [allSecretsFound, setAllSecretsFound] = useState<boolean>(false);
  const [showFinalLetterModal, setShowFinalLetterModal] = useState<boolean>(false);
  const [modalSpecialDates, setModalSpecialDates] = useState<any[]>([]);
  const [modalLetterText, setModalLetterText] = useState<string>('');
  const [modalPhrasesText, setModalPhrasesText] = useState<string>('');

  const phrasesList = state.dailyPhrases && state.dailyPhrases.length > 0 ? state.dailyPhrases : DAILY_PHRASES;

  useEffect(() => {
    if (showSettingsModal) {
      setModalSpecialDates(state.specialDates || []);
      setModalLetterText(state.finalLetterText || '');
      setModalPhrasesText((state.dailyPhrases || DAILY_PHRASES).join('\n'));
    }
  }, [showSettingsModal, state.specialDates, state.finalLetterText, state.dailyPhrases]);

  const getActiveSpecialDate = () => {
    if (state.forceCelebrationMode) {
      // Return a simulated special date
      return {
        id: 'test-celebration',
        date: 'test',
        label: 'Праздничный режим 🎉',
        phrase: 'С праздником нас, моя любовь! Какое счастье быть с тобой рядом в этой прекрасной Вселенной. 💕',
        warmTheme: true
      };
    }
    if (!state.specialDates) return null;
    const today = new Date();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const currentMMDD = `${mm}-${dd}`;
    
    return state.specialDates.find(sd => sd.date === currentMMDD) || null;
  };

  const activeSpecialDate = getActiveSpecialDate();

  const checkAllSecretsStatus = () => {
    try {
      const stored = localStorage.getItem('nasha_vselennaya_found_secrets_v1');
      const found = stored ? JSON.parse(stored) : {};
      
      const moonUnlocked = state.secrets.find(s => s.code === 'moon_7')?.isUnlocked || found.moon_7;
      const secondsUnlocked = state.secrets.find(s => s.code === 'seconds_heart')?.isUnlocked || found.seconds_heart;
      
      const allFound = !!(
        moonUnlocked &&
        secondsUnlocked &&
        found.gallery_hold &&
        found.song_12_plays &&
        found.reasons_all
      );
      
      setAllSecretsFound(allFound);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    checkAllSecretsStatus();
    
    const handleCheck = () => {
      checkAllSecretsStatus();
    };
    
    window.addEventListener('gallery_secret_unlocked', handleCheck);
    window.addEventListener('song_secret_unlocked', handleCheck);
    window.addEventListener('reasons_secret_unlocked', handleCheck);
    
    return () => {
      window.removeEventListener('gallery_secret_unlocked', handleCheck);
      window.removeEventListener('song_secret_unlocked', handleCheck);
      window.removeEventListener('reasons_secret_unlocked', handleCheck);
    };
  }, [state.secrets]);

  const handlePlaySong = (song: Song) => {
    try {
      const countsStr = localStorage.getItem('song_play_counts') || '{}';
      const counts = JSON.parse(countsStr);
      counts[song.id] = (counts[song.id] || 0) + 1;
      localStorage.setItem('song_play_counts', JSON.stringify(counts));

      const hasSeen = localStorage.getItem('has_seen_song_secret') === 'true';
      if (counts[song.id] >= 12 && !hasSeen) {
        localStorage.setItem('has_seen_song_secret', 'true');
        
        try {
          const stored = localStorage.getItem('nasha_vselennaya_found_secrets_v1');
          const foundSecrets = stored ? JSON.parse(stored) : {};
          foundSecrets.song_12_plays = true;
          localStorage.setItem('nasha_vselennaya_found_secrets_v1', JSON.stringify(foundSecrets));
          window.dispatchEvent(new CustomEvent('song_secret_unlocked'));
        } catch (e) {
          console.error(e);
        }

        setSongSecretUnlockedAlert(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Real-time Firebase Cloud Storage synchronization
  useEffect(() => {
    let unsub: (() => void) | undefined;

    async function initFirebaseSync() {
      await seedFirebaseIfEmpty();
      unsub = subscribeToFirebaseState((updatedState) => {
        setState((prev) => {
          const newState = {
            ...prev,
            ...updatedState,
          };
          saveAppState(newState); // Keep localStorage updated as fallback
          return newState;
        });
      });
    }

    initFirebaseSync();

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const handleMoonClick = () => {
    const nextCount = moonClicks + 1;
    setMoonClicks(nextCount);
    
    if (nextCount === 7) {
      setMoonClicks(0);
      unlockSecretByCode('moon_7');
      setSecretAlert('moon_7');
    }
  };

  const handleTitleClick = () => {
    const nextCount = titleClicks + 1;
    setTitleClicks(nextCount);
    if (nextCount === 5) {
      setTitleClicks(0);
      unlockSecretByCode('moon_7'); // Auto-unlock secrets
      setActiveTab('secrets');
      setSecretAlert('moon_7');
    }
  };

  const phraseTimerRef = useRef<any>(null);

  const handlePhraseMouseDown = () => {
    if (phraseTimerRef.current) {
      clearTimeout(phraseTimerRef.current);
    }
    phraseTimerRef.current = setTimeout(() => {
      unlockSecretByCode('moon_7'); // Auto-unlock secrets
      setActiveTab('secrets');
      setIsSidebarOpen(false);
      setSecretAlert('moon_7');
    }, 2000); // 2 seconds hold
  };

  const handlePhraseMouseUp = () => {
    if (phraseTimerRef.current) {
      clearTimeout(phraseTimerRef.current);
      phraseTimerRef.current = null;
    }
  };

  const handlePhraseTouchStart = () => {
    if (phraseTimerRef.current) {
      clearTimeout(phraseTimerRef.current);
    }
    phraseTimerRef.current = setTimeout(() => {
      unlockSecretByCode('moon_7'); // Auto-unlock secrets
      setActiveTab('secrets');
      setIsSidebarOpen(false);
      setSecretAlert('moon_7');
    }, 2000); // 2 seconds hold
  };

  const handlePhraseTouchEnd = () => {
    if (phraseTimerRef.current) {
      clearTimeout(phraseTimerRef.current);
      phraseTimerRef.current = null;
    }
  };

  const handleTriggerSecondsSecret = () => {
    unlockSecretByCode('seconds_heart');
  };

  const unlockSecretByCode = (code: string) => {
    setState((prev) => {
      const updatedSecrets = prev.secrets.map((sec) =>
        sec.code === code ? { ...sec, isUnlocked: true } : sec
      );
      updateFirebaseSlice('secrets', { list: updatedSecrets });
      return { ...prev, secrets: updatedSecrets };
    });
    try {
      const stored = localStorage.getItem('nasha_vselennaya_found_secrets_v1');
      const found = stored ? JSON.parse(stored) : {};
      found[code] = true;
      localStorage.setItem('nasha_vselennaya_found_secrets_v1', JSON.stringify(found));
      checkAllSecretsStatus();
    } catch (e) {
      console.error(e);
    }
  };

  // State modification functions synced with Firebase
  const handleAddSong = (newSong: Omit<Song, 'id' | 'addedAt'>) => {
    setState((prev) => {
      const song: Song = {
        ...newSong,
        id: `song-${Date.now()}`,
        addedAt: new Date().toISOString().split('T')[0],
      };
      const updatedSongs = [...prev.songs, song];
      updateFirebaseSlice('songs', { list: updatedSongs });
      return { ...prev, songs: updatedSongs };
    });
  };

  const handleDeleteSong = (id: string) => {
    setState((prev) => {
      const updatedSongs = prev.songs.filter((s) => s.id !== id);
      updateFirebaseSlice('songs', { list: updatedSongs });
      return { ...prev, songs: updatedSongs };
    });
  };

  const handleAddMemory = (newMemory: Omit<MemoryStar, 'id'>) => {
    setState((prev) => {
      const star: MemoryStar = {
        ...newMemory,
        id: `memory-${Date.now()}`,
      };
      const updatedMemories = [...prev.memories, star];
      updateFirebaseSlice('memories', { list: updatedMemories });
      return { ...prev, memories: updatedMemories };
    });
  };

  const handleDeleteMemory = (id: string) => {
    setState((prev) => {
      const updatedMemories = prev.memories.filter((m) => m.id !== id);
      updateFirebaseSlice('memories', { list: updatedMemories });
      return { ...prev, memories: updatedMemories };
    });
  };

  const handleAddReason = (text: string) => {
    setState((prev) => {
      const nextIndex = prev.reasons.length + 1;
      const reason: LoveReason = {
        id: `reason-${Date.now()}`,
        index: nextIndex,
        text,
      };
      const updatedReasons = [...prev.reasons, reason];
      updateFirebaseSlice('reasons', { list: updatedReasons });
      return { ...prev, reasons: updatedReasons };
    });
  };

  const handleDeleteReason = (id: string) => {
    setState((prev) => {
      const filtered = prev.reasons.filter((r) => r.id !== id);
      const reindexed = filtered.map((r, idx) => ({ ...r, index: idx + 1 }));
      updateFirebaseSlice('reasons', { list: reindexed });
      return { ...prev, reasons: reindexed };
    });
  };

  const handleAddPoint = (newPoint: Omit<MapPoint, 'id'>) => {
    setState((prev) => {
      const point: MapPoint = {
        ...newPoint,
        id: `point-${Date.now()}`,
      };
      const updatedPoints = [...prev.mapPoints, point];
      updateFirebaseSlice('mapPoints', { list: updatedPoints });
      return { ...prev, mapPoints: updatedPoints };
    });
  };

  const handleDeletePoint = (id: string) => {
    setState((prev) => {
      const updatedPoints = prev.mapPoints.filter((p) => p.id !== id);
      updateFirebaseSlice('mapPoints', { list: updatedPoints });
      return { ...prev, mapPoints: updatedPoints };
    });
  };

  const handleAddPhoto = (newPhoto: Omit<GalleryPhoto, 'id'>) => {
    setState((prev) => {
      const photo: GalleryPhoto = {
        ...newPhoto,
        id: `g-${Date.now()}`,
      };
      const updatedPhotos = [...prev.photos, photo];
      updateFirebaseSlice('photos', { list: updatedPhotos });
      return { ...prev, photos: updatedPhotos };
    });
  };

  const handleDeletePhoto = (id: string) => {
    setState((prev) => {
      const updatedPhotos = prev.photos.filter((p) => p.id !== id);
      updateFirebaseSlice('photos', { list: updatedPhotos });
      return { ...prev, photos: updatedPhotos };
    });
  };

  const handleToggleFavoriteSong = (id: string) => {
    setState((prev) => {
      const updatedSongs = prev.songs.map((s) =>
        s.id === id ? { ...s, isFavorite: !s.isFavorite } : s
      );
      updateFirebaseSlice('songs', { list: updatedSongs });
      return { ...prev, songs: updatedSongs };
    });
  };

  const handleAddCategory = (newCat: { id: string; title: string }) => {
    setState((prev) => {
      const currentCats = prev.galleryCategories || [
        { id: 'summer', title: 'Лето' },
        { id: 'walks', title: 'Прогулки' },
        { id: 'evenings', title: 'Вечера' },
        { id: 'travels', title: 'Путешествия' }
      ];
      const updatedCats = [...currentCats, newCat];
      updateFirebaseSlice('galleryCategories', { list: updatedCats });
      return { ...prev, galleryCategories: updatedCats };
    });
  };

  const handleDeleteCategory = (catId: string) => {
    setState((prev) => {
      const currentCats = prev.galleryCategories || [
        { id: 'summer', title: 'Лето' },
        { id: 'walks', title: 'Прогулки' },
        { id: 'evenings', title: 'Вечера' },
        { id: 'travels', title: 'Путешествия' }
      ];
      const updatedCats = currentCats.filter((c) => c.id !== catId);
      // Clean up or reassign photos belonging to the deleted category
      const updatedPhotos = prev.photos.filter((p) => p.category !== catId);
      updateFirebaseSlice('galleryCategories', { list: updatedCats });
      updateFirebaseSlice('photos', { list: updatedPhotos });
      return { ...prev, galleryCategories: updatedCats, photos: updatedPhotos };
    });
  };

  const handleRenameCategory = (catId: string, newTitle: string) => {
    setState((prev) => {
      const currentCats = prev.galleryCategories || [
        { id: 'summer', title: 'Лето' },
        { id: 'walks', title: 'Прогулки' },
        { id: 'evenings', title: 'Вечера' },
        { id: 'travels', title: 'Путешествия' }
      ];
      const updatedCats = currentCats.map((c) =>
        c.id === catId ? { ...c, title: newTitle } : c
      );
      updateFirebaseSlice('galleryCategories', { list: updatedCats });
      return { ...prev, galleryCategories: updatedCats };
    });
  };

  const handleAddLetter = (newLetter: Omit<TimeCapsuleLetter, 'id'>) => {
    setState((prev) => {
      const letter: TimeCapsuleLetter = {
        ...newLetter,
        id: `letter-${Date.now()}`,
      };
      const updatedLetters = [...prev.capsuleLetters, letter];
      updateFirebaseSlice('capsuleLetters', { list: updatedLetters });
      return { ...prev, capsuleLetters: updatedLetters };
    });
  };

  const handleDeleteLetter = (id: string) => {
    setState((prev) => {
      const updatedLetters = prev.capsuleLetters.filter((l) => l.id !== id);
      updateFirebaseSlice('capsuleLetters', { list: updatedLetters });
      return { ...prev, capsuleLetters: updatedLetters };
    });
  };

  const handleAddQuestion = (newQuestion: Omit<QuizQuestion, 'id'>) => {
    setState((prev) => {
      const question: QuizQuestion = {
        ...newQuestion,
        id: `quiz-${Date.now()}`,
      };
      const updatedQuestions = [...prev.quizQuestions, question];
      updateFirebaseSlice('quizQuestions', { list: updatedQuestions });
      return { ...prev, quizQuestions: updatedQuestions };
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setState((prev) => {
      const updatedQuestions = prev.quizQuestions.filter((q) => q.id !== id);
      updateFirebaseSlice('quizQuestions', { list: updatedQuestions });
      return { ...prev, quizQuestions: updatedQuestions };
    });
  };

  const handleAddPaper = (newPaper: Omit<ResearchPaper, 'id'>) => {
    setState((prev) => {
      const paper: ResearchPaper = {
        ...newPaper,
        id: `res-${Date.now()}`,
      };
      const updatedPapers = [...prev.researchPapers, paper];
      updateFirebaseSlice('researchPapers', { list: updatedPapers });
      return { ...prev, researchPapers: updatedPapers };
    });
  };

  const handleDeletePaper = (id: string) => {
    setState((prev) => {
      const updatedPapers = prev.researchPapers.filter((p) => p.id !== id);
      updateFirebaseSlice('researchPapers', { list: updatedPapers });
      return { ...prev, researchPapers: updatedPapers };
    });
  };

  const handleResetSecrets = () => {
    setState((prev) => {
      const reset = prev.secrets.map((s) => ({ ...s, isUnlocked: false }));
      updateFirebaseSlice('secrets', { list: reset });
      return { ...prev, secrets: reset };
    });
  };

  const handleVerifyPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput === state.editPasswordHash) {
      setIsEditMode(true);
      setShowPasscodeModal(false);
      setPasscodeInput('');
      setPasscodeError('');
    } else {
      setPasscodeError('Неверный код доступа. Попробуйте еще раз.');
    }
  };

  const handleSaveSettings = (
    newStartDate: string,
    newPassword: string,
    newLetterText?: string,
    newSpecialDates?: any[],
    newForceCelebration?: boolean,
    newDailyPhrases?: string[]
  ) => {
    setState((prev) => {
      const updatedHash = newPassword || prev.editPasswordHash;
      const finalDates = newSpecialDates || prev.specialDates || [];
      const finalLetter = newLetterText !== undefined ? newLetterText : (prev.finalLetterText || '');
      const finalForce = newForceCelebration !== undefined ? newForceCelebration : !!prev.forceCelebrationMode;
      const finalPhrases = newDailyPhrases !== undefined ? newDailyPhrases : (prev.dailyPhrases || []);

      updateFirebaseSlice('settings', {
        relationshipStartDate: newStartDate,
        editPasswordHash: updatedHash,
        specialDates: finalDates,
        finalLetterText: finalLetter,
        forceCelebrationMode: finalForce,
        dailyPhrases: finalPhrases
      });
      return {
        ...prev,
        relationshipStartDate: newStartDate,
        editPasswordHash: updatedHash,
        specialDates: finalDates,
        finalLetterText: finalLetter,
        forceCelebrationMode: finalForce,
        dailyPhrases: finalPhrases
      };
    });
    setShowSettingsModal(false);
  };

  const handleResetToDefaults = () => {
    if (window.confirm('Вы уверены, что хотите сбросить все данные к исходным? Все созданные вами записи будут удалены.')) {
      localStorage.clear();
      window.location.reload();
    }
  };

  const unlockedSecretsCount = state.secrets.filter((s) => s.isUnlocked).length;

  // The Secrets section is hidden from this public list to keep it purely hidden as requested!
  const navItems = [
    { id: 'home', label: 'Главная', emoji: '🏠' },
    { id: 'constellation', label: 'Созвездие', emoji: '✨' },
    { id: 'music', label: 'Музыка', emoji: '🎵' },
    { id: 'gallery', label: 'Галерея', emoji: '🖼️' },
    { id: 'reasons', label: '100 Причин', emoji: '💖' },
    { id: 'map', label: 'Карта мест', emoji: '📍' },
    { id: 'capsule', label: 'Капсула времени', emoji: '⏳' },
    { id: 'research', label: 'Научные исследования', emoji: '🧪' },
    { id: 'quiz', label: 'Куда сегодня?', emoji: '🧭' }
  ];

  return (
    <div id="desktop-wrapper" className="min-h-screen w-full bg-[#050510] text-slate-100 flex relative overflow-hidden font-sans select-none">
      {/* Living Moving Stars Particles background */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <StarsBackground warmTheme={!!activeSpecialDate?.warmTheme} fastShootingStars={!!activeSpecialDate} />
      </div>

      {/* Dynamic Edit Mode Top Status Bar */}
      {isEditMode && (
        <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-slate-950 px-4 py-1.5 text-center text-[10px] md:text-xs font-bold tracking-wider flex items-center justify-center gap-2 z-50 shadow-md">
          <span>🛠️ Режим редактирования активен</span>
          <button
            onClick={() => setIsEditMode(false)}
            className="text-[9px] bg-slate-950 text-white px-2 py-0.5 rounded-full hover:bg-slate-900 transition-all cursor-pointer"
          >
            Выйти
          </button>
        </div>
      )}

      {/* Floating Burger Menu Button in top-left of screen */}
      {activeTab !== 'home' && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="fixed top-5 left-5 z-40 p-3 rounded-2xl bg-slate-950/60 border border-white/10 text-white/80 hover:text-white hover:bg-slate-900/80 hover:border-white/20 hover:scale-105 backdrop-blur-md transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 group"
          id="burger-menu-button"
        >
          <Menu className="w-5 h-5 transition-transform group-hover:rotate-12" />
          <span className="text-xs uppercase tracking-widest font-bold hidden md:inline opacity-70 group-hover:opacity-100">Меню</span>
        </button>
      )}

      {/* Slide-out Left Navigation Drawer (Glassmorphic) */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40"
            />

            {/* Navigation Drawer Container */}
            <motion.nav
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed left-0 top-0 h-full w-80 bg-slate-950/95 border-r border-white/10 z-50 p-6 flex flex-col backdrop-blur-xl shadow-2xl overflow-y-auto custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-8 pb-4 border-b border-white/5">
                <h2
                  onClick={handleTitleClick}
                  className="text-xs font-serif tracking-widest text-white uppercase flex items-center gap-2 cursor-pointer hover:text-amber-300 transition-colors"
                >
                  <span>🌌</span> Наша Вселенная
                </h2>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 flex-1">
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsSidebarOpen(false);
                      }}
                      className={`flex items-center justify-between py-3 px-4 rounded-2xl transition-all cursor-pointer ${
                        isActive
                          ? 'text-white font-medium bg-white/10 border border-white/15 shadow-md shadow-slate-950/20'
                          : 'text-white/50 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-base">{item.emoji}</span>
                        <span className="text-[11px] uppercase tracking-wider font-semibold font-sans">{item.label}</span>
                      </div>
                      <div className={`w-1.5 h-1.5 rounded-full transition-all ${
                        isActive
                          ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                          : 'opacity-0'
                      }`} />
                    </div>
                  );
                })}
              </div>

              <div className="mt-auto pt-4 border-t border-white/5 space-y-3">
                <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-yellow-500 flex items-center justify-center text-xs">
                      👑
                    </div>
                    <div className="text-[10px]">
                      <p className="font-bold text-white leading-tight">{isEditMode ? 'Режим настроек' : 'Режим просмотра'}</p>
                      <p className="text-white/40 uppercase tracking-tighter text-[8px]">{isEditMode ? 'Администратор' : 'Для двоих'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (isEditMode) {
                        setIsEditMode(false);
                      } else {
                        setShowPasscodeModal(true);
                      }
                    }}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-all cursor-pointer"
                  >
                    {isEditMode ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  </button>
                </div>
                
                {isEditMode && (
                  <button
                    onClick={() => {
                      setShowSettingsModal(true);
                      setIsSidebarOpen(false);
                    }}
                    className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] uppercase tracking-wider font-bold flex items-center justify-center gap-2 cursor-pointer text-white/80 hover:text-white transition-all"
                  >
                    <Settings className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '8s' }} /> Настройки
                  </button>
                )}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Viewport */}
      <div className={`flex-1 flex flex-col min-h-screen overflow-hidden relative z-10 w-full ${activeTab === 'home' ? 'pt-0' : 'pt-16 md:pt-0'}`}>
        
        {/* Top Header Navigation Panel for mobile and actions */}
        {activeTab !== 'home' && (
          <header className="px-5 py-4 flex md:hidden items-center justify-between border-b border-white/5 relative z-30 backdrop-blur-md bg-slate-950/20">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('home')}
                className="p-2 -ml-2 rounded-full text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1
                onClick={() => setActiveTab('home')}
                className="text-base font-bold font-serif tracking-widest text-white cursor-pointer hover:text-yellow-400 transition-colors uppercase"
              >
                🌌 Наша Вселенная
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {/* Interactive Moon Easter Egg */}
              <button
                onClick={handleMoonClick}
                className="p-2 rounded-full text-amber-100/80 hover:text-amber-300 hover:bg-white/5 transition-all cursor-pointer relative"
              >
                <Moon className={`w-5 h-5 ${moonClicks > 0 ? 'animate-bounce' : ''}`} />
                {moonClicks > 0 && (
                  <span className="absolute -top-1 -right-1 text-[9px] font-mono bg-yellow-500 text-slate-950 rounded-full w-4 h-4 flex items-center justify-center font-bold animate-pulse">
                    {moonClicks}
                  </span>
                )}
              </button>

              {/* Admin Key Switcher */}
              <button
                onClick={() => {
                  if (isEditMode) {
                    setIsEditMode(false);
                  } else {
                    setShowPasscodeModal(true);
                  }
                }}
                className={`p-2 rounded-full transition-all cursor-pointer ${
                  isEditMode
                    ? 'text-yellow-400 bg-yellow-500/10 border border-yellow-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {isEditMode ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
              </button>
            </div>
          </header>
        )}

        {/* Scrollable Screen Area */}
        <main className="flex-1 overflow-y-auto p-5 md:p-10 relative z-20 custom-scrollbar">
          {activeTab === 'home' && (
            <div className="flex flex-col min-h-[75vh] max-w-4xl mx-auto px-4 relative z-10 animate-fade-in space-y-8">
              {/* 1. Компактная iOS-стиль шапка: название и кнопки (Луна, Замок) на одной горизонтальной линии */}
              <div className="flex items-center justify-between w-full pb-3 border-b border-white/5">
                {/* Название приложения */}
                <h1 className="text-base font-bold font-serif tracking-widest text-white uppercase select-none cursor-pointer hover:text-yellow-400 transition-colors">
                  🌌 Наша Вселенная
                </h1>

                {/* Кнопки Луны и Замка справа с аккуратными одинаковыми отступами */}
                <div className="flex items-center gap-2">
                  {/* Interactive Moon Easter Egg */}
                  <button
                    onClick={handleMoonClick}
                    className="p-2 rounded-full text-amber-100/80 hover:text-amber-300 hover:bg-white/5 transition-all cursor-pointer relative"
                  >
                    <Moon className={`w-5 h-5 ${moonClicks > 0 ? 'animate-bounce' : ''}`} />
                    {moonClicks > 0 && (
                      <span className="absolute -top-1 -right-1 text-[9px] font-mono bg-yellow-500 text-slate-950 rounded-full w-4 h-4 flex items-center justify-center font-bold animate-pulse">
                        {moonClicks}
                      </span>
                    )}
                  </button>

                  {/* Admin Key Switcher */}
                  <button
                    onClick={() => {
                      if (isEditMode) {
                        setIsEditMode(false);
                      } else {
                        setShowPasscodeModal(true);
                      }
                    }}
                    className={`p-2 rounded-full transition-all cursor-pointer ${
                      isEditMode
                        ? 'text-yellow-400 bg-yellow-500/10 border border-yellow-500/20'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {isEditMode ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* 2. Кнопка меню (три горизонтальные линии), выровненная по левому краю */}
              <div className="flex justify-start">
                <button
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-3 rounded-2xl bg-slate-950/60 border border-white/10 text-white/80 hover:text-white hover:bg-slate-900/80 hover:border-white/20 hover:scale-105 backdrop-blur-md transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 group"
                  id="home-menu-button"
                >
                  <Menu className="w-5 h-5 transition-transform group-hover:rotate-12" />
                  <span className="text-xs uppercase tracking-widest font-bold hidden md:inline opacity-70 group-hover:opacity-100">Меню</span>
                </button>
              </div>

              {/* Блок с остальными элементами, отцентрированными по горизонтали */}
              <div className="flex flex-col items-center justify-center text-center space-y-10 w-full flex-1">
                {/* 3. Счётчик времени вместе */}
                <div className="w-full">
                  <Counter
                    startDateString={state.relationshipStartDate}
                    onTriggerSecondsSecret={handleTriggerSecondsSecret}
                  />
                </div>
                
                {/* 4. Фраза дня */}
                <div
                  onClick={() => setPhraseIdx((prev) => (prev + 1) % phrasesList.length)}
                  onMouseDown={handlePhraseMouseDown}
                  onMouseUp={handlePhraseMouseUp}
                  onTouchStart={handlePhraseTouchStart}
                  onTouchEnd={handlePhraseTouchEnd}
                  className="max-w-xl text-center cursor-pointer hover:scale-[1.02] active:scale-95 transition-all bg-white/[0.03] border border-white/5 backdrop-blur-md p-6 sm:p-8 rounded-[2rem] shadow-2xl relative group overflow-hidden"
                >
                  {/* Subtle border glowing trace */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/5 via-transparent to-rose-500/5 pointer-events-none" />
                  
                  <p className="text-white/95 font-serif italic tracking-wide leading-relaxed text-base sm:text-lg select-none">
                    « {activeSpecialDate ? activeSpecialDate.phrase : phrasesList[phraseIdx % phrasesList.length]} »
                  </p>
                  <p className="text-[10px] text-amber-400 uppercase mt-4 tracking-[0.25em] font-bold select-none opacity-60 group-hover:opacity-100 transition-opacity">
                    {activeSpecialDate ? `✨ ${activeSpecialDate.label}` : '✨ Фраза дня (нажми меня или удерживай)'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Active Category Tabs Router */}
          {activeTab === 'music' && (
            <MusicTab
              songs={state.songs}
              isEditMode={isEditMode}
              onAddSong={handleAddSong}
              onDeleteSong={handleDeleteSong}
              onToggleFavorite={handleToggleFavoriteSong}
              onPlaySong={handlePlaySong}
            />
          )}

          {activeTab === 'constellation' && (
            <ConstellationTab
              memories={state.memories}
              isEditMode={isEditMode}
              onAddMemory={handleAddMemory}
              onDeleteMemory={handleDeleteMemory}
            />
          )}

          {activeTab === 'reasons' && (
            <ReasonsTab
              reasons={state.reasons}
              isEditMode={isEditMode}
              onAddReason={handleAddReason}
              onDeleteReason={handleDeleteReason}
            />
          )}

          {activeTab === 'map' && (
            <MapTab
              mapPoints={state.mapPoints}
              songs={state.songs}
              isEditMode={isEditMode}
              onAddPoint={handleAddPoint}
              onDeletePoint={handleDeletePoint}
            />
          )}

          {activeTab === 'gallery' && (
            <GalleryTab
              photos={state.photos}
              isEditMode={isEditMode}
              onAddPhoto={handleAddPhoto}
              onDeletePhoto={handleDeletePhoto}
              categories={state.galleryCategories || [
                { id: 'summer', title: 'Лето' },
                { id: 'walks', title: 'Прогулки' },
                { id: 'evenings', title: 'Вечера' },
                { id: 'travels', title: 'Путешествия' }
              ]}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onRenameCategory={handleRenameCategory}
            />
          )}

          {activeTab === 'capsule' && (
            <CapsuleTab
              letters={state.capsuleLetters}
              isEditMode={isEditMode}
              onAddLetter={handleAddLetter}
              onDeleteLetter={handleDeleteLetter}
            />
          )}

          {activeTab === 'quiz' && (
            <WalkPlannerTab
              onAddPoint={handleAddPoint}
              mapPoints={state.mapPoints}
            />
          )}

          {activeTab === 'research' && (
            <ResearchTab
              papers={state.researchPapers}
              isEditMode={isEditMode}
              onAddPaper={handleAddPaper}
              onDeletePaper={handleDeletePaper}
            />
          )}

          {activeTab === 'secrets' && (
            <SecretsTab
              secrets={state.secrets}
              isEditMode={isEditMode}
              onUnlockSecret={unlockSecretByCode}
              onResetSecrets={handleResetSecrets}
            />
          )}
        </main>
      </div>

      {/* --- MODALS & ALERTS --- */}

      {/* 1. Passcode Verification Modal */}
      {showPasscodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <form
            onSubmit={handleVerifyPasscode}
            className="w-full max-w-sm backdrop-blur-2xl bg-slate-900/90 border border-white/10 rounded-3xl p-6 shadow-2xl animate-scale-up space-y-4"
          >
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">
                <Key className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-white font-sans">Режим редактирования</h3>
              <p className="text-xs text-slate-400 font-sans leading-relaxed">
                Введите четырехзначный пароль для входа в скрытый режим управления Вселенной. <br />
                <span className="text-amber-500/80 font-semibold">(Пароль по умолчанию: 2025)</span>
              </p>
            </div>

            <div className="space-y-1">
              <input
                type="password"
                required
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="••••"
                className="w-full text-center tracking-widest text-lg px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-white focus:outline-none focus:border-amber-400 font-mono"
              />
              {passcodeError && (
                <p className="text-center text-xs text-red-400 font-semibold pt-1">{passcodeError}</p>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowPasscodeModal(false);
                  setPasscodeInput('');
                  setPasscodeError('');
                }}
                className="flex-1 py-2.5 rounded-xl text-slate-400 hover:bg-white/5 text-sm transition-all"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/10"
              >
                Войти
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2. Easter Egg Unlock Alert Popup */}
      {secretAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-lg animate-fade-in">
          <div className="w-full max-w-sm bg-gradient-to-tr from-amber-500/20 via-slate-900 to-slate-950 border-2 border-amber-500 rounded-3xl p-6 text-center space-y-4 shadow-2xl animate-scale-up">
            <div className="text-4xl animate-bounce">✨🔓✨</div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-amber-400 font-sans">Секрет Разгадан!</h3>
              <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Новое достижение Вселенной</p>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed font-sans italic">
              « {state.secrets.find((s) => s.code === secretAlert)?.title || 'Потайной сигнал расшифрован!'} »
            </p>

            <p className="text-xs text-slate-400 font-sans">
              Поздравляю! Вы разблокировали новое скрытое письмо. Вы можете прочитать его полное расшифрованное содержание в разделе «Секреты Вселенной»!
            </p>

            <button
              onClick={() => {
                setSecretAlert(null);
                setActiveTab('secrets');
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-all cursor-pointer shadow-lg"
            >
              Перейти к секретам
            </button>
          </div>
        </div>
      )}

      {/* 3. Settings Modal (Only in Edit Mode) */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-md backdrop-blur-2xl bg-slate-900/90 border border-white/10 rounded-3xl p-6 shadow-2xl animate-scale-up space-y-4 max-h-[85vh] overflow-y-auto pr-1">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <h3 className="text-base font-bold text-white font-sans flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-amber-400" /> Настройки отношений
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="p-1 rounded-full hover:bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Change Start Date */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-bold">Дата начала отношений</label>
              <input
                type="datetime-local"
                defaultValue={state.relationshipStartDate.substring(0, 16)}
                id="settings-start-date"
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Change Code/Password */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-bold">Изменить пароль админа</label>
              <input
                type="text"
                defaultValue={state.editPasswordHash}
                id="settings-password"
                placeholder="Напр. 2025"
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Force celebration toggle */}
            <div className="flex items-center justify-between p-3 bg-slate-950/60 rounded-xl border border-white/5">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white">Праздничный режим</span>
                <span className="text-[9px] text-slate-400">Принудительно включить праздничный фон и фразу</span>
              </div>
              <input
                type="checkbox"
                defaultChecked={state.forceCelebrationMode}
                id="settings-force-celebration"
                className="w-4 h-4 accent-amber-500 cursor-pointer"
              />
            </div>

            {/* Edit Secret Letter Text */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-bold">Текст секретного письма</label>
              <textarea
                value={modalLetterText}
                onChange={(e) => setModalLetterText(e.target.value)}
                placeholder="Текст письма, который откроется при нахождении всех пасхалок..."
                rows={4}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400 resize-none font-sans"
              />
            </div>

            {/* Edit Daily Phrases */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 uppercase font-bold">Фразы дня (по одной на строку)</label>
              <textarea
                value={modalPhrasesText}
                onChange={(e) => setModalPhrasesText(e.target.value)}
                placeholder="Введи фразы дня, разделяя их переносом строки..."
                rows={4}
                className="w-full px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-400 resize-y font-sans"
              />
            </div>

            {/* List and manage special dates */}
            <div className="space-y-2 border-t border-white/5 pt-3">
              <label className="text-xs text-slate-400 uppercase font-bold block">Памятные даты ({modalSpecialDates.length})</label>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {modalSpecialDates.map((sd, index) => (
                  <div key={sd.id || index} className="p-2.5 rounded-xl bg-slate-950/80 border border-white/5 flex flex-col gap-1.5 relative">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-amber-400">{sd.label}</span>
                      <span className="text-[10px] font-mono font-bold bg-white/5 px-1.5 py-0.5 rounded text-slate-400">{sd.date}</span>
                    </div>
                    <p className="text-[10px] text-slate-300 italic line-clamp-2">«{sd.phrase}»</p>
                    <div className="flex justify-between items-center text-[9px] text-slate-500">
                      <span>{sd.warmTheme ? '🔥 Тёплый фон' : '❄️ Обычный фон'}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setModalSpecialDates(prev => prev.filter(item => item.id !== sd.id));
                        }}
                        className="text-red-400 hover:text-red-300 font-bold"
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}
                {modalSpecialDates.length === 0 && (
                  <p className="text-[10px] text-slate-500 text-center py-2">Нет добавленных дат.</p>
                )}
              </div>

              {/* Add Special Date Mini-Form */}
              <div className="p-3 bg-slate-950/40 rounded-xl border border-white/5 space-y-2">
                <p className="text-[9px] text-amber-400 uppercase font-bold tracking-wider">Добавить памятную дату</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    id="add-sd-label"
                    placeholder="Название (напр. Годовщина)"
                    className="px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white text-[10px] focus:outline-none focus:border-amber-400"
                  />
                  <input
                    type="text"
                    id="add-sd-date"
                    placeholder="Дата (ММ-ДД, напр. 10-15)"
                    className="px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white text-[10px] focus:outline-none focus:border-amber-400"
                  />
                </div>
                <textarea
                  id="add-sd-phrase"
                  placeholder="Праздничная фраза..."
                  rows={1.5}
                  className="w-full px-2 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-white text-[10px] focus:outline-none focus:border-amber-400 resize-none"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-[9px] text-slate-400 cursor-pointer">
                    <input type="checkbox" id="add-sd-warm" className="w-3 h-3 accent-amber-500" />
                    Тёплый фон
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const lblEl = document.getElementById('add-sd-label') as HTMLInputElement;
                      const dtEl = document.getElementById('add-sd-date') as HTMLInputElement;
                      const phEl = document.getElementById('add-sd-phrase') as HTMLInputElement;
                      const wrEl = document.getElementById('add-sd-warm') as HTMLInputElement;
                      
                      const label = lblEl?.value.trim();
                      const date = dtEl?.value.trim();
                      const phrase = phEl?.value.trim();
                      const warmTheme = !!wrEl?.checked;

                      if (!label || !date || !phrase) {
                        alert('Заполните все поля для памятной даты!');
                        return;
                      }
                      if (!/^\d{2}-\d{2}$/.test(date)) {
                        alert('Неверный формат даты! Используйте ММ-ДД, например 10-15');
                        return;
                      }

                      const newDateObj = {
                        id: `sp-${Date.now()}`,
                        label,
                        date,
                        phrase,
                        warmTheme
                      };

                      setModalSpecialDates(prev => [...prev, newDateObj]);
                      
                      // Clear inputs
                      if (lblEl) lblEl.value = '';
                      if (dtEl) dtEl.value = '';
                      if (phEl) phEl.value = '';
                      if (wrEl) wrEl.checked = false;
                    }}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[9px] uppercase rounded"
                  >
                    Добавить в список
                  </button>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              onClick={() => {
                const dateVal = (document.getElementById('settings-start-date') as HTMLInputElement)?.value;
                const passVal = (document.getElementById('settings-password') as HTMLInputElement)?.value;
                const forceCelebration = (document.getElementById('settings-force-celebration') as HTMLInputElement)?.checked;
                const phrasesArr = modalPhrasesText.split('\n').map(p => p.trim()).filter(Boolean);
                if (dateVal) {
                  handleSaveSettings(new Date(dateVal).toISOString(), passVal, modalLetterText, modalSpecialDates, forceCelebration, phrasesArr);
                }
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 transition-all cursor-pointer"
            >
              Сохранить изменения
            </button>

            {/* Danger Zone: Reset whole system */}
            <div className="border-t border-white/5 pt-4 space-y-2">
              <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">Опасная зона</p>
              <button
                onClick={handleResetToDefaults}
                className="w-full py-2 rounded-xl bg-red-950/40 border border-red-500/35 text-red-400 text-xs font-semibold hover:bg-red-500 hover:text-white transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Сбросить все данные
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ADDED EASTER EGGS MODALS & ALERTS --- */}

      {/* Floating celestial trigger for Final Secret Letter */}
      {allSecretsFound && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed bottom-6 right-6 z-40"
        >
          <button
            onClick={() => setShowFinalLetterModal(true)}
            className="px-5 py-3 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 text-white font-bold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(239,68,68,0.5)] hover:shadow-[0_0_30px_rgba(239,68,68,0.8)] hover:scale-105 active:scale-95 transition-all duration-300 animate-pulse border border-white/20 flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>Письмо из Вселенной ✨</span>
          </button>
        </motion.div>
      )}

      {/* Final Secret Letter Modal */}
      {showFinalLetterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-2xl animate-fade-in">
          <div className="w-full max-w-lg bg-gradient-to-b from-slate-900 to-slate-950 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 relative overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Stars inside letter */}
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent pointer-events-none" />
            
            <div className="flex justify-between items-center border-b border-white/5 pb-4 relative z-10">
              <h3 className="text-lg font-serif font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                Кажется, ты нашёл всё.
              </h3>
              <button
                onClick={() => setShowFinalLetterModal(false)}
                className="p-1.5 rounded-full hover:bg-white/5 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 font-sans text-slate-200 text-sm md:text-base leading-relaxed whitespace-pre-wrap italic relative z-10 select-text">
              {state.finalLetterText || (
                "Моя любовь,\n\nТы нашла все тайны нашей маленькой Вселенной. Каждая деталь здесь — от биения секунд до созвездий воспоминаний — создана с мыслями о тебе. Спасибо тебе за твое внимание к деталям, за твою нежность и за то, что ты делаешь этот мир бесконечно прекрасным просто тем, что ты есть в нем.\n\nЯ люблю тебя без всяких причин, просто за то, что ты — это ты. 💕"
              )}
            </div>

            <div className="pt-4 border-t border-white/5 text-center relative z-10">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Твоя личная Вселенная бесконечна</p>
            </div>
          </div>
        </div>
      )}

      {/* Playlist Easter Egg Alert */}
      {songSecretUnlockedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm backdrop-blur-2xl bg-slate-900/90 border border-white/10 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="inline-flex p-3 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <p className="text-sm text-slate-200 font-sans font-medium leading-relaxed italic">
              « Похоже, эта песня значит для вас чуть больше, чем все остальные. »
            </p>
            <button
              onClick={() => setSongSecretUnlockedAlert(false)}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
            >
              Закрыть в тишине
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
