import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, googleProvider, isFirebaseEnabled } from '../lib/firebase'
import type { Responder } from '../lib/types'

interface AuthCtx {
  user: Responder | null
  loading: boolean
  error: string | null
  signInWithGoogle: () => Promise<void>
  signInDemo: (name: string, region: string) => void
  signOut: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)
const DEMO_KEY = 'lantern-desk-demo-user'

// Plain-English messages for the errors people are most likely to hit.
const FRIENDLY: Record<string, string> = {
  'auth/popup-closed-by-user': 'The sign-in window was closed before you finished. Please try again.',
  'auth/cancelled-popup-request': 'The sign-in window was closed before you finished. Please try again.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.',
  'auth/network-request-failed': 'No internet connection. Check your connection and try again.',
  'auth/unauthorized-domain': 'This web address is not allowed to sign in yet. Ask the team to add it in Firebase under Authentication > Settings > Authorized domains.',
  'auth/operation-not-allowed': 'Google sign-in is turned off for this project. Ask the team to turn it on.',
  'auth/internal-error': 'Google sign-in could not finish. This is a setup problem, not something you did. Try again in a few minutes, or tell the team.',
  'auth/too-many-requests': 'Too many tries. Please wait a few minutes and try again.',
  'auth/user-disabled': 'This account has been turned off. Ask the team for help.',
  'permission-denied': 'You are signed in, but the database did not let us check your access. Ask the team to check the Firestore rules.',
  'unavailable': 'Cannot reach the database right now. Check your internet and try again.',
}

function friendlyError(e: unknown): string {
  const err = e as { code?: string; message?: string; customData?: unknown }
  // full details stay in the browser console for the team
  console.error('[Lantern Desk] sign-in problem:', err?.code, err?.message, err?.customData ?? '')
  const code = err?.code ?? ''
  const text = FRIENDLY[code] ?? 'Something went wrong while signing in. Please try again.'
  return code ? `${text} (Code: ${code})` : text
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Responder | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isFirebaseEnabled || !auth) {
      const saved = sessionStorage.getItem(DEMO_KEY)
      if (saved) setUser(JSON.parse(saved))
      setLoading(false)
      return
    }
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) { setUser(null); setLoading(false); return }
      try {
        // Allowlist: a doc must exist at responders/{uid} (added by admin in the console).
        const snap = await getDoc(doc(db!, 'responders', fbUser.uid))
        if (!snap.exists()) {
          setError('This Google account does not have access yet. Ask your team lead to add you.')
          await fbSignOut(auth!)
          setUser(null)
        } else {
          const d = snap.data()
          setError(null)
          setUser({
            uid: fbUser.uid,
            name: d.name ?? fbUser.displayName ?? 'Responder',
            email: fbUser.email ?? '',
            region: d.region ?? 'All regions',
            photoURL: fbUser.photoURL ?? undefined,
          })
        }
      } catch (e) {
        setError(friendlyError(e))
        await fbSignOut(auth!).catch(() => {})
        setUser(null)
      } finally {
        setLoading(false)
      }
    })
  }, [])

  const signInWithGoogle = async () => {
    if (!auth) return
    setError(null)
    setLoading(true)
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (e) {
      setError(friendlyError(e))
      setLoading(false)
    }
  }

  const signInDemo = (name: string, region: string) => {
    const u: Responder = { uid: 'demo', name: name || 'Demo Responder', email: 'demo@lantern.desk', region }
    sessionStorage.setItem(DEMO_KEY, JSON.stringify(u))
    setError(null)
    setUser(u)
  }

  const signOut = async () => {
    sessionStorage.removeItem(DEMO_KEY)
    if (auth) await fbSignOut(auth)
    setUser(null)
  }

  return (
    <Ctx.Provider value={{ user, loading, error, signInWithGoogle, signInDemo, signOut }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}