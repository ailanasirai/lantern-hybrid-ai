import { useMemo, useState } from 'react'
import type React from 'react'
import { Send } from 'lucide-react'
import { sendAlert, useAlerts, useRegionOptions, useTick } from '../lib/data'
import { useAuth } from '../context/AuthContext'
import { toast } from '../lib/toast'
import { ALERT_LEVELS, type AlertLevel } from '../lib/types'
import { clock, timeAgo, tint } from '../lib/format'
import { LevelBadge, levelColor } from '../components/Badges'
import { PRESETS } from '../components/QuickAlertCard'
import { LanternLogo } from '../components/LanternLogo'

const TITLE_MAX = 80
const MSG_MAX = 220
const LEVEL_INFO: Record<AlertLevel, { desc: string }> = {
  URGENT: { desc: 'Life is in danger now' },
  WARNING: { desc: 'Danger may come soon' },
  INFO: { desc: 'News and safe updates' },
}

export default function AlertsPage() {
  useTick()
  const { user } = useAuth()
  const { alerts, loading, error } = useAlerts()
  const regions = useRegionOptions()
  const [level, setLevel] = useState<AlertLevel>('WARNING')
  const [region, setRegion] = useState(user?.region ?? '')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [histFilter, setHistFilter] = useState<AlertLevel | 'ALL'>('ALL')

  const valid = title.trim().length >= 4 && message.trim().length >= 10 && region.trim().length >= 2
  const c = levelColor[level]

  const latestByRegion = useMemo(() => {
    const m = new Map<string, (typeof alerts)[number]>()
    alerts.forEach((a) => { if (a.region && !m.has(a.region)) m.set(a.region, a) })
    return [...m.values()]
  }, [alerts])
  const history = alerts.filter((a) => histFilter === 'ALL' || a.level === histFilter)

  const submit = async () => {
    setBusy(true)
    try {
      await sendAlert({ level, region: region.trim(), title: title.trim(), message: message.trim() })
      toast(`${level} alert sent to ${region.trim()}`)
      setTitle(''); setMessage(''); setConfirming(false)
    } catch (e) {
      toast(`Could not send: ${(e as Error).message}`, { tone: 'warn' })
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        {/* ---------- composer ---------- */}
        <section className="glass relative overflow-hidden p-6 transition-colors md:p-8" style={{ borderColor: tint(c, 40) }}>
          <h2 className="text-2xl font-extrabold">Send an alert</h2>
          <p className="mt-1 text-sm text-muted">People in this area will see it on their phones.</p>

          {/* step 1: level */}
          <Step n={1} label="How serious is it?" />
          <div className="grid grid-cols-3 gap-3">
            {ALERT_LEVELS.map((l) => {
              const { desc } = LEVEL_INFO[l]
              const on = level === l
              const lc = levelColor[l]
              return (
                <button key={l} onClick={() => setLevel(l)} data-sel={on ? 'true' : undefined}
                  className="hover-card relative overflow-hidden rounded-xl p-4 text-left"
                  style={{ '--bc': tint(lc, 33), '--bc-hover': lc } as React.CSSProperties}>
                  <p className="font-mono text-sm font-bold tracking-wider" style={{ color: lc }}>{l}</p>
                  <p className={`mt-0.5 text-xs ${on ? 'text-fg' : 'text-muted'}`}>{desc}</p>
                </button>
              )
            })}
          </div>

          {/* step 2: where */}
          <Step n={2} label="Which area?" />
          <input className="input" list="al-regions" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="City • Area, for example Karachi • Malir" />
          <datalist id="al-regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {regions.slice(0, 8).map((r) => (
              <button key={r} onClick={() => setRegion(r)} data-on={region === r} className="chip">{r}</button>
            ))}
          </div>

          {/* step 3: message */}
          <Step n={3} label="What should people do?" />
          <div className="mb-3 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.label} onClick={() => { setLevel(p.level); setTitle(p.title); setMessage(p.message) }}
                data-on={title === p.title} className="chip inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: levelColor[p.level] }} />{p.label}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            <div className="relative">
              <input className="input !pr-16 font-semibold" maxLength={TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short title, for example Flood water is rising in Malir" />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-faint">{title.length}/{TITLE_MAX}</span>
            </div>
            <div className="relative">
              <textarea className="input min-h-24 resize-y !pb-6" maxLength={MSG_MAX} value={message} onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell people what to do. Keep it short. Do not give medicine advice." />
              <span className="absolute bottom-2.5 right-3 font-mono text-[10px] text-faint">{message.length}/{MSG_MAX}</span>
            </div>
          </div>

          <div className="mt-6">
            {!confirming ? (
              <button className="btn btn-primary w-full !py-3.5 text-base" disabled={!valid} onClick={() => setConfirming(true)}>
                <Send size={17} /> Check and send
              </button>
            ) : (
              <div className="fade-in flex flex-wrap items-center gap-3 rounded-2xl border p-4" style={{ borderColor: tint(c, 40), background: tint(c, 7) }}>
                <p className="flex-1 text-sm">Send this <b style={{ color: c }}>{level}</b> alert to <b>{region}</b>?</p>
                <button className="btn" onClick={() => setConfirming(false)}>Edit</button>
                <button className="btn btn-primary" disabled={busy} onClick={submit}>{busy ? 'Sending...' : 'Yes, send it'}</button>
              </div>
            )}
          </div>
        </section>

        {/* ---------- phone preview ---------- */}
        <section className="flex flex-col items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">How it looks on a phone</p>
          <div className="phone">
            <div className="phone-screen">
              <div className="absolute left-1/2 top-2 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
              <div className="flex items-center justify-between px-6 pt-3 text-[11px] font-semibold text-white/80">
                <span>{clock(new Date())}</span>
                <span>No signal</span>
              </div>
              <p className="mt-10 text-center font-display text-6xl font-light text-white/90">{clock(new Date())}</p>
              <p className="text-center text-xs text-white/60">Lantern works without internet</p>
              <div className="mx-3 mt-8 rounded-[18px] border bg-white/[0.07] p-3" style={{ borderColor: tint(c, 40) }}>
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-white/60">
                  <span className="grid h-5 w-5 place-items-center rounded-md bg-bg"><LanternLogo size={14} /></span> Lantern · now
                </div>
                <div className="mt-2 flex items-center gap-2"><LevelBadge level={level} /><span className="truncate text-[11px] text-white/70">{region || 'Region'}</span></div>
                <p className="mt-1.5 text-sm font-bold text-white">{title || 'Alert title'}</p>
                <p className="text-xs text-white/75">{message || 'Your message will show here.'}</p>
              </div>
              <p className="absolute inset-x-0 bottom-5 text-center text-[10px] text-amber">If you can, call your local emergency number first</p>
            </div>
          </div>
        </section>
      </div>

      {/* ---------- status + history ---------- */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="glass p-5">
          <h3 className="font-display text-lg font-bold">Alert level in each area</h3>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {latestByRegion.map((a) => (
              <button key={a.region} onClick={() => setRegion(a.region)} title="Send to this area"
                className="hover-card rounded-xl p-3 text-left"
                style={{ '--bc': tint(levelColor[a.level], 33), '--bc-hover': levelColor[a.level] } as React.CSSProperties}>
                <p className="truncate text-sm font-semibold">{a.region}</p>
                <p className="mt-1 flex items-center justify-between font-mono text-[10px] font-bold" style={{ color: levelColor[a.level] }}>
                  {a.level}<span className="font-sans font-normal text-faint">{timeAgo(a.createdAt)}</span>
                </p>
              </button>
            ))}
            {!latestByRegion.length && <p className="col-span-2 text-sm text-muted">No alerts yet.</p>}
          </div>
        </section>

        <section className="glass p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Past alerts</h3>
            <div className="seg">
              {(['ALL', ...ALERT_LEVELS] as const).map((l) => (
                <button key={l} data-on={histFilter === l} onClick={() => setHistFilter(l)}>{l === 'ALL' ? 'All' : l}</button>
              ))}
            </div>
          </div>
          {error && <p className="mt-3 text-sm text-rose">Firestore: {error}</p>}
          {loading ? <div className="mt-4 h-24 animate-pulse rounded-2xl bg-ink/5" /> : (
            <ol className="relative mt-5 space-y-4 border-l border-ink/10 pl-5">
              {history.map((a) => (
                <li key={a.id} className="hover-row relative -mx-2 rounded-lg px-2 py-1">
                  <span className="absolute -left-[18px] top-2.5 h-2.5 w-2.5 rounded-full" style={{ background: levelColor[a.level] }} />
                  <div className="flex flex-wrap items-center gap-2">
                    <LevelBadge level={a.level} />
                    <span className="text-xs text-muted">{a.region}</span>
                    <span className="ml-auto font-mono text-[11px] text-faint">{clock(a.createdAt)} · {timeAgo(a.createdAt)}</span>
                  </div>
                  <p className="mt-1 font-semibold">{a.title}</p>
                  <p className="text-sm text-muted">{a.message}</p>
                </li>
              ))}
              {!history.length && <p className="text-sm text-muted">No alerts here.</p>}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}

function Step({ n, label }: { n: number; label: string }) {
  return (
    <p className="mb-3 mt-7 flex items-center gap-2 text-sm font-semibold">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-amber/15 font-mono text-xs text-amber">{n}</span>{label}
    </p>
  )
}