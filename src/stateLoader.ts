/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppState } from './types';
import { INITIAL_STATE } from './initialData';

const STORAGE_KEY = 'nasha_vselennaya_state_v1';

export function loadAppState(): AppState {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      saveAppState(INITIAL_STATE);
      return INITIAL_STATE;
    }
    const state = JSON.parse(serialized) as AppState;
    
    // Ensure default arrays and structures exist if migrations occurred
    if (!state.songs) state.songs = [...INITIAL_STATE.songs];
    if (!state.memories) state.memories = [...INITIAL_STATE.memories];
    if (!state.reasons) state.reasons = [...INITIAL_STATE.reasons];
    if (!state.mapPoints) state.mapPoints = [...INITIAL_STATE.mapPoints];
    if (!state.capsuleLetters) state.capsuleLetters = [...INITIAL_STATE.capsuleLetters];
    if (!state.quizQuestions) state.quizQuestions = [...INITIAL_STATE.quizQuestions];
    if (!state.researchPapers) state.researchPapers = [...INITIAL_STATE.researchPapers];
    if (!state.secrets) state.secrets = [...INITIAL_STATE.secrets];
    if (!state.galleryCategories) {
      state.galleryCategories = [
        { id: 'summer', title: 'Лето' },
        { id: 'walks', title: 'Прогулки' },
        { id: 'evenings', title: 'Вечера' },
        { id: 'travels', title: 'Путешествия' }
      ];
    }
    if (!state.relationshipStartDate) state.relationshipStartDate = INITIAL_STATE.relationshipStartDate;
    if (!state.editPasswordHash) state.editPasswordHash = INITIAL_STATE.editPasswordHash;
    if (!state.specialDates) state.specialDates = [...(INITIAL_STATE.specialDates || [])];
    if (state.finalLetterText === undefined) state.finalLetterText = INITIAL_STATE.finalLetterText || '';
    if (state.forceCelebrationMode === undefined) state.forceCelebrationMode = INITIAL_STATE.forceCelebrationMode || false;

    return state;
  } catch (err) {
    console.error('Error loading app state from localStorage:', err);
    return INITIAL_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (err) {
    console.error('Error saving app state to localStorage:', err);
  }
}
