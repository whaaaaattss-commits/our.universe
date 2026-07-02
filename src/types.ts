/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Song {
  id: string;
  title: string;
  artist: string;
  url: string; // Spotify or YouTube Music
  addedAt: string;
  isFavorite?: boolean;
}

export interface MemoryStar {
  id: string;
  x: number; // Percent 0-100 on the constellation map
  y: number; // Percent 0-100 on the constellation map
  date: string; // YYYY-MM-DD
  title: string;
  story: string;
  image?: string; // Base64 data URL or placeholder identifier
  isFirst?: boolean; // Star of November 30, 2025
}

export interface LoveReason {
  id: string;
  index: number; // Reason #
  text: string;
}

export interface MapPoint {
  id: string;
  x: number; // Horizontal coordinate percentage on the Lithuania vector map (0-100)
  y: number; // Vertical coordinate percentage on the Lithuania vector map (0-100)
  lat?: number; // Real latitude
  lng?: number; // Real longitude
  cityName?: string; // Optional city name
  title: string;
  story: string;
  date: string;
  image?: string;
  songId?: string; // Optional linked song
  mapType?: 'lithuania' | 'vilnius';
}

export interface TimeCapsuleLetter {
  id: string;
  title: string;
  content: string;
  unlockDate: string; // YYYY-MM-DD
  category: 'birthday' | 'anniversary' | 'valentines' | 'future' | 'other';
  author: 'Я' | 'Ты' | string;
}

export interface QuizQuestion {
  id: string;
  category: 'music' | 'movies' | 'food' | 'habits' | 'relations' | 'favorites';
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface ResearchPaper {
  id: string;
  indexStr: string; // e.g., "018"
  title: string;
  description: string;
  stats: {
    label: string;
    value: string; // e.g., "100%", "Бесконечно"
  }[];
}

export interface SecretBonus {
  id: string;
  code: string;
  title: string;
  description: string;
  content: string;
  isUnlocked: boolean;
}

export interface GalleryPhoto {
  id: string;
  category: string;
  title: string;
  date: string;
  description: string;
  image: string;
}

export interface AppState {
  songs: Song[];
  memories: MemoryStar[];
  reasons: LoveReason[];
  mapPoints: MapPoint[];
  capsuleLetters: TimeCapsuleLetter[];
  quizQuestions: QuizQuestion[];
  researchPapers: ResearchPaper[];
  secrets: SecretBonus[];
  photos: GalleryPhoto[];
  galleryCategories?: { id: string; title: string }[];
  relationshipStartDate: string; // ISO string
  editPasswordHash: string; // default "2025" or similar plain string
  specialDates?: SpecialDate[];
  finalLetterText?: string;
  forceCelebrationMode?: boolean;
  dailyPhrases?: string[];
}

export interface SpecialDate {
  id: string;
  date: string; // MM-DD
  label: string;
  phrase: string;
  warmTheme: boolean;
}

