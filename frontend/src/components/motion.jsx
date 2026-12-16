import { useEffect, useRef, useState } from 'react'
import { Icon } from './SearchSelect.jsx'

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Số chạy từ 0 tới giá trị khi cuộn tới. Nhận chuỗi kiểu "12.000+", "4.9/5", "≈ 6.300", "98%":
 * chỉ phần số đầu tiên chạy, phần chữ trước/sau giữ nguyên. Chuỗi không có số thì hiện nguyên văn.
 */
export function CountUp({ value, duration = 1600 }) {
  const m = String(value).match(/^(\D*?)(\d[\d.,]*)(.*)$/)
  const ref = useRef(null)
  const [shown, setShown] = useState(m ? `${m[1]}0${m[3]}` : value)

  useEffect(() => {
    if (!m) return
    const [, pre, num, post] = m
    // Kiểu Việt: "12.000" là số nguyên có dấu chấm ngăn nghìn; "4,2" hoặc "4.9" là số thập phân
    const thousands = /^\d{1,3}(\.\d{3})+$/.test(num)
    const target = thousands ? Number(num.replace(/\./g, '')) : Number(num.replace(',', '.'))
    const decimals = thousands ? 0 : (num.split(/[.,]/)[1] || '').length
    const sep = num.includes(',') ? ',' : '.'
    const fmt = (v) => (thousands ? Math.round(v).toLocaleString('vi-VN') : v.toFixed(decimals).replace('.', sep))
    const el = ref.current
    if (!el || reduceMotion() || !('IntersectionObserver' in window)) { setShown(value); return }

    let raf
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const step = (t) => {
        const p = Math.min(1, (t - t0) / duration)
        const eased = 1 - Math.pow(1 - p, 3)
        setShown(`${pre}${fmt(target * eased)}${post}`)
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return <span ref={ref} aria-label={String(value)}><span aria-hidden="true">{shown}</span></span>
}

/** Thanh tiến độ đọc trang ở mép trên + nút "Lên đầu trang" khi đã cuộn xuống */
export function ScrollChrome() {
  const bar = useRef(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const h = document.documentElement.scrollHeight - window.innerHeight
      const p = h > 0 ? window.scrollY / h : 0
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      setShow(window.scrollY > 600)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [])
  return (
    <>
      <div className="scroll-progress" aria-hidden="true"><span ref={bar} /></div>
      <button type="button" className={`to-top ${show ? 'on' : ''}`} aria-label="Lên đầu trang" tabIndex={show ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' })}>
        <Icon name="chevron" size={22} />
      </button>
    </>
  )
}
