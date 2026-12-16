import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../auth.jsx'
import { Icon } from '../components/SearchSelect.jsx'
import './admin.css'

/**
 * Menu quản trị: [nhóm, [[đường dẫn, nhãn, icon, khóa số việc cần xử lý (tùy chọn)]]].
 * Số việc lấy từ /api/v1/admin/dashboard, hiện thành chấm số bên phải mục.
 */
const MENU = [
  [null, [['/admin', 'Tổng quan', 'grid']]],
  ['Kinh doanh', [
    ['/admin/tours', 'Tour & đợt khởi hành', 'map'],
    ['/admin/don-dat', 'Đơn đặt tour', 'receipt', 'refund'],
    ['/admin/yeu-cau-huy', 'Yêu cầu hủy', 'xcircle', 'cancel'],
    ['/admin/danh-muc', 'Danh mục', 'tag'],
  ]],
  ['Nội dung', [
    ['/admin/gioi-thieu', 'Giới thiệu & thông tin', 'file'],
    ['/admin/tin-tuc', 'Tin tức', 'news'],
    ['/admin/lien-he', 'Liên hệ', 'mail', 'contact'],
  ]],
  ['Hệ thống', [['/admin/nguoi-dung', 'Người dùng', 'users']]],
]
const ALL = MENU.flatMap(([, items]) => items)

/** Tiêu đề trang hiện tại (mục menu khớp dài nhất với đường dẫn) */
const currentItem = (path) => [...ALL].sort((a, b) => b[0].length - a[0].length).find(([to]) => path === to || path.startsWith(`${to}/`))

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)   // ngăn kéo menu trên màn hình nhỏ
  const [counts, setCounts] = useState({})

  // Số việc cần xử lý: tải lại mỗi lần chuyển trang (để cập nhật sau khi xử lý xong)
  useEffect(() => {
    setOpen(false)
    api.get('/api/v1/admin/dashboard').then(({ data: d }) => setCounts({
      refund: d.bookingsNeedingRefund, cancel: d.pendingCancellationRequests, contact: d.newContactMessages,
    })).catch(() => {})
  }, [pathname])

  const cur = currentItem(pathname)
  const initial = (user?.fullName || user?.email || '?').trim().split(/\s+/).pop()[0]?.toUpperCase()

  return (
    <div className={`admin ${open ? 'nav-open' : ''}`}>
      <aside className="adm-side" aria-label="Menu quản trị">
        <Link to="/admin" className="adm-brand"><img src="/logo-dark.svg" alt="Vĩnh Long Travel" height="38" /><span>Quản trị</span></Link>
        <nav className="adm-nav">
          {MENU.map(([group, items]) => (
            <div key={group || 'top'} className="adm-group">
              {group && <div className="adm-group-title">{group}</div>}
              {items.map(([to, label, icon, countKey]) => (
                <NavLink key={to} to={to} end={to === '/admin'}>
                  <Icon name={icon} size={18} />
                  <span>{label}</span>
                  {countKey && counts[countKey] > 0 && <b className="adm-count" aria-label={`${counts[countKey]} việc cần xử lý`}>{counts[countKey]}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-user">
          <span className="adm-avatar" aria-hidden="true">{initial}</span>
          <div className="adm-user-txt"><b>{user?.fullName || 'Quản trị viên'}</b><small>{user?.email}</small></div>
          <button type="button" className="adm-logout" onClick={() => { logout(); nav('/') }} aria-label="Đăng xuất" title="Đăng xuất"><Icon name="logout" size={18} /></button>
        </div>
      </aside>
      <button type="button" className="adm-backdrop" aria-label="Đóng menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />

      <div className="adm-body">
        <header className="adm-top">
          <button type="button" className="adm-burger" aria-label="Mở menu" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" size={22} /></button>
          <div className="adm-crumb">
            <span>Quản trị</span>
            {cur && cur[0] !== '/admin' && <><i aria-hidden="true">›</i><Link to={cur[0]}>{cur[1]}</Link></>}
          </div>
          <a className="adm-site" href="/" target="_blank" rel="noreferrer"><Icon name="external" size={16} /> Xem website</a>
        </header>
        <main className="adm-main"><Outlet /></main>
      </div>
    </div>
  )
}
