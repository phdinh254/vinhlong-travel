import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon } from './SearchSelect.jsx'

/** Viết hoa chữ cái đầu mỗi từ: "nguyễn văn khách" → "Nguyễn Văn Khách" */
export const displayName = (name = '') =>
  name.trim().split(/\s+/).map((w) => w.charAt(0).toLocaleUpperCase('vi') + w.slice(1)).join(' ')

/** Chữ cái của tên gọi (từ cuối, theo cách gọi tên tiếng Việt) để hiện trong avatar khi chưa có ảnh */
const initial = (name = '') => (name.trim().split(/\s+/).pop() || '?').charAt(0).toLocaleUpperCase('vi')

/**
 * Menu tài khoản ở Header: bấm avatar/tên để mở.
 * Đóng khi bấm ra ngoài, nhấn Esc, chọn một mục hoặc chuyển trang. Bàn phím: ↓/↑ di chuyển, Home/End.
 */
export default function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const btn = useRef(null)
  const menu = useRef(null)
  const id = useId()
  const { pathname, search } = useLocation()
  const name = displayName(user.fullName)

  // Chuyển trang (kể cả bằng nút Back) thì đóng menu
  useEffect(() => { setOpen(false) }, [pathname, search])

  useEffect(() => {
    if (!open) return
    const off = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('pointerdown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc) }
  }, [open])

  const items = () => [...(menu.current?.querySelectorAll('[role="menuitem"]') ?? [])]
  const focusItem = (i) => { const all = items(); all[(i + all.length) % all.length]?.focus() }

  const onButtonKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      requestAnimationFrame(() => focusItem(e.key === 'ArrowDown' ? 0 : -1))
    }
  }
  const onMenuKey = (e) => {
    const all = items()
    const i = all.indexOf(document.activeElement)
    if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(i + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(i - 1) }
    else if (e.key === 'Home') { e.preventDefault(); focusItem(0) }
    else if (e.key === 'End') { e.preventDefault(); focusItem(-1) }
    else if (e.key === 'Tab') setOpen(false)
  }
  const close = () => setOpen(false)

  return (
    <div className="user-menu" ref={root}>
      <button type="button" ref={btn} className={`head-user ${open ? 'open' : ''}`} onClick={() => setOpen((o) => !o)}
        onKeyDown={onButtonKey} aria-haspopup="menu" aria-expanded={open} aria-controls={id} title={`Tài khoản: ${name}`}>
        <span className="head-avatar" aria-hidden="true">
          {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : initial(user.fullName)}
        </span>
        <span className="head-name">{name}</span>
        <Icon name="chevron" size={16} className="head-chev" />
      </button>

      <div id={id} ref={menu} className={`user-dd ${open ? 'open' : ''}`} role="menu" aria-label="Tài khoản" onKeyDown={onMenuKey}
        inert={!open}>
        <div className="user-dd-head">
          <b>{name}</b>
          {user.email && <span>{user.email}</span>}
        </div>
        <Link role="menuitem" to="/tai-khoan?tab=ho-so" onClick={close}><Icon name="user" size={18} />Thông tin tài khoản</Link>
        <Link role="menuitem" to="/tai-khoan" onClick={close}><Icon name="ticket" size={18} />Tour đã đặt</Link>
        <hr />
        <button type="button" role="menuitem" className="danger" onClick={() => { close(); onLogout() }}>
          <Icon name="logout" size={18} />Đăng xuất
        </button>
      </div>
    </div>
  )
}
