// Verbindungsdaten des Firebase-Projekts (Projekteinstellungen > Meine Apps > firebaseConfig).
// Diese Werte sind keine Geheimnisse: Zugriff bekommt nur, wer in firestore.rules erlaubt ist.
export const firebaseConfig = {
  apiKey: 'AIzaSyDeGIjaBgs4HNkv7gmBAzFbLM9_Q5N0xKc',
  authDomain: 'ausgaben-ac53c.firebaseapp.com',
  projectId: 'ausgaben-ac53c',
  storageBucket: 'ausgaben-ac53c.firebasestorage.app',
  messagingSenderId: '748194270075',
  appId: '1:748194270075:web:ad7cc31ea30fcd60614bde',
};

// Konto des Haupthandys. Muss in Firebase genau so angelegt sein und in firestore.rules stehen.
export const HAUPTKONTO = 'ausgaben@example.com';
