/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import { getFirestore, doc, onSnapshot, setDoc, getDoc, collection, writeBatch } from "firebase/firestore";
import { AppState } from "../types";
import { INITIAL_STATE } from "../initialData";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const STATE_COLLECTION = "appState";

export async function seedFirebaseIfEmpty() {
  try {
    const docRef = doc(db, STATE_COLLECTION, "settings");
    let docSnap;
    try {
      docSnap = await getDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${STATE_COLLECTION}/settings`);
      return;
    }

    if (!docSnap.exists()) {
      console.log("Seeding Firebase with initial data...");
      const batch = writeBatch(db);
      
      const slices = {
        songs: { list: INITIAL_STATE.songs },
        memories: { list: INITIAL_STATE.memories },
        reasons: { list: INITIAL_STATE.reasons },
        mapPoints: { list: INITIAL_STATE.mapPoints },
        capsuleLetters: { list: INITIAL_STATE.capsuleLetters },
        quizQuestions: { list: INITIAL_STATE.quizQuestions },
        researchPapers: { list: INITIAL_STATE.researchPapers },
        secrets: { list: INITIAL_STATE.secrets },
        photos: { list: INITIAL_STATE.photos },
        galleryCategories: { list: [
          { id: 'summer', title: 'Лето' },
          { id: 'walks', title: 'Прогулки' },
          { id: 'evenings', title: 'Вечера' },
          { id: 'travels', title: 'Путешествия' }
        ] },
        settings: {
          relationshipStartDate: INITIAL_STATE.relationshipStartDate,
          editPasswordHash: INITIAL_STATE.editPasswordHash,
          specialDates: INITIAL_STATE.specialDates || [],
          finalLetterText: INITIAL_STATE.finalLetterText || '',
          forceCelebrationMode: INITIAL_STATE.forceCelebrationMode || false,
          dailyPhrases: INITIAL_STATE.dailyPhrases || []
        }
      };

      for (const [sliceName, sliceData] of Object.entries(slices)) {
        batch.set(doc(db, STATE_COLLECTION, sliceName), sliceData);
      }
      
      try {
        await batch.commit();
        console.log("Firebase seeding complete.");
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, STATE_COLLECTION);
      }
    }
  } catch (error) {
    console.error("Error seeding Firebase:", error);
  }
}

export function subscribeToFirebaseState(onUpdate: (state: Partial<AppState>) => void) {
  const slices = [
    'songs',
    'memories',
    'reasons',
    'mapPoints',
    'capsuleLetters',
    'quizQuestions',
    'researchPapers',
    'secrets',
    'photos',
    'galleryCategories',
    'settings'
  ];

  const unsubscribes: (() => void)[] = [];

  slices.forEach((slice) => {
    const docRef = doc(db, STATE_COLLECTION, slice);
    const unsub = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        const updatedState: Partial<AppState> = {};
        if (slice === "songs") updatedState.songs = data.list || [];
        if (slice === "memories") updatedState.memories = data.list || [];
        if (slice === "reasons") updatedState.reasons = data.list || [];
        if (slice === "mapPoints") updatedState.mapPoints = data.list || [];
        if (slice === "capsuleLetters") updatedState.capsuleLetters = data.list || [];
        if (slice === "quizQuestions") updatedState.quizQuestions = data.list || [];
        if (slice === "researchPapers") updatedState.researchPapers = data.list || [];
        if (slice === "secrets") updatedState.secrets = data.list || [];
        if (slice === "photos") updatedState.photos = data.list || [];
        if (slice === "galleryCategories") updatedState.galleryCategories = data.list || [];
        if (slice === "settings") {
          updatedState.relationshipStartDate = data.relationshipStartDate;
          updatedState.editPasswordHash = data.editPasswordHash;
          updatedState.specialDates = data.specialDates || [];
          updatedState.finalLetterText = data.finalLetterText || '';
          updatedState.forceCelebrationMode = data.forceCelebrationMode || false;
          updatedState.dailyPhrases = data.dailyPhrases || [];
        }
        onUpdate(updatedState);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `${STATE_COLLECTION}/${slice}`);
      }
    );
    unsubscribes.push(unsub);
  });

  return () => {
    unsubscribes.forEach((unsub) => unsub());
  };
}

export async function updateFirebaseSlice(sliceName: string, data: any) {
  try {
    await setDoc(doc(db, STATE_COLLECTION, sliceName), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${STATE_COLLECTION}/${sliceName}`);
  }
}
