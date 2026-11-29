import { useState } from 'react'
import { Send } from 'lucide-react'
import { sendAlert, useRegionOptions } from '../lib/data'
import { useAuth } from '../context/AuthContext'
import { toast } from '../lib/toast'
import type { AlertLevel } from '../lib/types'
import { levelColor } from './Badges'
import { tint } from '../lib/format'

export const PRESETS: { label: string; level: AlertLevel; title: string; message: string }[] = [
  { label: 'Sudden flood', level: 'URGENT', title: 'Sudden flood', message: 'Leave low streets now. Go to the nearest safe place.' },
  { label: 'Water rising', level: 'URGENT', title: 'Flood water is rising', message: 'Go to higher ground. Do not drive through water.' },
  { label: 'River high', level: 'WARNING', title: 'River water is high', message: 'Stay away from the river side and bridges.' },
  { label: 'More shaking', level: 'WARNING', title: 'More shaking may come', message: 'Small shakes may come again. Stay away from walls with cracks.' },
  { label: 'Landslide', level: 'WARNING', title: 'Landslide danger on hill road', message: 'Do not use the hill road until the team checks it.' },
  { label: 'Help camp', level: 'INFO', title: 'Help camp is open', message: 'You can get clean water, food and a safe place to stay.' },
  { label: 'Road open', level: 'INFO', title: 'Main road is open again', message: 'Cars can use the main road again in both directions.' },
  { label: 'Safe now', level: 'INFO', title: 'Danger is over', message: 'The water has gone down. You can go back home carefully.' },
]

/** Compact one-tap broadcaster used in the top-bar popover. */
export function QuickAlertCard({ onDone }: { onDone?: () => void }) {
  const { user } = useAuth()
  const regions = useRegionOptions()
  const [region, setRegion] = useState(user?.region ?? '')
  const [preset, setPreset] = useState(0)
  const [busy, setBusy] = useState(false)
  const p = PRESETS[preset]

  const send = async () => {
    if (region.trim().length < 2) return
    setBusy(true)
    try {
      await sendAlert({ level: p.level, title: p.title, message: p.message, region: region.trim() })
      toast(`${p.level} alert sent to ${region.trim()}`)
      onDone?.()
    } catch (e) {
      toast(`Could not send: ${(e as Error).message}`, { tone: 'warn' })
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-4">
      <p className="font-display text-base font-bold">Quick alert</p>
      <div className="grid grid-cols-2 gap-1.5">
        {PRESETS.map((x, i) => (
          <button key={x.label} onClick={() => setPreset(i)}
            className="hover-row flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold"
            style={i === preset
              ? { borderColor: tint(levelColor[x.level], 53), background: tint(levelColor[x.level], 12), color: levelColor[x.level] }
              : { borderColor: tint('var(--color-ink)', 10) }}>
            <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: levelColor[x.level] }} />{x.label}
          </button>
        ))}
      </div>
      <div className="rounded-2xl bg-ink/[0.04] p-3 text-sm">
        <p className="font-semibold">{p.title}</p>
        <p className="mt-0.5 text-xs text-muted">{p.message}</p>
      </div>
      <input className="input" list="qa-regions" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Area, for example Karachi • Malir" />
      <datalist id="qa-regions">{regions.map((r) => <option key={r} value={r} />)}</datalist>
      <button className="btn btn-primary w-full !py-3" disabled={busy || region.trim().length < 2} onClick={send}>
        <Send size={15} /> {busy ? 'Sending...' : `Send ${p.level} alert`}
      </button>
      <p className="text-center text-[11px] text-faint">Want to write your own? Go to Alerts (3)</p>
    </div>
  )
}