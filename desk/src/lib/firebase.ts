import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isFirebaseEnabled = Boolean(config.apiKey && config.projectId)

let app: FirebaseApp | null = null
export let auth: Auth | null = null
export let db: Firestore | null = null
export const googleProvider = new GoogleAuthProvider()

if (isFirebaseEnabled) {
  app = initializeApp(config)

  // App Check: the project only accepts requests from approved apps.
  // On a developer PC we use a debug token (printed in the browser console once,
  // then added in Firebase > App Check > Manage debug tokens).
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined
  const debug = import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG === 'true'
  if (debug) (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true
  if (siteKey || debug) {
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(siteKey || 'debug-only'), isTokenAutoRefreshEnabled: true })
  }

  auth = getAuth(app)
  db = getFirestore(app)
}