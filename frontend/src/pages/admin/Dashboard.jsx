import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg, money, fmtDateTime, TRANG_THAI_DON } from '../../api'
import { Alert, Badge, Loading } from '../../components/ui.jsx'
import { Icon } from '../../components/SearchSelect.jsx'

function BookingTable({ rows, extra }) {
  return (
    <div className="table-wrap"><table>
      <thead><tr><th>Mã đơn</th><th>Tour</th><th>Người đặt</th><th>Khởi hành</th><th className="right">Tổng</th>{extra && <th className="right">{extra[0]}</th>}<th>Trạng thái</th><th>Ngày đặt</th></tr></thead>
      <tbody>{rows.map((x) => (
        <tr key={x.id}><td><Link to={`/admin/don-dat/${x.id}`}>{x.code}</Link></td><td>{x.tourName}</td><td>{x.contactName}<div className="muted small">{x.contactPhone}</div></td>
          <td>{fmtDateTime(x.departureAt)}</td><td className="right">{money(x.totalAmount)}</td>{extra && <td className="right">{extra[1](x)}</td>}
          <td><Badge map={TRANG_THAI_DON} value={x.status} /></td><td>{fmtDateTime(x.createdAt)}</td></tr>
      ))}</tbody>
    </table></div>
  )
}

export default function Dashboard() {
  const [d, setD] = useState(null)
  const [range, setRange] = useState({ from: '', to: '' })
  const [err, setErr] = useState('')
  const load = () => api.get('/api/v1/admin/dashboard', { params: { from: range.from || undefined, to: range.to || undefined } })
    .then((r) => { setD(r.data); setRange({ from: r.data.from, to: r.data.to }) }).catch((e) => setErr(errMsg(e)))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return err ? <Alert>{err}</Alert> : <Loading />
  const by = d.bookingsByStatus || {}
  /** Nhóm số liệu: [tiêu đề, [[nhãn, giá trị, link, icon, cần xử lý khi > 0, là tiền]]] */
  const groups = [
    ['Kinh doanh', [
      ['Tour đang bán', d.toursOnSale, '/admin/tours', 'map'],
      ['Đơn mới trong kỳ', d.newBookings, '/admin/don-dat', 'receipt'],
      ['Chờ thanh toán', by.PENDING_PAYMENT ?? 0, '/admin/don-dat?status=PENDING_PAYMENT', 'clock'],
      ['Đã cọc', by.DEPOSITED ?? 0, '/admin/don-dat?status=DEPOSITED', 'wallet'],
      ['Đã thanh toán', by.PAID ?? 0, '/admin/don-dat?status=PAID', 'check'],
    ]],
    ['Cần xử lý', [
      ['Đơn cần hoàn tiền', d.bookingsNeedingRefund, '/admin/don-dat?needsRefund=true', 'refund', true],
      ['Yêu cầu hủy chờ xử lý', d.pendingCancellationRequests, '/admin/yeu-cau-huy', 'xcircle', true],
      ['Liên hệ mới', d.newContactMessages, '/admin/lien-he', 'mail', true],
    ]],
    ['Tài chính trong kỳ', [
      ['Tiền đã thu', money(d.collected), null, 'coins', false, true],
      ['Tiền đã hoàn', money(d.refunded), null, 'refund', false, true],
      ['Doanh thu ròng', money(d.netRevenue), null, 'trend', false, true],
    ]],
  ]
  return (
    <>
      <div className="admin-head"><h1>Tổng quan</h1>
        <form className="dash-range" onSubmit={(e) => { e.preventDefault(); load() }} aria-label="Chọn khoảng thời gian">
          <Icon name="calendar" size={18} />
          <input type="date" aria-label="Từ ngày" value={range.from || ''} onChange={(e) => setRange({ ...range, from: e.target.value })} />
          <span className="muted">→</span>
          <input type="date" aria-label="Đến ngày" value={range.to || ''} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          <button className="btn sm">Xem</button>
        </form>
      </div>
      <Alert>{err}</Alert>
      {groups.map(([title, items]) => (
        <section key={title} className="dash-group">
          <h2>{title}</h2>
          <div className="dash-stats">
            {items.map(([l, v, to, icon, urgent, isMoney]) => {
              const cls = `stat${urgent && v > 0 ? ' alert-on' : ''}${isMoney ? ' money' : ''}`
              const body = <><span className="stat-ic"><Icon name={icon} size={22} /></span><span className="stat-txt"><small>{l}</small><span className="num">{v}</span></span></>
              return to ? <Link key={l} to={to} className={cls}>{body}</Link> : <div key={l} className={cls}>{body}</div>
            })}
          </div>
        </section>
      ))}
      {d.bookingsNeedingRefundList.length > 0 && (
        <>
          <h3 className="dash-sec">Đơn cần hoàn tiền</h3>
          <BookingTable rows={d.bookingsNeedingRefundList} extra={['Cần hoàn', (x) => money(x.refundDue)]} />
        </>
      )}
      <h3 className="dash-sec">Đơn mới nhất</h3>
      <BookingTable rows={d.recentBookings} />
    </>
  )
}
