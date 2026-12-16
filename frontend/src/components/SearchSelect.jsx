import { useEffect, useId, useRef, useState } from 'react'

/** Bộ icon nét mảnh (24×24, stroke = currentColor) dùng cho thanh tìm kiếm */
const PATHS = {
  pin: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  map: <><path d="m9 4-6 2.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4Z" /><path d="M9 4v13.5M15 6.5V20" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12 5 5 9-10" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5" /></>,
  ticket: <><path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V8Z" /><path d="M14 6v12" strokeDasharray="2 2.5" /></>,
  logout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  heart: <path d="M12 20s-7.5-4.6-9-9.3C2 7.4 4.3 5 7 5c2 0 3.6 1.2 5 3 1.4-1.8 3-3 5-3 2.7 0 5 2.4 4 5.7C19.5 15.4 12 20 12 20Z" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.6 3.6-5.5 6.5-5.5s5.5 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2" /></>,
  share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>,
  phone: <path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z" />,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6L12 3Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 10h18M16 15h2" /><path d="M6 6V5a2 2 0 0 1 2-2h9" /></>,
  headset: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /><path d="M19 20a3 3 0 0 1-3 2h-3" /></>,
  boat: <><path d="M3 15h18l-2.5 4.5h-13L3 15Z" /><path d="M12 15V4l6 8H12" /><path d="M2 21.5c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1" /></>,
  star: <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" />,
  link: <><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></>,
  leaf: <><path d="M5 19c0-8 5-14 15-15-.5 10-6.5 15-14 15H5Z" /><path d="M5 19c3-4 6-6.5 10-9" /></>,
  kiln: <><path d="M5 20V11a7 7 0 0 1 14 0v9" /><path d="M3 20h18M9 20v-5a3 3 0 0 1 6 0v5" /></>,
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
  xcircle: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  tag: <><path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9-9-9Z" /><circle cx="8" cy="8" r="1.5" /></>,
  file: <><path d="M6 3h8l4 4v14H6V3Z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  news: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h4M7 16h4M14 12h3v4h-3z" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  coins: <><ellipse cx="9" cy="7" rx="6" ry="3" /><path d="M3 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7" /><path d="M9 15v2c0 1.7 2.7 3 6 3s6-1.3 6-3v-5c0-1.6-2.4-2.9-5.5-3" /></>,
  refund: <><path d="M4 9h11a5 5 0 0 1 0 10H9" /><path d="m8 5-4 4 4 4" /></>,
  trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  facebook: <path d="M14 8.5V6.8c0-.8.5-1.3 1.3-1.3H17V2.5h-2.6C11.9 2.5 11 4 11 6.4v2.1H8.5v3H11v10h3v-10h2.6l.4-3h-3Z" />,
}
export function Icon({ name, size = 18, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{PATHS[name]}</svg>
  )
}

/**
 * Ô chọn tùy biến (thay <select>) có animation mở/đóng.
 * Bàn phím: ↑/↓ mở & di chuyển, Home/End, Enter/Space chọn, Esc/Tab đóng, gõ chữ để nhảy tới mục.
 * options: [{ value, label }] — value '' là lựa chọn mặc định (placeholder).
 */
export default function SearchSelect({ label, icon, value, onChange, options }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef(null)
  const list = useRef(null)
  const typed = useRef({ s: '', t: 0 })
  const id = useId()
  const selIdx = Math.max(0, options.findIndex((o) => String(o.value) === String(value)))
  const current = options[selIdx]

  // Đóng khi bấm ra ngoài
  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', off)
    return () => document.removeEventListener('pointerdown', off)
  }, [open])

  // Giữ mục đang trỏ trong vùng nhìn thấy của danh sách
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const show = () => { setActive(selIdx); setOpen(true) }
  const pick = (i) => { onChange(String(options[i].value)); setOpen(false) }

  const onKey = (e) => {
    const last = options.length - 1
    const keys = {
      ArrowDown: () => (open ? setActive((a) => Math.min(last, a + 1)) : show()),
      ArrowUp: () => (open ? setActive((a) => Math.max(0, a - 1)) : show()),
      Home: () => open && setActive(0),
      End: () => open && setActive(last),
      Enter: () => (open ? pick(active) : show()),
      ' ': () => (open ? pick(active) : show()),
      Escape: () => setOpen(false),
    }
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); return }
    if (e.key === 'Tab') { setOpen(false); return }
    if (e.key.length === 1 && /\S/.test(e.key)) {
      // Gõ chữ để nhảy tới mục bắt đầu bằng chuỗi đó
      const now = Date.now(); const t = typed.current
      t.s = (now - t.t > 700 ? '' : t.s) + e.key.toLowerCase(); t.t = now
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(t.s))
      if (i >= 0) { if (!open) setOpen(true); setActive(i) }
    }
  }

  return (
    <div className={`ss${open ? ' open' : ''}${String(value) ? ' has-value' : ''}`} ref={root}>
      <span className="ss-label" id={`${id}-l`}><Icon name={icon} size={15} />{label}</span>
      <button type="button" className="ss-btn" aria-haspopup="listbox" aria-expanded={open} aria-controls={`${id}-list`}
        aria-labelledby={`${id}-l ${id}-v`} aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}>
        <span className="ss-value" id={`${id}-v`}>{current?.label}</span>
        <Icon name="chevron" size={18} className="ss-chev" />
      </button>
      <ul className="ss-list" role="listbox" id={`${id}-list`} aria-labelledby={`${id}-l`} ref={list} tabIndex={-1}>
        {options.map((o, i) => (
          <li key={String(o.value)} id={`${id}-${i}`} role="option" aria-selected={i === selIdx}
            className={`${i === active ? 'active' : ''}${i === selIdx ? ' sel' : ''}`}
            onPointerMove={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(i)}>
            <span>{o.label}</span>{i === selIdx && <Icon name="check" size={16} />}
          </li>
        ))}
      </ul>
    </div>
  )
}
