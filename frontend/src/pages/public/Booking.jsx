import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api, { errMsg, money, fmtDateTime, hhmm, CACH_TINH_PHU_THU } from '../../api'
import { useAuth } from '../../auth.jsx'
import { Alert, Loading } from '../../components/ui.jsx'
import { tourImage, thoiLuong } from '../../tourUtils.js'
import './booking.css'

const emptyPax = (typeId) => ({ typeId, fullName: '', birthDate: '', gender: 'MALE', phone: '', idNumber: '', pickupPointId: '' })
const orNull = (v) => (v === '' || v == null ? null : v)
const isoDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addYears = (d, n) => { const x = new Date(d); x.setFullYear(x.getFullYear() + n); return x }
const tuoiLabel = (t) => (t.maxAge >= 100 ? `Từ ${t.minAge} tuổi` : `${t.minAge} – ${t.maxAge} tuổi`)

/** Khoảng ngày sinh hợp lệ để tuổi tại ngày khởi hành thuộc loại khách t */
const birthRange = (t, departureAt) => {
  const dep = new Date(departureAt)
  const min = addYears(dep, -(t.maxAge + 1)); min.setDate(min.getDate() + 1)
  const max = addYears(dep, -t.minAge)
  const today = new Date()
  return { min: isoDate(min), max: isoDate(max < today ? max : today) }
}

function Section({ n, title, aside, children }) {
  return (
    <section className="card bk-sec">
      <div className="bk-sec-head">
        <h2><span className="bk-num">{n}</span>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** Đặt tour: khách đăng nhập hoặc khách vãng lai */
export default function Booking() {
  const { dotId } = useParams()
  const { user } = useAuth()
  const nav = useNavigate()
  const [dot, setDot] = useState(null)
  const [tour, setTour] = useState(null)
  const [form, setForm] = useState({ contactName: user?.fullName || '', contactPhone: user?.phone || '', contactEmail: user?.email || '', note: '' })
  const [pax, setPax] = useState([])
  const [phuThu, setPhuThu] = useState({}) // surchargeId -> quantity
  const [quote, setQuote] = useState(null)
  const [quoteErr, setQuoteErr] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get(`/api/v1/departures/${dotId}`).then(async (r) => {
      setDot(r.data)
      // Mặc định 1 người lớn (loại khách có độ tuổi cao nhất; API đã sắp giảm dần theo tuổi)
      const adult = r.data.prices[0]
      setPax([{ ...emptyPax(adult?.passengerTypeId), fullName: user?.fullName || '' }])
      setTour((await api.get(`/api/v1/tours/${r.data.tourId}`)).data)
    }).catch((e) => setErr(errMsg(e)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dotId])

  const types = dot?.prices || []
  const typeOf = (id) => types.find((t) => t.passengerTypeId === id)
  const countOf = (id) => pax.filter((p) => p.typeId === id).length

  const changeCount = (id, delta) => {
    if (delta > 0) { setPax([...pax, emptyPax(id)]); return }
    const last = pax.map((p) => p.typeId).lastIndexOf(id)
    if (last >= 0 && pax.length > 1) setPax(pax.filter((_, j) => j !== last))
  }

  const passengers = () => pax.map((p) => ({
    fullName: p.fullName, birthDate: p.birthDate, gender: orNull(p.gender), phone: orNull(p.phone),
    idNumber: orNull(p.idNumber), pickupPointId: p.pickupPointId ? Number(p.pickupPointId) : null,
  }))
  const surcharges = () => Object.entries(phuThu).map(([id, sl]) => ({ surchargeId: Number(id), quantity: Number(sl) || 1 }))

  // Báo giá tự động khi mọi hành khách đã có họ tên và ngày sinh
  useEffect(() => {
    if (!dot || !pax.length || pax.some((p) => !p.birthDate || !p.fullName)) { setQuote(null); return }
    const h = setTimeout(() => {
      api.post('/api/v1/bookings/quote', { departureId: Number(dotId), passengers: passengers(), surcharges: surcharges() })
        .then((r) => { setQuote(r.data); setQuoteErr('') })
        .catch((e) => { setQuote(null); setQuoteErr(errMsg(e)) })
    }, 400)
    return () => clearTimeout(h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pax, phuThu, dot])

  // Ước tính theo số lượng từng loại khách khi chưa có báo giá chính xác
  const estimate = types.reduce((s, t) => s + t.price * pax.filter((p) => p.typeId === t.passengerTypeId).length, 0)

  const setP = (i, k, v) => setPax(pax.map((p, j) => (j === i ? { ...p, [k]: v } : p)))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try {
      const { data } = await api.post('/api/v1/bookings', {
        departureId: Number(dotId), ...form, contactEmail: orNull(form.contactEmail), note: orNull(form.note),
        passengers: passengers(), surcharges: surcharges(),
      })
      sessionStorage.setItem(`sdt_${data.code}`, data.contact.phone)
      nav(`/don/${data.code}?sdt=${encodeURIComponent(data.contact.phone)}`, { state: { moi: true } })
    } catch (x) { setErr(errMsg(x)) } finally { setBusy(false) }
  }

  if (err && !dot) return <div className="container section"><Alert>{err}</Alert></div>
  if (!dot || !tour) return <div className="container section"><Loading /></div>

  // Đánh số hành khách theo từng loại: Người lớn 1, Người lớn 2, Trẻ em 1…
  const seen = {}
  const paxLabel = pax.map((p) => { seen[p.typeId] = (seen[p.typeId] || 0) + 1; return `${typeOf(p.typeId)?.passengerTypeName || 'Hành khách'} ${seen[p.typeId]}` })

  return (
    <div className="container section bk">
      <p><Link to={`/tour/${tour.id}`}>← {tour.name}</Link></p>
      <h1>Đặt tour</h1>
      {!dot.bookable && <Alert>Đợt khởi hành này hiện không nhận đặt chỗ.</Alert>}
      {!user && <div className="alert" style={{ marginBottom: 16 }}>Bạn đang đặt với tư cách <b>khách vãng lai</b>. <Link to={`/dang-nhap?next=/dat-tour/${dotId}`}>Đăng nhập</Link> để quản lý đơn dễ hơn.</div>}

      <form onSubmit={submit} className="grid grid-main">
        <div className="stack">
          <Section n={1} title="Thông tin liên lạc">
            <div className="grid grid-3">
              <div className="field"><label>Họ tên *</label><input required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></div>
              <div className="field"><label>Số điện thoại *</label><input required type="tel" pattern="[0-9+]{9,15}" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
              <div className="field"><label>Email</label><input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
            </div>
            <p className="muted small" style={{ margin: 0 }}>Chúng tôi sẽ liên hệ qua số điện thoại này để xác nhận đơn và gửi thông tin chuyến đi.</p>
          </Section>

          <Section n={2} title="Hành khách" aside={<span className="muted small">Còn {dot.seatsLeft} chỗ</span>}>
            <div className="bk-counters">
              {types.map((t) => {
                const n = countOf(t.passengerTypeId)
                return (
                  <div key={t.passengerTypeId} className="bk-counter">
                    <div>
                      <b>{t.passengerTypeName}</b>
                      <div className="muted small">{tuoiLabel(t)}</div>
                      <div className="bk-counter-price">{t.price > 0 ? money(t.price) : 'Miễn phí'}</div>
                    </div>
                    <div className="bk-stepper">
                      <button type="button" aria-label={`Bớt ${t.passengerTypeName}`} disabled={n === 0 || pax.length <= 1} onClick={() => changeCount(t.passengerTypeId, -1)}>−</button>
                      <span aria-live="polite">{n}</span>
                      <button type="button" aria-label={`Thêm ${t.passengerTypeName}`} disabled={pax.length >= 50} onClick={() => changeCount(t.passengerTypeId, 1)}>+</button>
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="muted small" style={{ margin: '12px 0 0' }}>Loại khách và giá được tính theo tuổi tại ngày khởi hành. Mỗi đơn cần ít nhất một hành khách từ 18 tuổi.</p>
          </Section>

          <Section n={3} title={`Thông tin hành khách (${pax.length})`}>
            {pax.map((p, i) => {
              const t = typeOf(p.typeId)
              const range = t ? birthRange(t, dot.departureAt) : { max: isoDate(new Date()) }
              return (
                <div key={i} className="box bk-pax">
                  <div className="row between"><strong>{paxLabel[i]}</strong>
                    {t && <span className="muted small">{tuoiLabel(t)}</span>}</div>
                  <div className="grid grid-3">
                    <div className="field"><label>Họ tên *</label><input required value={p.fullName} onChange={(e) => setP(i, 'fullName', e.target.value)} /></div>
                    <div className="field"><label>Ngày sinh *</label><input required type="date" min={range.min} max={range.max} value={p.birthDate} onChange={(e) => setP(i, 'birthDate', e.target.value)} /></div>
                    <div className="field"><label>Giới tính</label>
                      <select value={p.gender} onChange={(e) => setP(i, 'gender', e.target.value)}><option value="MALE">Nam</option><option value="FEMALE">Nữ</option><option value="OTHER">Khác</option></select></div>
                    <div className="field"><label>Số điện thoại</label><input type="tel" value={p.phone} onChange={(e) => setP(i, 'phone', e.target.value)} /></div>
                    <div className="field"><label>CCCD / Hộ chiếu</label><input value={p.idNumber} onChange={(e) => setP(i, 'idNumber', e.target.value)} /></div>
                    <div className="field"><label>Điểm đón</label>
                      <select value={p.pickupPointId} onChange={(e) => setP(i, 'pickupPointId', e.target.value)}>
                        <option value="">— Tự đến điểm tập trung —</option>
                        {dot.pickups.map((d) => <option key={d.pickupPointId} value={d.pickupPointId}>{d.name} ({hhmm(d.pickupTime)}){d.fee > 0 ? ` +${money(d.fee)}` : ''}</option>)}
                      </select></div>
                  </div>
                </div>
              )
            })}

            {tour.surcharges.length > 0 && (
              <div className="bk-extra">
                <strong>Dịch vụ thêm (tùy chọn)</strong>
                {tour.surcharges.map((p) => (
                  <div key={p.id} className="row between" style={{ padding: '6px 0' }}>
                    <label className="check" style={{ margin: 0 }}>
                      <input type="checkbox" checked={p.id in phuThu}
                        onChange={(e) => { const n = { ...phuThu }; if (e.target.checked) n[p.id] = 1; else delete n[p.id]; setPhuThu(n) }} />
                      {p.name} <span className="muted small">({CACH_TINH_PHU_THU[p.method]} · {money(p.unitPrice)})</span>
                    </label>
                    {p.method === 'PER_UNIT' && p.id in phuThu && (
                      <input type="number" min="1" style={{ width: 90 }} value={phuThu[p.id]} onChange={(e) => setPhuThu({ ...phuThu, [p.id]: e.target.value })} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section n={4} title="Ghi chú">
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="bk-note" className="muted small">Yêu cầu đặc biệt: ăn chay, dị ứng, người lớn tuổi cần hỗ trợ, xuất hóa đơn…</label>
              <textarea id="bk-note" rows={4} maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </div>
          </Section>
        </div>

        <aside>
          <div className="bk-aside">
            <section className="card bk-sum">
              <h2>Tóm tắt đơn hàng</h2>
              <div className="bk-tour">
                <img src={tourImage(tour)} alt="" />
                <div>
                  <b>{tour.name}</b>
                  <div className="muted small">Mã tour {tour.code} · {thoiLuong(tour)}</div>
                </div>
              </div>
              <dl className="bk-dl">
                <dt>Mã đợt</dt><dd>{dot.code}</dd>
                <dt>Khởi hành</dt><dd>{fmtDateTime(dot.departureAt)}</dd>
                {dot.returnAt && <><dt>Kết thúc</dt><dd>{fmtDateTime(dot.returnAt)}</dd></>}
                <dt>Hạn đặt</dt><dd>{fmtDateTime(dot.bookingDeadline)}</dd>
                <dt>Hành khách</dt>
                <dd>{types.filter((t) => countOf(t.passengerTypeId)).map((t) => `${countOf(t.passengerTypeId)} ${t.passengerTypeName.toLowerCase()}`).join(', ')}</dd>
              </dl>
            </section>

            <section className="card bk-total">
              <h2>Tổng tiền</h2>
              {quoteErr && <Alert>{quoteErr}</Alert>}
              {!quote ? (
                <>
                  {types.filter((t) => countOf(t.passengerTypeId)).map((t) => (
                    <div key={t.passengerTypeId} className="summary-line small"><span>{t.passengerTypeName} × {countOf(t.passengerTypeId)}</span><span>{money(t.price * countOf(t.passengerTypeId))}</span></div>
                  ))}
                  <div className="summary-line total"><span>Tạm tính</span><span className="price">{money(estimate)}</span></div>
                  <p className="muted small">Nhập họ tên và ngày sinh của tất cả hành khách để có giá chính xác (gồm phí đón và dịch vụ thêm).</p>
                </>
              ) : (
                <>
                  {quote.passengers.map((h, i) => (
                    <div key={i} className="summary-line small"><span>{h.fullName} <span className="muted">({h.passengerTypeName}, {h.age}t)</span></span><span>{money(h.price)}</span></div>
                  ))}
                  {quote.pickupTotal > 0 && <div className="summary-line small"><span>Phí điểm đón</span><span>{money(quote.pickupTotal)}</span></div>}
                  {quote.surcharges.map((l) => <div key={l.surchargeId} className="summary-line small"><span>{l.name} × {l.quantity}</span><span>{money(l.amount)}</span></div>)}
                  <div className="summary-line total"><span>Tổng cộng</span><span className="price">{money(quote.totalAmount)}</span></div>
                  <div className="muted small">Số chỗ chiếm: {quote.seats} · Đặt cọc tối thiểu: <b>{money(quote.minimumFirstPayment)}</b></div>
                </>
              )}
              <Alert>{err}</Alert>
              <button className="btn" style={{ width: '100%', marginTop: 14 }} disabled={busy || !quote || !dot.bookable}>{busy ? 'Đang xử lý…' : 'Xác nhận đặt tour'}</button>
              <p className="muted small" style={{ marginBottom: 0 }}>Chỗ được giữ 30 phút; vui lòng thanh toán (ít nhất tiền cọc) trong thời hạn giữ chỗ.</p>
            </section>
          </div>
        </aside>
      </form>
    </div>
  )
}
