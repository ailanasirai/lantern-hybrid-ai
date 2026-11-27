import { updateReportStatus } from './data'
import { reportCode, statusLabel } from './format'
import { toast } from './toast'
import type { Report, ReportStatus } from './types'

/** Change status and offer one-click Undo. */
export async function setStatus(r: Report, status: ReportStatus) {
  if (r.status === status) return
  const prev = r.status
  try {
    await updateReportStatus(r.id, status)
    toast(`${reportCode(r.id)} marked ${statusLabel[status].toLowerCase()}`, {
      action: { label: 'Undo', run: () => { void updateReportStatus(r.id, prev) } },
    })
  } catch (e) {
    toast(`Could not save the change: ${(e as Error).message}`, { tone: 'warn' })
  }
}

/** Plain-text summary a responder can paste into WhatsApp / SMS. */
export function reportSummary(r: Report) {
  const loc = r.lat != null && r.lng != null ? `\nMap: https://maps.google.com/?q=${r.lat},${r.lng}` : ''
  return `[${reportCode(r.id)}] ${r.type.toUpperCase()} · Urgency ${r.urgency}/5\n${r.placeText}\nPeople: ${r.people}${
    r.needs.length ? `\nNeeds: ${r.needs.join(', ')}` : ''}\nStatus: ${statusLabel[r.status]}${loc}`
}

export async function copySummary(r: Report) {
  try {
    await navigator.clipboard.writeText(reportSummary(r))
    toast('Copied. You can now paste it in WhatsApp or SMS.', { tone: 'info' })
  } catch {
    toast('Could not copy. Your browser blocked it.', { tone: 'warn' })
  }
}