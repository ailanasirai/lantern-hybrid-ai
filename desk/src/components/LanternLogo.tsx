export function LanternLogo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <path d="M12 4h8M14 4V2.5h4V4" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="9" y="6" width="14" height="20" rx="5" fill="#fef3c7" />
      <rect x="11" y="8.5" width="10" height="15" rx="3.5" fill="#1f2937" />
      <path d="M16 11c2.2 2.6 2.8 4.4 2.8 6a2.8 2.8 0 1 1-5.6 0c0-1.6.6-3.4 2.8-6Z" fill="#f59e0b" />
      <path d="M16 15.5c.9 1.1 1.2 1.9 1.2 2.6a1.2 1.2 0 1 1-2.4 0c0-.7.3-1.5 1.2-2.6Z" fill="#fde68a" />
      <rect x="11" y="26" width="10" height="2.5" rx="1.25" fill="#fde68a" />
    </svg>
  )
}