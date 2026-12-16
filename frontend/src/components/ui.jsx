import { useEffect, useState } from 'react'
import { imgUrl, money, uploadImage, errMsg } from '../api'
import { Link } from 'react-router-dom'
import { tourImage, tenKhuVuc, thoiLuong } from '../tourUtils.js'
import { Icon } from './SearchSelect.jsx'

export function Badge({ map, value }) {
  const [label, cls] = map[value] || [value, 'muted']
  return <span className={`badge ${cls}`}>{label}</span>
}

export function Alert({ type = 'error', children }) {
  if (!children) return null
  return <div className={`alert ${type}`}>{children}</div>
}

export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  return (
    <div className="pagination">
      <button className="btn secondary sm" disabled={page === 0} onClick={() => onChange(page - 1)}>‹ Trước</button>
      <span className="muted small" style={{ alignSelf: 'center' }}>Trang {page + 1}/{totalPages}</span>
      <button className="btn secondary sm" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>Sau ›</button>
    </div>
  )
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="btn link" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const ngayNgan = (v) => new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })

/** Tour yêu thích lưu trên trình duyệt (localStorage), đồng bộ giữa các thẻ qua sự kiện "fav-change" */
const FAV_KEY = 'fav_tours'
const readFav = () => { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || [] } catch { return [] } }
export function useFavorite(id) {
  const [on, setOn] = useState(() => readFav().includes(id))
  useEffect(() => {
    const sync = () => setOn(readFav().includes(id))
    window.addEventListener('fav-change', sync)
    return () => window.removeEventListener('fav-change', sync)
  }, [id])
  const toggle = () => {
    const list = readFav()
    localStorage.setItem(FAV_KEY, JSON.stringify(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
    window.dispatchEvent(new Event('fav-change'))
  }
  return [on, toggle]
}

/**
 * Thẻ tour: ảnh 4:3 (nút "Đặt tour" trượt lên khi rê chuột, nút yêu thích, nhãn thời lượng),
 * khu vực, tên, các dòng thông tin có icon, giá.
 * onCompare (tùy chọn): hiện nút "So sánh"; compared = đang được chọn để so sánh.
 */
export function TourCard({ t, onCompare, compared = false }) {
  const [fav, toggleFav] = useFavorite(t.id)
  return (
    <article className="tour-card">
      <div className="thumb">
        <Link to={`/tour/${t.id}`} className="thumb-link" aria-label={t.name} tabIndex={-1}>
          <img src={tourImage(t)} alt="" loading="lazy" />
        </Link>
        <span className="tc-tags">
          {t.featured && <span className="tc-tag hot">Nổi bật</span>}
        </span>
        <button type="button" className={`tc-fav ${fav ? 'on' : ''}`} onClick={toggleFav} aria-pressed={fav}
          aria-label={fav ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích'} title={fav ? 'Bỏ yêu thích' : 'Yêu thích'}>
          <Icon name="heart" size={18} />
        </button>
        <span className="tc-dur"><Icon name="clock" size={14} /> {thoiLuong(t)}</span>
        <Link to={`/tour/${t.id}#lich-khoi-hanh`} className="tc-book">Đặt tour <Icon name="arrow" size={16} /></Link>
      </div>
      <div className="body">
        <div className="tc-region">{(t.regions || []).map((r) => tenKhuVuc(r.name)).join(' · ') || 'Miền Tây'}</div>
        <h3><Link to={`/tour/${t.id}`}>{t.name}</Link></h3>
        <ul className="tc-facts">
          {(t.categories || []).length > 0 && <li><Icon name="compass" size={15} /> {t.categories.map((c) => c.name).join(', ')}</li>}
          <li><Icon name="calendar" size={15} /> {t.nextDepartureAt ? <>Khởi hành gần nhất <b>{ngayNgan(t.nextDepartureAt)}</b></> : 'Liên hệ để biết lịch khởi hành'}</li>
          <li><Icon name="ticket" size={15} /> Mã tour {t.code}</li>
        </ul>
        <div className="grow" />
        <div className="tc-foot">
          <div>
            <div className="muted small">Giá từ</div>
            <div className="price">{t.fromPrice ? money(t.fromPrice) : 'Liên hệ'}</div>
          </div>
          <Link className="tc-more" to={`/tour/${t.id}`}>Chi tiết <Icon name="arrow" size={16} /></Link>
        </div>
        {onCompare && (
          <button type="button" className={`tc-compare ${compared ? 'on' : ''}`} onClick={() => onCompare(t)} aria-pressed={compared}>
            {compared ? '✓ Đang so sánh' : '+ So sánh'}
          </button>
        )}
      </div>
    </article>
  )
}

/** Ô chọn ảnh: upload lên server, trả về đường dẫn */
export function ImagePicker({ value, onChange, label = 'Ảnh' }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBusy(true); setErr('')
    try { onChange(await uploadImage(f)) } catch (x) { setErr(errMsg(x)) } finally { setBusy(false); e.target.value = '' }
  }
  return (
    <div className="field">
      <label>{label}</label>
      <div className="row">
        <input value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Đường dẫn ảnh hoặc tải lên" className="grow" style={{ width: 'auto' }} />
        <label className="btn secondary sm" style={{ margin: 0 }}>
          {busy ? 'Đang tải…' : 'Tải ảnh'}
          <input type="file" accept="image/*" hidden onChange={pick} />
        </label>
      </div>
      {value && <img src={imgUrl(value)} alt="" style={{ maxHeight: 120, marginTop: 8, borderRadius: 8 }} />}
      {err && <div className="alert error small" style={{ marginTop: 6 }}>{err}</div>}
    </div>
  )
}

export function Loading() {
  return <p className="muted">Đang tải…</p>
}
