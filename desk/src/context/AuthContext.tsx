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
        setError((e as Error).message)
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
      const msg = (e as { code?: string }).code === 'auth/popup-closed-by-user'
        ? 'You closed the sign-in window. Please try again.' : (e as Error).message
      setError(msg)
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