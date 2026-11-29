import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Keyboard, LayoutList, LogOut, Map as MapIcon, Megaphone, Search, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAlerts, useReports } from '../lib/data'
import { isFirebaseEnabled } from '../lib/firebase'
import { timeAgo } from '../lib/format'
import { dismiss, toast, useToasts } from '../lib/toast'
import { useHotkeys } from '../hooks/useHotkeys'
import { LanternLogo } from './LanternLogo'
import { LevelBadge } from './Badges'
import { QuickAlertCard } from './QuickAlertCard'
import { ThemeToggle } from './ThemeToggle'

const NAV = [
  { to: '/desk/reports', label: 'Reports', icon: LayoutList, key: '1' },
  { to: '/desk/map', label: 'Map', icon: MapIcon, key: '2' },
  { to: '/desk/alerts', label: 'Alerts', icon: Megaphone, key: '3' },
]

const SHORTCUTS: [string, string][] = [
  ['1 / 2 / 3', 'Go to Reports, Map or Alerts'], ['/', 'Search'], ['J / K  or  ↓ / ↑', 'Next or previous report'],
  ['A', 'Assign the report'], ['R', 'Mark the report as done'], ['U', 'Open the report again'], ['C', 'Copy report text'],
  ['M', 'See the report on the map'], ['B', 'Switch list and board'], ['Q', 'Send a quick alert'], ['Esc', 'Close'], ['?', 'Show this list'],
]

export function DeskLayout() {
  const { user, signOut } = useAuth()
  const { alerts } = useAlerts()
  const { reports, loading } = useReports()
  const loc = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [quickOpen, setQuickOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const waiting = reports.filter((r) => r.status === 'new').length
  const critical = reports.filter((r) => r.status === 'new' && r.urgency >= 4).length
  const latest = alerts[0]
  const q = params.get('q') ?? ''

  // Toast when a new report arrives (signal came back on a phone)
  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (loading) return
    if (!seen.current) { seen.current = new Set(reports.map((r) => r.id)); return }
    reports.forEach((r) => {
      if (seen.current!.has(r.id)) return
      seen.current!.add(r.id)
      toast(`New report (urgency ${r.urgency}): ${r.placeText}`, {
        tone: r.urgency >= 4 ? 'warn' : 'info',
        action: { label: 'View', run: () => navigate(`/desk/reports?focus=${r.id}`) },
      })
    })
  }, [reports, loading, navigate])

  const setQuery = (v: string) => {
    const onAlerts = loc.pathname.startsWith('/desk/alerts')
    if (onAlerts) { navigate(`/desk/reports${v ? `?q=${encodeURIComponent(v)}` : ''}`); return }
    const next = new URLSearchParams(params)
    if (v) next.set('q', v); else next.delete('q')
    next.delete('focus')
    setParams(next, { replace: true })
  }

  useHotkeys({
    '1': () => navigate('/desk/reports'), '2': () => navigate('/desk/map'), '3': () => navigate('/desk/alerts'),
    '/': () => searchRef.current?.focus(), '?': () => setHelpOpen((v) => !v), q: () => setQuickOpen((v) => !v),
    Escape: () => { setQuickOpen(false); setHelpOpen(false) },
  }, [navigate])

  const title = NAV.find((n) => loc.pathname.startsWith(n.to))?.label ?? 'Desk'

  return (
    <div className="flex min-h-screen">
      {/* ---------- left rail ---------- */}
      <aside className="fixed inset-y-0 left-0 z-[1100] hidden w-[84px] flex-col items-center border-r border-ink/[0.06] bg-bg py-5 md:flex">
        <LanternLogo size={38} />
        <nav className="mt-10 flex flex-col gap-2">
          {NAV.map(({ to, label, icon: Icon, key }) => (
            <NavLink key={to} to={to} title={`${label} (${key})`}
              className={({ isActive }) => `group relative flex w-16 flex-col items-center gap-1 rounded-xl py-2.5 text-[10px] font-semibold transition-colors duration-150
                ${isActive ? 'bg-amber/15 text-amber' : 'text-muted hover:bg-ink/[0.07] hover:text-fg'}`}>
              {({ isActive }) => (<>
                {isActive && <span className="absolute -left-[10px] top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-amber" />}
                <Icon size={20} />{label}
                {to === '/desk/reports' && critical > 0 && (
                  <span className="absolute right-2.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-[4px] bg-rose px-1 text-[9px] font-bold text-white">{critical}</span>
                )}
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-3">
          <ThemeToggle />
          <button onClick={() => setHelpOpen(true)} title="Keyboard keys (?)" className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-ink/[0.07] hover:text-fg"><Keyboard size={18} /></button>
          <div className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-amber font-display font-extrabold text-bg" title={`${user?.name} · ${user?.region}`}>
            {user?.photoURL ? <img src={user.photoURL} alt="" /> : (user?.name?.[0] ?? 'R').toUpperCase()}
          </div>
          <button onClick={signOut} title="Sign out" className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-rose/10 hover:text-rose"><LogOut size={17} /></button>
        </div>
      </aside>

      {/* ---------- main column ---------- */}
      <div className="flex min-w-0 flex-1 flex-col md:pl-[84px]">
        <header className="sticky top-0 z-[1000] border-b border-ink/[0.06] bg-bg">
          <div className="flex items-center gap-3 px-4 py-3 md:px-6">
            <div className="mr-2 hidden lg:block">
              <h1 className="text-xl font-extrabold">{title}</h1>
              <p className="text-[11px] text-muted">Lantern Desk · {user?.region}</p>
            </div>

            <label className="relative flex-1 md:max-w-md">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
              <input ref={searchRef} className="input !rounded-2xl !py-2.5 !pl-10 !pr-16" placeholder="Search by place, need or report number"
                value={q} onChange={(e) => setQuery(e.target.value)} />
              {q ? (
                <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-fg"><X size={15} /></button>
              ) : <span className="kbd absolute right-3 top-1/2 -translate-y-1/2">/</span>}
            </label>

            {/* live counters */}
            <div className="hidden items-center divide-x divide-ink/10 text-sm xl:flex">
              <p className="pr-4"><span className="font-display text-lg font-extrabold text-rose">{critical}</span> <span className="text-muted">very urgent</span></p>
              <p className="pl-4"><span className="font-display text-lg font-extrabold text-amber">{waiting}</span> <span className="text-muted">not taken</span></p>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle className="md:hidden" />
              {isFirebaseEnabled
                ? <span className="tag hidden text-sky sm:inline-flex">Live</span>
                : <span className="tag hidden text-amber sm:inline-flex">Demo data</span>}
              <div className="relative">
                <button className="btn btn-primary" onClick={() => setQuickOpen((v) => !v)}>
                  <Megaphone size={16} /> <span className="hidden sm:inline">Send alert</span> <span className="kbd !border-current !bg-transparent !text-current opacity-60">Q</span>
                </button>
                {quickOpen && (
                  <>
                    <div className="fixed inset-0 z-[1190]" onClick={() => setQuickOpen(false)} />
                    <div className="glass fade-in absolute right-0 top-14 z-[1200] w-[340px] p-5">
                      <QuickAlertCard onDone={() => setQuickOpen(false)} />
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* latest alert ticker */}
          {latest && (
            <button onClick={() => navigate('/desk/alerts')}
              className="flex w-full items-center gap-3 border-t border-ink/[0.05] px-4 py-2 text-left text-sm transition-colors hover:bg-ink/[0.05] md:px-6">
              <LevelBadge level={latest.level} />
              <span className="truncate font-semibold">{latest.title}</span>
              <span className="hidden truncate text-muted sm:inline">- {latest.message}</span>
              <span className="ml-auto shrink-0 text-xs text-faint">{latest.region} · {timeAgo(latest.createdAt)}</span>
            </button>
          )}
        </header>

        <main className="flex-1 px-4 pb-28 pt-6 md:px-6 md:pb-10">
          <Outlet />
          <p className="mt-10 flex items-center justify-center gap-2 text-xs text-faint">
            If you can, call your local emergency number first
          </p>
        </main>
      </div>

      {/* ---------- mobile bottom nav ---------- */}
      <nav className="fixed inset-x-3 bottom-3 z-[1100] flex justify-around rounded-2xl border border-ink/10 bg-panel p-1.5 md:hidden">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold ${isActive ? 'bg-amber/15 text-amber' : 'text-muted'}`}>
            <Icon size={19} /> {label}
          </NavLink>
        ))}
      </nav>

      {/* ---------- shortcuts help ---------- */}
      {helpOpen && (
        <div className="fixed inset-0 z-[1300] grid place-items-center bg-black/70 p-4" onClick={() => setHelpOpen(false)}>
          <div className="glass fade-in w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-extrabold">Keyboard keys</h3>
            <ul className="mt-4 divide-y divide-ink/5">
              {SHORTCUTS.map(([k, d]) => (
                <li key={k} className="hover-row -mx-2 flex items-center justify-between rounded-lg px-2 py-2 text-sm">
                  <span className="text-muted">{d}</span><span className="font-mono text-xs text-amber">{k}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <Toaster />
    </div>
  )
}

function Toaster() {
  const toasts = useToasts()
  const tone = { ok: 'border-mint/30', warn: 'border-rose/40', info: 'border-sky/30' }
  const dot = { ok: 'bg-mint', warn: 'bg-rose', info: 'bg-sky' }
  return (
    <div className="pointer-events-none fixed bottom-24 right-4 z-[1400] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 md:bottom-6">
      {toasts.map((t) => (
        <div key={t.id} className={`slide-in pointer-events-auto flex items-center gap-3 rounded-xl border bg-panel px-4 py-3 text-sm ${tone[t.tone ?? 'ok']}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${dot[t.tone ?? 'ok']}`} />
          <span className="flex-1">{t.text}</span>
          {t.action && (
            <button className="link font-semibold text-amber" onClick={() => { t.action!.run(); dismiss(t.id) }}>{t.action.label}</button>
          )}
          <button className="text-faint hover:text-fg" onClick={() => dismiss(t.id)}><X size={14} /></button>
        </div>
      ))}
    </div>
  )
}