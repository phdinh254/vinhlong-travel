import { useEffect, useState } from 'react'
import { useParams, Link, useOutletContext } from 'react-router-dom'
import api, { errMsg, imgUrl, money, fmtDateTime, nhanDot, CACH_TINH_PHU_THU } from '../../api'
import { Loading, Alert, TourCard, Modal, useFavorite } from '../../components/ui.jsx'
import Itinerary from '../../components/Itinerary.jsx'
import ImageCarousel from '../../components/ImageCarousel.jsx'
import { Icon } from '../../components/SearchSelect.jsx'
import { phoneDigits } from '../../menus.js'
import { thoiLuong, tenMocPhat, tenKhuVuc } from '../../tourUtils.js'
import './tour-detail.css'

const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const pad = (n) => String(n).padStart(2, '0')
const ngayThu = (v) => { const d = new Date(v); return `${THU[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` }
const tuoi = (g) => (g.maxAge >= 100 ? `từ ${g.minAge} tuổi` : `${g.minAge}–${g.maxAge} tuổi`)

/** Các mục của trang, dùng cho thanh tab dính */
const MUC = [
  ['tong-quan', 'Tổng quan'],
  ['lich-khoi-hanh', 'Giá & lịch khởi hành'],
  ['lich-trinh', 'Lịch trình'],
  ['bao-gom', 'Bao gồm'],
  ['quy-dinh', 'Quy định'],
]

/** Theo dõi mục đang xem để tô sáng tab tương ứng */
function useActiveSection(ids, ready) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    if (!ready || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (vis[0]) setActive(vis[0].target.id)
    }, { rootMargin: '-140px 0px -55% 0px' })
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])
  return active
}

export default function TourDetail() {
  const { id } = useParams()
  const cfg = useOutletContext() || {}
  const [t, setT] = useState(null)
  const [dots, setDots] = useState([])
  const [policy, setPolicy] = useState(null)
  const [similar, setSimilar] = useState([])
  const [err, setErr] = useState('')
  const [dotXem, setDotXem] = useState(null)
  const [lichTrinhDot, setLichTrinhDot] = useState(null)
  const [copied, setCopied] = useState(false)
  const [fav, toggleFav] = useFavorite(Number(id))
  const active = useActiveSection(MUC.map(([k]) => k), !!t)

  useEffect(() => {
    setT(null); setErr('')
    api.get(`/api/v1/tours/${id}`).then((r) => {
      setT(r.data)
      // Tour tương tự: cùng khu vực, bổ sung tour khác cho đủ 3
      const regionId = r.data.regions[0]?.id
      Promise.all([
        regionId ? api.get('/api/v1/tours', { params: { regionId, size: 6 } }) : Promise.resolve({ data: { items: [] } }),
        api.get('/api/v1/tours', { params: { size: 8 } }),
      ]).then(([a, b]) => {
        const list = []
        for (const x of [...a.data.items, ...b.data.items]) if (x.id !== r.data.id && !list.some((y) => y.id === x.id)) list.push(x)
        setSimilar(list.slice(0, 3))
      }).catch(() => {})
    }).catch((e) => setErr(errMsg(e)))
    api.get(`/api/v1/tours/${id}/departures`).then((r) => setDots(r.data)).catch(() => setDots([]))
    api.get('/api/v1/cancellation-policies/current').then((r) => setPolicy(r.data)).catch(() => {})
  }, [id])

  // Nút "Đặt tour" ở thẻ tour dẫn tới #lich-khoi-hanh: cuộn tới khi dữ liệu đã tải
  useEffect(() => {
    if (t && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [t])

  const xemLichTrinhDot = async (d) => {
    setDotXem(d); setLichTrinhDot(null)
    try { setLichTrinhDot((await api.get(`/api/v1/departures/${d.id}/itinerary`)).data.days) } catch (e) { setErr(errMsg(e)) }
  }

  const goTo = (e, k) => {
    e.preventDefault()
    document.getElementById(k)?.scrollIntoView({ behavior: 'smooth' })
    window.history.replaceState(null, '', `#${k}`)
  }

  const share = async () => {
    const url = window.location.href.split('#')[0]
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* trình duyệt chặn clipboard */ }
  }

  if (err && !t) return <div className="container section"><Alert>{err}</Alert></div>
  if (!t) return <div className="container section"><Loading /></div>

  // Ảnh đại diện lên đầu, các ảnh còn lại giữ thứ tự admin sắp xếp
  const anh = [...t.images].sort((a, b) => Number(b.cover) - Number(a.cover)).map((h) => ({ src: imgUrl(h.url), caption: h.caption }))
  const datDuoc = dots.filter((d) => d.bookable)
  const ganNhat = datDuoc[0]
  const giaTu = datDuoc.length ? Math.min(...datDuoc.map((d) => d.prices[0]?.price ?? Infinity)) : null
  const loaiKhach = dots[0]?.prices || []
  const pageUrl = typeof window !== 'undefined' ? window.location.href.split('#')[0] : ''

  return (
    <div className="td">
      <div className="container section">
        <ol className="crumbs">
          <li><Link to="/">Trang chủ</Link></li>
          <li><Link to="/tour">Tour du lịch</Link></li>
          <li aria-current="page">{t.name}</li>
        </ol>

        <header className="td-head">
          <div className="td-title lp-in" style={{ '--d': '40ms' }}>
            <div className="chips">
              {t.regions.map((k) => <span key={k.id} className="badge info">{tenKhuVuc(k.name)}</span>)}
              {t.categories.map((k) => <span key={k.id} className="badge">{k.name}</span>)}
              {t.featured && <span className="badge warn">Nổi bật</span>}
            </div>
            <h1>{t.name}</h1>
          </div>
          <div className="td-head-act lp-in" style={{ '--d': '120ms' }}>
            <button type="button" className={`td-ic-btn ${fav ? 'on' : ''}`} onClick={toggleFav} aria-pressed={fav}><Icon name="heart" size={18} /> {fav ? 'Đã thích' : 'Yêu thích'}</button>
            <button type="button" className="td-ic-btn" onClick={share}><Icon name="link" size={18} /> {copied ? 'Đã sao chép' : 'Sao chép link'}</button>
          </div>
        </header>

        <ul className="td-facts stagger">
          <li data-reveal><Icon name="clock" size={22} /><span><small>Thời gian</small><b>{thoiLuong(t)}</b></span></li>
          <li data-reveal><Icon name="calendar" size={22} /><span><small>Khởi hành gần nhất</small><b>{ganNhat ? ngayThu(ganNhat.departureAt) : 'Liên hệ'}</b></span></li>
          <li data-reveal><Icon name="pin" size={22} /><span><small>Khu vực</small><b>{t.regions.map((r) => tenKhuVuc(r.name)).join(', ') || '—'}</b></span></li>
          <li data-reveal><Icon name="ticket" size={22} /><span><small>Mã tour</small><b>{t.code}</b></span></li>
        </ul>

        <div className="td-gallery" data-reveal="fade"><ImageCarousel label={`Ảnh tour ${t.name}`} images={anh} /></div>

        <nav className="td-tabs" aria-label="Mục trong trang">
          {MUC.map(([k, label]) => (
            <a key={k} href={`#${k}`} className={active === k ? 'on' : ''} aria-current={active === k ? 'true' : undefined} onClick={(e) => goTo(e, k)}>{label}</a>
          ))}
        </nav>

        <div className="grid grid-main td-grid">
          <div className="stack td-main">
            <section id="tong-quan" className="card td-sec" data-reveal>
              <h2>Giới thiệu tour</h2>
              {t.summary && <p className="td-lead">{t.summary}</p>}
              <div className="prose" dangerouslySetInnerHTML={{ __html: t.description || '' }} />
            </section>

            <section id="lich-khoi-hanh" className="card td-sec" data-reveal>
              <div className="row between">
                <h2>Giá tour & lịch khởi hành</h2>
                <Link to={`/lien-he?tourId=${t.id}`} className="small">Muốn đi nhóm riêng? Hỏi về tour này →</Link>
              </div>
              {dots.length === 0 ? <p className="muted">Hiện chưa có đợt khởi hành mở bán. <Link to="/lich-khoi-hanh">Xem lịch các tour khác</Link>.</p> : (
                <div className="table-wrap td-price">
                  <table>
                    <thead>
                      <tr>
                        <th>Ngày khởi hành</th>
                        {loaiKhach.map((g) => <th key={g.passengerTypeId} className="right">{g.passengerTypeName}<small>{tuoi(g)}</small></th>)}
                        <th>Còn chỗ</th>
                        <th><span className="sr-only">Thao tác</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {dots.map((d) => {
                        const [label, cls] = nhanDot(d)
                        return (
                          <tr key={d.id}>
                            <td><b>{ngayThu(d.departureAt)}</b><small>Về {fmtDateTime(d.returnAt)} · Mã {d.code}</small></td>
                            {loaiKhach.map((g) => {
                              const p = d.prices.find((x) => x.passengerTypeId === g.passengerTypeId)
                              return <td key={g.passengerTypeId} className="right td-money">{p ? (p.price > 0 ? money(p.price) : 'Miễn phí') : '—'}</td>
                            })}
                            <td>{d.bookable ? <span className="badge ok">{d.seatsLeft}/{d.capacity}</span> : <span className={`badge ${cls}`}>{label}</span>}</td>
                            <td className="td-row-act">
                              {d.bookable ? <Link className="btn sm sun shine" to={`/dat-tour/${d.id}`}>Đặt tour</Link> : <button className="btn sm" disabled>{label}</button>}
                              <button className="btn link small" onClick={() => xemLichTrinhDot(d)}>Lịch trình đợt</button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section id="lich-trinh" className="card td-sec" data-reveal><h2>Lịch trình</h2><Itinerary days={t.itinerary?.days} /></section>

            <section id="bao-gom" className="card td-sec td-inc" data-reveal>
              <div><h2>Tour bao gồm</h2><ul className="td-list ok">{t.includedAmenities.map((d) => <li key={d.id}><Icon name="check" size={16} />{d.name}</li>)}</ul></div>
              <div><h2>Không bao gồm</h2><ul className="td-list no">{t.excludedAmenities.map((d) => <li key={d.id}><span aria-hidden="true">✕</span>{d.name}</li>)}</ul></div>
            </section>

            <section id="quy-dinh" className="card td-sec" data-reveal>
              <h2>Quy định tour</h2>
              <h3>Giá theo độ tuổi</h3>
              <ul className="td-rules">
                {loaiKhach.length ? loaiKhach.map((g) => <li key={g.passengerTypeId}><b>{g.passengerTypeName}</b> ({tuoi(g)}): tính theo tuổi tại ngày khởi hành.</li>)
                  : <li>Giá được tính theo tuổi của hành khách tại ngày khởi hành.</li>}
                <li>Mỗi đơn cần ít nhất một hành khách từ 18 tuổi.</li>
              </ul>
              <h3>Đặt chỗ & thanh toán</h3>
              <ul className="td-rules">
                <li>Chỗ được giữ 30 phút sau khi đặt; thanh toán ít nhất tiền cọc trong thời gian này để giữ chỗ.</li>
                <li>Thanh toán trực tuyến qua payOS, chuyển khoản hoặc tiền mặt tại văn phòng.</li>
              </ul>
              {t.surcharges.length > 0 && (
                <>
                  <h3>Phụ thu tùy chọn</h3>
                  {t.surcharges.map((p) => <div key={p.id} className="summary-line small"><span>{p.name} <span className="muted">({CACH_TINH_PHU_THU[p.method]})</span></span><span>{money(p.unitPrice)}</span></div>)}
                </>
              )}
              {policy && (
                <>
                  <h3>Chính sách hủy</h3>
                  <p className="muted small">{policy.name} (áp dụng từ {new Date(policy.effectiveFrom).toLocaleDateString('vi-VN')}). Chính sách được chốt vào đơn tại thời điểm đặt.</p>
                  <div className="td-tiers">
                    {policy.tiers.map((m, i) => (
                      <div key={i} className="td-tier" style={{ '--p': `${m.penaltyPercent}%` }}>
                        <span>{tenMocPhat(m)}</span><b>{m.penaltyPercent}%</b><i aria-hidden="true" />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            <div className="td-share" data-reveal>
              <span>Chia sẻ tour:</span>
              <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noreferrer" aria-label="Chia sẻ lên Facebook"><Icon name="facebook" size={18} /></a>
              <button type="button" onClick={share} aria-label="Sao chép link"><Icon name="link" size={18} /></button>
              {copied && <span className="td-copied" role="status">Đã sao chép link</span>}
            </div>
          </div>

          <aside>
            <div className="td-aside">
              <div className="card td-book" data-reveal="right">
                <small>Giá từ</small>
                <div className="td-book-price">{giaTu && giaTu !== Infinity ? money(giaTu) : 'Liên hệ'}<span>/ người lớn</span></div>
                <ul>
                  <li><Icon name="clock" size={16} /> {thoiLuong(t)}</li>
                  <li><Icon name="calendar" size={16} /> {datDuoc.length ? `${datDuoc.length} đợt đang nhận khách` : 'Chưa có đợt mở bán'}</li>
                  {ganNhat && <li><Icon name="users" size={16} /> Đợt gần nhất còn {ganNhat.seatsLeft} chỗ</li>}
                </ul>
                {ganNhat
                  ? <Link className="btn sun shine td-book-btn" to={`/dat-tour/${ganNhat.id}`}>Đặt đợt {pad(new Date(ganNhat.departureAt).getDate())}/{pad(new Date(ganNhat.departureAt).getMonth() + 1)}</Link>
                  : <Link className="btn td-book-btn" to={`/lien-he?tourId=${t.id}`}>Liên hệ tư vấn</Link>}
                <a className="btn secondary td-book-btn" href="#lich-khoi-hanh" onClick={(e) => goTo(e, 'lich-khoi-hanh')}>Chọn ngày khác</a>
              </div>
              <div className="card td-help" data-reveal="right" style={{ '--d': '120ms' }}>
                <Icon name="headset" size={28} />
                <div>
                  <b>Cần tư vấn thêm?</b>
                  {cfg.HOTLINE
                    ? <a href={`tel:${phoneDigits(cfg.HOTLINE)}`} className="td-hotline">{cfg.HOTLINE}</a>
                    : <Link to={`/lien-he?tourId=${t.id}`}>Gửi câu hỏi cho chúng tôi</Link>}
                  {cfg.SUPPORT_HOURS && <small>{cfg.SUPPORT_HOURS}</small>}
                </div>
              </div>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="td-similar">
            <div className="sec-head">
              <div><span className="eyebrow">Có thể bạn thích</span><h2>Tour tương tự</h2></div>
              <Link to="/tour" className="sec-more">Xem tất cả tour →</Link>
            </div>
            <div className="grid grid-3 stagger">{similar.map((x) => <div key={x.id} data-reveal><TourCard t={x} /></div>)}</div>
          </section>
        )}
      </div>

      {dotXem && (
        <Modal title={`Lịch trình đợt ${dotXem.code}`} onClose={() => setDotXem(null)}>
          {lichTrinhDot ? <Itinerary days={lichTrinhDot} /> : <Loading />}
        </Modal>
      )}
    </div>
  )
}
