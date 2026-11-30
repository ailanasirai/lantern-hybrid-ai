import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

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
// Always show the Google account picker, so people can choose which account to use
googleProvider.setCustomParameters({ prompt: 'select_account' })

if (isFirebaseEnabled) {
  app = initializeApp(config)

  // App Check: the project only accepts requests from approved apps.
  //  - Hosted site: Fraud Defense (reCAPTCHA Enterprise) site key in VITE_RECAPTCHA_SITE_KEY
  //  - Local dev:   debug token (VITE_APPCHECK_DEBUG=true, token added in Firebase > App Check)
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined
  const debug = import.meta.env.DEV && import.meta.env.VITE_APPCHECK_DEBUG === 'true'
  if (debug) (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true
  if (siteKey || debug) {
    initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey || 'debug-only'), isTokenAutoRefreshEnabled: true })
  }

  auth = getAuth(app)
  db = getFirestore(app)
}