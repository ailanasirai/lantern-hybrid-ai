import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ArrowRight, LayoutList, RadioTower, Smartphone } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { isFirebaseEnabled } from '../lib/firebase'
import { LanternLogo } from '../components/LanternLogo'
import { ThemeToggle } from '../components/ThemeToggle'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
    </svg>
  )
}

const STEPS = [
  { icon: Smartphone, t: 'Someone asks for help', d: 'The phone saves the report, no internet needed', c: 'var(--color-rose)' },
  { icon: RadioTower, t: 'It reaches us', d: 'Sent as soon as the phone gets signal', c: 'var(--color-amber)' },
  { icon: LayoutList, t: 'You act on it', d: 'Most urgent first. Assign it, then mark it done', c: 'var(--color-mint)' },
]

const QUICK_REGIONS = ['Karachi • Malir', 'Swat Valley', 'Dir • Hill Road']

export default function SignIn() {
  const { user, loading, error, signInWithGoogle, signInDemo } = useAuth()
  const loc = useLocation()
  const [name, setName] = useState('')
  const [region, setRegion] = useState(QUICK_REGIONS[0])
  const from = (loc.state as { from?: string } | null)?.from ?? '/desk/reports'
  if (user) return <Navigate to={from} replace />

  return (
    <div className="topo relative grid min-h-screen overflow-hidden lg:grid-cols-[1.1fr_1fr]">
      <ThemeToggle className="absolute right-4 top-4 z-20" />

      {/* story */}
      <section className="relative z-10 hidden flex-col justify-center gap-12 p-14 lg:flex">
        <div className="flex items-center gap-3">
          <LanternLogo size={42} />
          <span className="font-display text-2xl font-extrabold">Lantern <span className="text-amber">Desk</span></span>
        </div>

        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber">Works even with no signal</p>
          <h1 className="mt-5 text-6xl font-extrabold leading-[1.02]">
            See who needs help <span className="text-amber">first.</span>
          </h1>
          <p className="mt-5 text-lg text-muted">Reports come in from phones, even ones with no signal. The most urgent ones are always at the top.</p>
        </div>

        {/* how it works: 3 simple steps */}
        <ol className="relative grid max-w-xl grid-cols-3 gap-4">
          <span className="absolute left-[12%] right-[12%] top-6 border-t border-dashed border-ink/20" aria-hidden />
          {STEPS.map(({ icon: Icon, t, d, c }, i) => (
            <li key={t} className="relative flex flex-col items-center text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full border-2 bg-bg" style={{ borderColor: c, color: c }}>
                <Icon size={20} strokeWidth={2.2} />
              </span>
              <p className="mt-3 font-mono text-[10px] font-bold tracking-widest text-faint">STEP {i + 1}</p>
              <p className="mt-1 text-sm font-semibold">{t}</p>
              <p className="mt-0.5 text-xs text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* card */}
      <section className="relative z-10 flex items-center justify-center p-6">
        <div className="glass fade-in w-full max-w-md p-8">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LanternLogo size={36} />
            <span className="font-display text-xl font-extrabold">Lantern <span className="text-amber">Desk</span></span>
          </div>
          <h2 className="text-3xl font-extrabold">Welcome back</h2>

          {error && (
            <div role="alert" className="mt-5 rounded-2xl border border-rose/40 bg-rose/10 p-3 text-sm leading-relaxed text-rose">
              <p className="font-semibold">Could not sign you in</p>
              <p className="mt-1 text-rose/90">{error}</p>
            </div>
          )}

          <button onClick={signInWithGoogle} disabled={!isFirebaseEnabled || loading}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-ink/15 bg-white px-5 py-3.5 font-semibold text-gray-900 transition hover:-translate-y-px hover:bg-gray-100 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:translate-y-0">
            {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" /> : <GoogleIcon />}
            {loading ? 'Signing you in...' : 'Continue with Google'}
          </button>

          {!isFirebaseEnabled && (
            <form className="mt-7 space-y-3" onSubmit={(e) => { e.preventDefault(); signInDemo(name.trim(), region.trim()) }}>
              <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-widest text-faint">
                <span className="h-px flex-1 bg-ink/10" /> or <span className="h-px flex-1 bg-ink/10" />
              </div>
              <input className="input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
              <input className="input" placeholder="Your area" value={region} onChange={(e) => setRegion(e.target.value)} />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REGIONS.map((r) => (
                  <button type="button" key={r} onClick={() => setRegion(r)} data-on={region === r} className="chip">{r}</button>
                ))}
              </div>
              <button type="submit" className="btn btn-primary w-full !py-3.5 text-base">Enter the desk <ArrowRight size={17} /></button>
            </form>
          )}

        </div>
      </section>
    </div>
  )
}