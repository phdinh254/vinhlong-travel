import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errMsg, money, nhanDot } from '../../api'
import { Alert, Loading } from '../../components/ui.jsx'
import { Icon } from '../../components/SearchSelect.jsx'
import './schedule.css'

const PAGE = 12
const THU = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']
const pad = (n) => String(n).padStart(2, '0')
const monthKey = (v) => { const d = new Date(v); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
const gio = (v) => { const d = new Date(v); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const ngay = (v) => { const d = new Date(v); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` }

/** Số ngày/đêm của đợt theo ngày đi – ngày về: "1 ngày", "2N1Đ"… */
const soNgayDot = (d) => {
  if (!d.returnAt) return '—'
  const a = new Date(d.departureAt); a.setHours(0, 0, 0, 0)
  const b = new Date(d.returnAt); b.setHours(0, 0, 0, 0)
  const n = Math.round((b - a) / 86400000) + 1
  return n <= 1 ? '1 ngày' : `${n}N${n - 1}Đ`
}
/** Giá người lớn (API sắp loại khách giảm dần theo tuổi, phần tử đầu là người lớn) */
const giaNguoiLon = (d) => d.prices?.[0]?.price

function DatTour({ d, small }) {
  const [label] = nhanDot(d)
  return d.bookable
    ? <Link className={`btn sun shine ${small ? 'sm' : ''}`} to={`/dat-tour/${d.id}`}>Đặt tour</Link>
    : <button className={`btn ${small ? 'sm' : ''}`} disabled>{label}</button>
}

function Seats({ d }) {
  const low = d.seatsLeft > 0 && d.seatsLeft <= 5
  return <span className={`sc-seats ${d.seatsLeft === 0 ? 'out' : low ? 'low' : ''}`}>{d.seatsLeft === 0 ? 'Hết chỗ' : `${d.seatsLeft} chỗ`}</span>
}

/** Một dòng đợt khởi hành gọn (dùng ở trang chủ) */
export function DepartureMini({ d }) {
  const dt = new Date(d.departureAt)
  return (
    <article className="sc-mini" data-reveal>
      <div className="sc-cal" aria-hidden="true"><small>{THU[dt.getDay()]}</small><b>{pad(dt.getDate())}</b><small>Tháng {dt.getMonth() + 1}</small></div>
      <div className="sc-mini-main">
        <Link to={`/tour/${d.tourId}`} className="sc-mini-name">{d.tourName}</Link>
        <div className="sc-mini-meta">
          <span><Icon name="clock" size={14} /> {gio(d.departureAt)} · {soNgayDot(d)}</span>
          <span><Icon name="users" size={14} /> <Seats d={d} /></span>
          <span className="sr-only">Ngày đi {ngay(d.departureAt)}</span>
        </div>
      </div>
      <div className="sc-mini-price"><small>Người lớn</small><b>{giaNguoiLon(d) ? money(giaNguoiLon(d)) : 'Liên hệ'}</b></div>
      <DatTour d={d} small />
    </article>
  )
}

/** Lịch khởi hành: mọi đợt còn nhận khách của các tour đang bán, lọc theo tháng và tên tour */
export default function Schedule() {
  const [sp, setSp] = useSearchParams()
  const [list, setList] = useState(null)
  const [err, setErr] = useState('')
  const [shown, setShown] = useState(PAGE)
  const q = sp.get('q') || ''
  const thang = sp.get('thang') || ''
  const conCho = sp.get('conCho') === '1'
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); setShown(PAGE) }

  useEffect(() => {
    api.get('/api/v1/departures').then((r) => setList(r.data)).catch((e) => { setErr(errMsg(e)); setList([]) })
  }, [])

  const months = useMemo(() => [...new Set((list || []).map((d) => monthKey(d.departureAt)))], [list])
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return (list || []).filter((d) => (!thang || monthKey(d.departureAt) === thang)
      && (!kw || d.tourName.toLowerCase().includes(kw) || d.code.toLowerCase().includes(kw))
      && (!conCho || d.bookable))
  }, [list, q, thang, conCho])
  const tourCount = new Set(rows.map((d) => d.tourId)).size

  return (
    <div className="sc">
      <section className="sc-hero">
        <div className="container">
          <span className="eyebrow light lp-in" style={{ '--d': '40ms' }}>Chọn ngày, giữ chỗ</span>
          <h1 className="lp-in" style={{ '--d': '120ms' }}>Lịch khởi hành</h1>
          <p className="lp-in" style={{ '--d': '200ms' }}>Tất cả các đợt khởi hành đang nhận khách. Số chỗ còn lại được cập nhật theo thời gian thực.</p>
        </div>
      </section>

      <div className="container sc-body">
        <div className="sc-filter lp-in" style={{ '--d': '280ms' }}>
          <label className="sc-search">
            <Icon name="search" size={18} />
            <input type="search" placeholder="Tìm theo tên tour hoặc mã đợt…" aria-label="Tìm tour" value={q} onChange={(e) => set('q', e.target.value)} />
          </label>
          <label className="check sc-check"><input type="checkbox" checked={conCho} onChange={(e) => set('conCho', e.target.checked ? '1' : '')} /> Chỉ hiện đợt còn nhận khách</label>
        </div>

        {months.length > 0 && (
          <div className="sc-months" role="tablist" aria-label="Chọn tháng">
            {['', ...months].map((m) => (
              <button key={m} type="button" role="tab" aria-selected={thang === m} className={thang === m ? 'on' : ''} onClick={() => set('thang', m)}>
                {m ? <><small>Tháng</small>{Number(m.slice(5))}/{m.slice(0, 4)}</> : <><small>Xem</small>Tất cả</>}
              </button>
            ))}
          </div>
        )}

        <Alert>{err}</Alert>
        {list === null ? <Loading /> : (
          <>
            <p className="sc-count"><b>{rows.length}</b> đợt khởi hành · {tourCount} tour</p>
            {rows.length === 0 ? (
              <div className="sc-empty">
                <h3>Chưa có đợt khởi hành phù hợp</h3>
                <p>Thử chọn tháng khác hoặc gửi yêu cầu để chúng tôi mở đợt theo lịch của bạn.</p>
                <Link className="btn" to="/lien-he">Gửi yêu cầu tour</Link>
              </div>
            ) : (
              <div className="sc-table" role="table" aria-label="Lịch khởi hành">
                <div className="sc-tr sc-th" role="row">
                  <span role="columnheader">STT</span><span role="columnheader">Tour</span><span role="columnheader">Ngày đi</span>
                  <span role="columnheader">Số ngày</span><span role="columnheader">Giá (người lớn)</span><span role="columnheader">Còn nhận</span><span role="columnheader"><span className="sr-only">Đặt tour</span></span>
                </div>
                {rows.slice(0, shown).map((d, i) => {
                  const dt = new Date(d.departureAt)
                  return (
                    <div key={d.id} className="sc-tr" role="row" data-reveal="fade" style={{ '--d': `${(i % PAGE) * 40}ms` }}>
                      <span role="cell" className="sc-stt">{pad(i + 1)}</span>
                      <span role="cell" className="sc-tour">
                        <Link to={`/tour/${d.tourId}`}>{d.tourName}</Link>
                        <small>Mã đợt {d.code}</small>
                      </span>
                      <span role="cell" className="sc-date"><b>{ngay(d.departureAt)}</b><small>{THU[dt.getDay()]} · {gio(d.departureAt)}</small></span>
                      <span role="cell" data-label="Số ngày">{soNgayDot(d)}</span>
                      <span role="cell" data-label="Giá" className="sc-price">{giaNguoiLon(d) ? money(giaNguoiLon(d)) : 'Liên hệ'}</span>
                      <span role="cell" data-label="Còn nhận"><Seats d={d} /></span>
                      <span role="cell" className="sc-act"><DatTour d={d} small /></span>
                    </div>
                  )
                })}
              </div>
            )}
            {rows.length > shown && (
              <div className="sc-more"><button type="button" className="btn secondary" onClick={() => setShown(shown + PAGE)}>Xem thêm {Math.min(PAGE, rows.length - shown)} đợt</button></div>
            )}
          </>
        )}

        <div className="sc-cta" data-reveal>
          <div>
            <h2>Không tìm thấy ngày phù hợp?</h2>
            <p>Đi theo nhóm, gia đình hay công ty: chúng tôi mở đợt riêng theo lịch bạn chọn.</p>
          </div>
          <Link className="btn sun shine" to="/lien-he">Yêu cầu tour riêng</Link>
        </div>
      </div>
    </div>
  )
}
