import { useEffect, useState } from 'react'
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../auth.jsx'
import SiteFooter from '../components/SiteFooter.jsx'
import TopBar from '../components/TopBar.jsx'
import { MAIN_MENU as MENU } from '../menus.js'
import UserMenu from '../components/UserMenu.jsx'
import { Icon } from '../components/SearchSelect.jsx'
import { ScrollChrome } from '../components/motion.jsx'
import { useReveal } from '../useReveal.js'

export default function PublicLayout() {
  const { user, isAdmin, logout } = useAuth()
  const [cfg, setCfg] = useState({})
  const nav = useNavigate()

  const [scrolled, setScrolled] = useState(false)
  const { pathname, hash } = useLocation()
  const main = useReveal()  // mọi phần tử data-reveal trong các trang công khai hiện dần khi cuộn tới

  // Sang trang mới thì lên đầu trang (trừ link có #neo, trang đích tự cuộn tới neo)
  useEffect(() => { if (!hash) window.scrollTo(0, 0) }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api.get('/api/v1/site-settings').then((r) => setCfg(r.data)).catch(() => {})
  }, [])

  // Header nền mờ (glass) khi cuộn trang
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <TopBar cfg={cfg} />
      <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <Link to="/" className="brand" aria-label="Vĩnh Long Travel – Trang chủ"><img src="/logo.svg" alt="Vĩnh Long Travel" height="44" /></Link>
          <nav className="nav">
            {MENU.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
            ))}
          </nav>
          <div className="row head-actions">
            {user ? (
              <>
                {isAdmin && <Link className="head-admin" to="/admin">Quản trị</Link>}
                <UserMenu user={user} onLogout={() => { logout(); nav('/') }} />
              </>
            ) : (
              // Quay lại đúng trang đang xem sau khi đăng nhập (trừ khi đang ở trang đăng nhập/đăng ký)
              <Link className="head-login" to={pathname === '/dang-nhap' || pathname === '/dang-ky' ? '/dang-nhap' : `/dang-nhap?next=${encodeURIComponent(pathname)}`}>
                <span className="head-login-ic"><Icon name="user" size={16} /></span>
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main ref={main}>
        {/* key theo đường dẫn: mỗi lần chuyển trang nội dung mờ dần hiện lên */}
        <div key={pathname} className="page-enter"><Outlet context={cfg} /></div>
      </main>
      <ScrollChrome />

      <SiteFooter cfg={cfg} />
    </>
  )
}
