import { useEffect, useRef, useState, type RefObject } from 'react'
import { getRoleMeta } from '../data/roles'
import type { BadgeDesignId, StaffRecord } from '../types'

export interface BadgePreviewProps {
  design: BadgeDesignId
  role: string
  fullName?: string
  year?: string
  nickname: string
  staffList?: StaffRecord[]
  showPunchGuide?: boolean
  flat?: boolean
  fixedScale?: number
  canvasRef?: RefObject<HTMLDivElement | null>
}

const ORG_FOOTER = 'สาขาวิชาวิทยาการคอมพิวเตอร์ คณะวิทยาศาสตร์ ม.แม่โจ้'
const ORG_SHORT = 'วิทยาการคอมพิวเตอร์ ม.แม่โจ้'
const CAMP_DATE = '5–7 ก.พ. 2570'

const QRS = [
  { index: '01', slug: 'club', title: 'CSMJU Club', sub: 'ชมรมคอมฯ' },
  { index: '02', slug: 'cs', title: 'CS MJU', sub: 'เพจสาขา' },
  { index: '03', slug: 'studio', title: 'CSMJU Studio', sub: 'สตูดิโอ' },
] as const

function SealsRow({
  size = 46,
  mono = 'none',
  gap = 18,
}: {
  size?: number
  mono?: 'none' | 'white' | 'dark'
  gap?: number
}) {
  // Note: seal PNGs are multi-color opaque crests, so avoid brightness-0 invert (which turns them into flat blobs).
  // Use crisp natural detail on dark surfaces with a subtle lift, or subtle darkened tone if requested.
  const filterClass =
    mono === 'white'
      ? 'brightness-110 contrast-105 opacity-95'
      : mono === 'dark'
        ? 'grayscale contrast-125 opacity-85'
        : ''

  return (
    <div className="flex items-center" style={{ gap }}>
      <img
        src="/assets/seal-maejo.png"
        alt="Maejo University"
        style={{ height: size }}
        className={`w-auto object-contain ${filterClass}`}
        draggable={false}
      />
      <img
        src="/assets/seal-csmju.png"
        alt="CS MJU"
        style={{ height: Math.round(size * 0.88) }}
        className={`w-auto object-contain ${filterClass}`}
        draggable={false}
      />
      <img
        src="/assets/seal-studio.png"
        alt="CSMJU Studio"
        style={{ height: size }}
        className={`w-auto object-contain ${filterClass}`}
        draggable={false}
      />
    </div>
  )
}

function QrImage({
  slug,
  size,
  variant = 'dark',
}: {
  slug: 'club' | 'cs' | 'studio'
  size: number
  variant?: 'dark' | 'light'
}) {
  return (
    <img
      src={`/assets/qr-stylized-${variant}-${slug}.png`}
      alt={slug}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
      draggable={false}
    />
  )
}

function getNicknameFontPx(nick: string, base: number, narrow = false): number {
  const len = [...nick.trim()].length
  if (narrow) {
    if (len <= 5) return base
    if (len <= 8) return Math.round(base * 0.78)
    if (len <= 12) return Math.round(base * 0.62)
    return Math.round(base * 0.48)
  }
  if (len <= 6) return base
  if (len <= 9) return Math.round(base * 0.8)
  if (len <= 13) return Math.round(base * 0.64)
  return Math.round(base * 0.5)
}

/**
 * Crisp decorative vertical barcode bars (for authentic event ticket stub)
 */
function TicketBarcode({ color = '#1C1917', height = 42 }: { color?: string; height?: number }) {
  const pattern = [4, 2, 6, 2, 2, 4, 2, 2, 8, 2, 4, 4, 2, 6, 2, 2, 4, 2, 8, 2, 2, 4, 6, 2, 4]
  return (
    <div className="flex items-stretch gap-[3px]" style={{ height }} aria-hidden="true">
      {pattern.map((w, i) => (
        <span
          key={i}
          className="block rounded-[0.5px]"
          style={{ width: w, backgroundColor: color, opacity: i % 3 === 0 ? 0.92 : 0.72 }}
        />
      ))}
    </div>
  )
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function darkenHex(hex: string, factor = 0.28): string {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  const r = Math.max(0, Math.round(((num >> 16) & 255) * factor))
  const g = Math.max(0, Math.round(((num >> 8) & 255) * factor))
  const b = Math.max(0, Math.round((num & 255) * factor))
  return `rgb(${r}, ${g}, ${b})`
}

function lightenHex(hex: string, amount = 0.42): string {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  const r = Math.min(255, Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * amount))
  const g = Math.min(255, Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * amount))
  const b = Math.min(255, Math.round((num & 255) + (255 - (num & 255)) * amount))
  return `rgb(${r}, ${g}, ${b})`
}

export function BadgePreview({
  design,
  role,
  nickname,
  showPunchGuide = true,
  flat = false,
  fixedScale,
  canvasRef,
}: BadgePreviewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [measuredScale, setMeasuredScale] = useState(0.32)

  useEffect(() => {
    if (typeof fixedScale === 'number') return
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const w = el.clientWidth
      if (w > 0) setMeasuredScale(w / 1240)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [fixedScale])

  const scale = typeof fixedScale === 'number' ? fixedScale : measuredScale
  const meta = getRoleMeta(role)
  const displayNick = nickname.trim() || 'ชื่อเล่น'
  const isPlaceholderNick = !nickname.trim()
  const logoSrc = meta.lightBanner ? '/assets/logo-black.png' : '/assets/logo-white.png'
  const isStudioDark = meta.colorHex === '#09090B'
  const roleShortTitle = meta.titleText
  // Refined accent used when Studio is pure black (#09090B) on dark canvases
  const monoTechAccent = isStudioDark ? '#60A5FA' : meta.accentHex

  const bgMap: Record<BadgeDesignId, string> = {
    basic: '#FAF9F6',
    rich: '#F4F5F7',
    altticket: '#FBF8F1',
    cleanbold: '#FFFFFF',
    nightpass: '#111214',
    swissgrid: '#F1EDE4',
    techid: '#0B1220',
    magazine: meta.colorHex,
    splitribbon: '#F8FAFC',
    collectorcard: isStudioDark ? '#111827' : darkenHex(meta.colorHex, 0.24),
  }

  const isDarkPunchSlot =
    design === 'nightpass' ||
    design === 'techid' ||
    (design === 'collectorcard' && !meta.lightBanner)

  return (
    <div
      ref={wrapRef}
      className={
        flat
          ? 'relative overflow-hidden bg-white'
          : 'relative w-full overflow-hidden rounded-md bg-white ring-1 ring-stone-300/80'
      }
      style={
        flat && typeof fixedScale === 'number'
          ? { width: 1240 * fixedScale, height: 1754 * fixedScale }
          : { aspectRatio: '1240 / 1754' }
      }
    >
      {/* Exact 1240x1754 internal canvas (A6 @ 300 ppi print parity) */}
      <div
        ref={canvasRef}
        className="font-thai origin-top-left select-none"
        style={{
          width: 1240,
          height: 1754,
          transform: scale === 1 ? 'none' : `scale(${scale})`,
          background: bgMap[design],
          position: 'absolute',
          left: 0,
          top: 0,
          overflow: 'hidden',
        }}
      >
        {/* ================= 01 CLASSIC (Balanced Two-Column Header + Giant Centered Name + Clean Hairline QR Strip) ================= */}
        {design === 'basic' && (
          <>
            {/* Full-bleed solid header with balanced right-side 25TH lockup */}
            <div className="absolute inset-x-0 top-0 h-[492px]" style={{ backgroundColor: meta.colorHex }}>
              {/* Oversized edition numeral anchored to right edge to fill header composition */}
              <div
                className="font-display pointer-events-none absolute right-[64px] top-[186px] text-[248px] font-bold leading-none tracking-[-0.04em]"
                style={{ color: meta.lightBanner ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.11)' }}
              >
                25
              </div>

              <img
                key={meta.lightBanner ? 'b1-black' : 'b1-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[84px] top-[120px] h-[50px] w-auto object-contain"
              />
              <div
                className="font-thai absolute right-[84px] top-[130px] text-right text-[23px] font-semibold"
                style={{ color: meta.subTextHex }}
              >
                {CAMP_DATE}
              </div>

              <div className="absolute inset-x-[84px] top-[200px] h-[1px]" style={{ backgroundColor: meta.lightBanner ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.20)' }} />

              <div className="absolute bottom-[58px] left-[84px]">
                <div className="font-thai text-[24px] font-medium" style={{ color: meta.subTextHex }}>
                  ฝ่าย
                </div>
                <div
                  className={`mt-[8px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[138px]' : 'font-thai text-[112px]'}`}
                  style={{ color: meta.textHex }}
                >
                  {roleShortTitle}
                </div>
                <div
                  className="font-display mt-[16px] text-[21px] font-semibold tracking-[0.14em]"
                  style={{ color: meta.subTextHex }}
                >
                  {meta.subEN}
                </div>
              </div>

              <div
                className="font-display absolute bottom-[62px] right-[84px] text-right text-[22px] font-bold tracking-[0.16em]"
                style={{ color: meta.textHex }}
              >
                STAFF PASS
              </div>
            </div>

            {/* Hero Nickname Stage */}
            <div className="absolute inset-x-[84px] top-[548px] flex h-[476px] flex-col items-center justify-center">
              <div className="font-thai text-[23px] font-medium tracking-[0.04em] text-[#71717A]">
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[14px] w-full overflow-visible whitespace-nowrap px-[16px] pb-[18px] pt-[18px] text-center font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 264),
                  color: isPlaceholderNick ? '#A1A1AA' : '#0F172A',
                }}
              >
                {displayNick}
              </div>
              <div className="mt-[22px] h-[5px] w-[140px]" style={{ backgroundColor: meta.colorHex }} />
              <div className="font-thai mt-[22px] text-center text-[22px] font-medium text-[#52525B]">
                COMCAMP 25TH • {ORG_SHORT}
              </div>
            </div>

            {/* Clean Hairline QR Section */}
            <div className="absolute inset-x-[84px] top-[1064px] border-t-[2px] border-[#E4E4E7] pt-[36px]">
              <div className="mb-[28px] flex items-baseline justify-between">
                <span className="font-thai text-[24px] font-bold text-[#18181B]">ติดตามข่าวสารและเพจสาขา</span>
                <span className="font-mono-badge text-[18px] font-medium text-[#71717A]">SCAN QR</span>
              </div>
              <div className="grid grid-cols-3 gap-[40px]">
                {QRS.map((q) => (
                  <div
                    key={q.slug}
                    className="flex flex-col items-center rounded-[18px] border border-[#E4E4E7] bg-white px-[20px] pb-[24px] pt-[24px]"
                  >
                    <QrImage slug={q.slug} size={236} variant="dark" />
                    <div className="font-display mt-[18px] text-[24px] font-bold leading-tight text-[#0F172A]">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[4px] text-[19px] leading-tight text-[#52525B]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="absolute inset-x-[84px] bottom-[72px] flex items-center justify-between gap-[24px]">
              <SealsRow size={46} />
              <div className="font-thai whitespace-nowrap text-right text-[20px] font-medium text-[#52525B]">
                {ORG_FOOTER}
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[36px]" style={{ backgroundColor: meta.colorHex }} />
          </>
        )}

        {/* ================= 02 DIAGONAL (Sharp Diagonal Cut + Unified Left Axis + Clean White QR Cards) ================= */}
        {design === 'rich' && (
          <>
            {/* Angled header with subtle right-side 25TH motif & generous clearance on left */}
            <div
              className="absolute inset-x-0 top-0 h-[534px]"
              style={{
                backgroundColor: meta.colorHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 456px, 0 534px)',
              }}
            >
              <div
                className="font-display pointer-events-none absolute right-[72px] top-[186px] text-[250px] font-bold leading-none tracking-[-0.04em]"
                style={{ color: meta.lightBanner ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.10)' }}
              >
                25
              </div>
              <img
                key={meta.lightBanner ? 'b2-black' : 'b2-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[84px] top-[120px] h-[50px] w-auto object-contain"
              />
              <div
                className="font-thai absolute right-[84px] top-[130px] text-[23px] font-semibold"
                style={{ color: meta.subTextHex }}
              >
                {CAMP_DATE}
              </div>
              <div className="absolute left-[84px] top-[236px]">
                <div className="font-thai text-[23px] font-medium" style={{ color: meta.subTextHex }}>
                  ฝ่าย
                </div>
                <div
                  className={`mt-[8px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[134px]' : 'font-thai text-[110px]'}`}
                  style={{ color: meta.textHex }}
                >
                  {roleShortTitle}
                </div>
              </div>
              <div
                className="font-display absolute bottom-[92px] right-[84px] text-[21px] font-bold tracking-[0.16em]"
                style={{ color: meta.textHex }}
              >
                {meta.subShortEN}
              </div>
            </div>

            {/* Clean Diagonal Accent Line echoing header cut */}
            <div
              className="pointer-events-none absolute inset-x-0 top-[466px] h-[94px]"
              style={{
                backgroundColor: isStudioDark ? '#CBD5E1' : hexToRgba(meta.colorHex, 0.22),
                clipPath: 'polygon(0 78px, 100% 0, 100% 10px, 0 88px)',
              }}
            />

            {/* Strictly Left-Aligned Nickname Stage with ample clearance from diagonal edge */}
            <div className="absolute left-[84px] right-[84px] top-[604px]">
              <div className="font-thai text-[24px] font-medium text-[#64748B]">ชื่อเล่น</div>
              <div
                className="font-prompt mt-[10px] w-full overflow-visible whitespace-nowrap pb-[18px] pt-[18px] font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 256),
                  color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
                }}
              >
                {displayNick}
              </div>
              <div className="mt-[22px] flex items-center gap-[20px]">
                <div className="h-[8px] w-[144px]" style={{ backgroundColor: meta.colorHex }} />
                <div className="font-display text-[21px] font-bold tracking-[0.10em] text-[#475569]">
                  {meta.subEN}
                </div>
              </div>
            </div>

            {/* Clean Left-Aligned QR Grid */}
            <div className="absolute inset-x-[84px] top-[1068px] border-t-[2px] border-[#DCE3EC] pt-[34px]">
              <div className="font-thai mb-[28px] text-[24px] font-bold text-[#1E293B]">
                ติดตามข่าวสารและเพจสาขา
              </div>
              <div className="grid grid-cols-3 gap-[32px]">
                {QRS.map((q) => (
                  <div
                    key={q.slug}
                    className="flex flex-col items-start rounded-[16px] bg-white p-[24px] ring-1 ring-[#E2E8F0]"
                  >
                    <div className="flex w-full justify-center">
                      <QrImage slug={q.slug} size={234} variant="dark" />
                    </div>
                    <div className="mt-[18px] h-[2px] w-full bg-[#F1F5F9]" />
                    <div className="font-display mt-[14px] text-[24px] font-bold leading-tight text-[#0F172A]">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[4px] text-[19px] leading-tight text-[#64748B]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="absolute inset-x-[84px] bottom-[92px] flex items-center justify-between gap-[24px]">
              <SealsRow size={46} />
              <div className="font-thai whitespace-nowrap text-right text-[20px] font-medium text-[#475569]">
                {ORG_FOOTER}
              </div>
            </div>
            <div
              className="absolute inset-x-0 bottom-0 h-[66px]"
              style={{
                backgroundColor: meta.colorHex,
                clipPath: 'polygon(0 26px, 100% 0, 100% 100%, 0 100%)',
              }}
            />
          </>
        )}

        {/* ================= 03 BOARDING PASS (Balanced Spine + Horizontal 3-Col Perforated QR Stub — ZERO dead gap!) ================= */}
        {design === 'altticket' && (
          <>
            {/* Left Vertical Spine (216px) — balanced top / center / bottom */}
            <div className="absolute inset-y-0 left-0 flex w-[216px] flex-col items-center justify-between py-[88px]" style={{ backgroundColor: meta.colorHex }}>
              <div className="text-center">
                <div className="font-display text-[56px] font-bold leading-none" style={{ color: meta.textHex }}>
                  25TH
                </div>
                <div className="mx-auto mt-[18px] h-[2px] w-[112px]" style={{ backgroundColor: meta.subTextHex, opacity: 0.55 }} />
                <div className="font-display mt-[14px] text-[20px] font-bold tracking-[0.2em]" style={{ color: meta.subTextHex }}>
                  STAFF
                </div>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-hidden">
                <div
                  className={`whitespace-nowrap font-bold leading-none tracking-[0.06em] ${meta.titleFont === 'display' ? 'font-display text-[134px]' : 'font-thai text-[108px]'}`}
                  style={{ color: meta.textHex, transform: 'rotate(-90deg)' }}
                >
                  {roleShortTitle}
                </div>
              </div>

              <div className="text-center">
                <div className="mx-auto mb-[16px] h-[2px] w-[112px]" style={{ backgroundColor: meta.subTextHex, opacity: 0.45 }} />
                <div className="font-mono-badge text-[18px] font-bold tracking-[0.06em]" style={{ color: meta.subTextHex }}>
                  FEB 2027
                </div>
                <div className="font-display mt-[6px] text-[20px] font-bold tracking-[0.12em]" style={{ color: meta.textHex }}>
                  CS MJU
                </div>
              </div>
            </div>

            {/* Bottom edge accent continuation */}
            <div className="absolute bottom-0 left-[216px] right-0 h-[20px]" style={{ backgroundColor: meta.colorHex }} />

            {/* Upper Ticket Body */}
            <div className="absolute left-[272px] right-[68px] top-[116px] flex items-center justify-between">
              <img key="b3-black" src="/assets/logo-black.png" alt="COMCAMP 25TH" className="h-[46px] w-auto object-contain" />
              <div className="font-thai text-[21px] font-semibold text-[#57534E]">{CAMP_DATE}</div>
            </div>
            <div className="absolute left-[272px] right-[68px] top-[194px] h-[2px] bg-[#D6D3D1]" />

            {/* Department Row */}
            <div className="absolute left-[272px] right-[68px] top-[232px] flex items-end justify-between gap-[20px]">
              <div>
                <div className="font-thai text-[22px] font-medium text-[#78716C]">ฝ่าย</div>
                <div
                  className={`mt-[4px] font-bold leading-[1.15] ${meta.titleFont === 'display' ? 'font-display text-[78px]' : 'font-thai text-[66px]'}`}
                  style={{ color: meta.titleColorOnLight }}
                >
                  {roleShortTitle}
                </div>
              </div>
              <div className="pb-[8px] text-right">
                <div className="font-mono-badge text-[17px] font-bold tracking-[0.10em] text-[#78716C]">ADMIT ONE</div>
                <div className="font-display mt-[4px] text-[21px] font-bold text-[#292524]">{meta.subShortEN}</div>
              </div>
            </div>
            <div className="absolute left-[272px] right-[68px] top-[374px] h-[2px] bg-[#E7E5E4]" />

            {/* Nickname Stage (Centered cleanly inside main ticket zone) */}
            <div className="absolute left-[272px] right-[68px] top-[406px] flex h-[440px] flex-col items-center justify-center">
              <div className="font-thai text-[22px] font-medium tracking-[0.04em] text-[#78716C]">ชื่อเล่น</div>
              <div
                className="font-prompt mt-[8px] w-full overflow-visible whitespace-nowrap px-[12px] pb-[18px] pt-[18px] text-center font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 240, true),
                  color: isPlaceholderNick ? '#A8A29E' : '#1C1917',
                }}
              >
                {displayNick}
              </div>
              <div className="font-display mt-[16px] text-[20px] font-bold tracking-[0.12em] text-[#78716C]">
                COMCAMP 25TH • STAFF
              </div>
            </div>

            {/* Perforation Tear Line with Realistic Side Notches */}
            <div className="absolute left-[216px] right-0 top-[904px] border-t-[3px] border-dashed border-[#A8A29E]" />
            <div className="pointer-events-none absolute -left-[26px] top-[878px] h-[52px] w-[52px] rounded-full bg-[#ECE7DE]" />
            <div className="pointer-events-none absolute -right-[26px] top-[878px] h-[52px] w-[52px] rounded-full bg-[#ECE7DE]" />

            {/* Lower Ticket Stub — BALANCED 3-Column Horizontal QR Grid (zero wasted right half!) */}
            <div className="absolute left-[272px] right-[68px] top-[956px]">
              <div className="mb-[26px] flex items-center justify-between">
                <span className="font-thai text-[23px] font-bold text-[#292524]">ติดตามข่าวสารและเพจสาขา</span>
                <span className="font-mono-badge text-[17px] font-medium text-[#78716C]">STUB • 3 CHANNELS</span>
              </div>

              <div className="grid grid-cols-3 border-y-[2px] border-[#D6D3D1]">
                {QRS.map((q, idx) => (
                  <div
                    key={q.slug}
                    className="flex flex-col items-center px-[16px] py-[30px]"
                    style={{
                      borderLeft: idx > 0 ? '2px dashed #D6D3D1' : undefined,
                    }}
                  >
                    <QrImage slug={q.slug} size={218} variant="dark" />
                    <div className="font-display mt-[18px] whitespace-nowrap text-[23px] font-bold leading-tight text-[#1C1917]">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[4px] whitespace-nowrap text-[19px] leading-tight text-[#57534E]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>

              {/* Ticket Stub Barcode Row */}
              <div className="mt-[46px] flex items-center justify-between gap-[24px] rounded-[12px] bg-[#F3EFE6] px-[26px] py-[22px]">
                <TicketBarcode color="#292524" height={46} />
                <div className="text-right">
                  <div className="font-display text-[20px] font-bold tracking-[0.08em] text-[#1C1917]">
                    CS MJU • COMCAMP 25TH
                  </div>
                  <div className="font-thai mt-[2px] text-[18px] text-[#57534E]">{CAMP_DATE}</div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-[68px] left-[272px] right-[68px] flex items-center justify-between gap-[20px]">
              <SealsRow size={42} />
              <div className="font-thai whitespace-nowrap text-right text-[19px] font-medium text-[#57534E]">
                {ORG_FOOTER}
              </div>
            </div>
          </>
        )}

        {/* ================= 04 SWISS POSTER (Edge-to-Edge Poster Band + Giant Name + Dark Footer Bar w/ White Seals) ================= */}
        {design === 'cleanbold' && (
          <>
            <div className="absolute inset-x-0 top-0 h-[24px]" style={{ backgroundColor: meta.colorHex }} />

            {/* Masthead */}
            <div className="absolute inset-x-[76px] top-[118px] flex items-center justify-between">
              <img key="b4-black" src="/assets/logo-black.png" alt="COMCAMP 25TH" className="h-[50px] w-auto object-contain" />
              <div className="font-thai text-[22px] font-semibold text-[#3F3F46]">{CAMP_DATE}</div>
            </div>

            {/* Full-Bleed Split Poster Role Bar (no awkward side gaps) */}
            <div
              className="absolute inset-x-0 top-[204px] flex h-[244px] items-center justify-between px-[76px]"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div>
                <div className="font-thai text-[23px] font-medium" style={{ color: meta.subTextHex }}>
                  ฝ่าย
                </div>
                <div
                  className={`mt-[4px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[134px]' : 'font-thai text-[112px]'}`}
                  style={{ color: meta.textHex }}
                >
                  {roleShortTitle}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-[22px] font-bold tracking-[0.14em]" style={{ color: meta.textHex }}>
                  STAFF
                </div>
                <div className="font-display mt-[8px] text-[20px] font-semibold tracking-[0.08em]" style={{ color: meta.subTextHex }}>
                  {meta.subShortEN}
                </div>
              </div>
            </div>

            {/* Giant Unobstructed Nickname Zone */}
            <div className="absolute inset-x-[76px] top-[448px] flex h-[544px] flex-col items-center justify-center border-b-[4px] border-[#0F172A]">
              <div className="font-thai text-[24px] font-semibold tracking-[0.04em] text-[#71717A]">
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[6px] w-full overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[18px] text-center font-bold leading-[1.32]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 286),
                  color: isPlaceholderNick ? '#A1A1AA' : '#09090B',
                }}
              >
                {displayNick}
              </div>
              <div className="font-thai mt-[12px] text-center text-[22px] font-medium text-[#52525B]">
                COMCAMP 25TH • สาขาวิชาวิทยาการคอมพิวเตอร์
              </div>
            </div>

            {/* Clean White QR Zone (no clunky stone web tray!) */}
            <div className="absolute inset-x-[76px] top-[1032px]">
              <div className="mb-[32px] flex items-center justify-between">
                <span className="font-thai text-[25px] font-bold text-[#0F172A]">ติดตามข่าวสารและเพจสาขา</span>
                <span className="font-display text-[19px] font-bold tracking-[0.12em] text-[#71717A]">CS MJU • 25TH</span>
              </div>
              <div className="grid grid-cols-3 gap-[44px]">
                {QRS.map((q) => (
                  <div key={q.slug} className="flex flex-col items-center">
                    <div
                      className="flex h-[278px] w-full items-center justify-center border-[3px] bg-white"
                      style={{ borderColor: '#0F172A' }}
                    >
                      <QrImage slug={q.slug} size={234} variant="dark" />
                    </div>
                    <div className="mt-[18px] flex w-full items-baseline justify-between gap-[8px]">
                      <span className="font-display text-[23px] font-bold text-[#09090B]">{q.title}</span>
                      <span className="font-thai text-[18px] text-[#52525B]">{q.sub}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bold Full-Bleed Footer Band with Crisp Monochrome Seals */}
            <div
              className="absolute inset-x-0 bottom-0 flex h-[142px] items-center justify-between px-[76px]"
              style={{ backgroundColor: meta.colorHex }}
            >
              <SealsRow size={48} mono={meta.lightBanner ? 'dark' : 'white'} />
              <div className="text-right">
                <div className="font-display text-[22px] font-bold tracking-[0.10em]" style={{ color: meta.textHex }}>
                  COMCAMP 25TH • STAFF
                </div>
                <div className="font-thai mt-[4px] text-[19px]" style={{ color: meta.subTextHex }}>
                  {ORG_FOOTER}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= 05 NOIR MONOCHROME (Unified 100% Matte All-Dark Pass — Zero Jarring White Split!) ================= */}
        {design === 'nightpass' && (
          <>
            <div
              className="absolute inset-x-0 top-0 h-[14px]"
              style={{ backgroundColor: isStudioDark ? '#F4F4F5' : meta.colorHex }}
            />

            {/* Header */}
            <div className="absolute inset-x-[84px] top-[116px] flex items-center justify-between">
              <img key="b5-white" src="/assets/logo-white.png" alt="COMCAMP 25TH" className="h-[48px] w-auto object-contain" />
              <div className="font-thai text-[22px] font-semibold text-[#D4D4D8]">{CAMP_DATE}</div>
            </div>

            {/* High-Contrast Full-Width Role Band (inverted chalk for Studio, vibrant for other depts) */}
            <div
              className="absolute inset-x-0 top-[204px] flex h-[236px] items-center justify-between px-[84px]"
              style={{ backgroundColor: isStudioDark ? '#F4F4F5' : meta.colorHex }}
            >
              <div>
                <div
                  className="font-thai text-[23px] font-medium"
                  style={{ color: isStudioDark ? '#52525B' : meta.subTextHex }}
                >
                  ฝ่าย
                </div>
                <div
                  className={`mt-[6px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[130px]' : 'font-thai text-[108px]'}`}
                  style={{ color: isStudioDark ? '#09090B' : meta.textHex }}
                >
                  {roleShortTitle}
                </div>
              </div>
              <div className="text-right">
                <div
                  className="font-display text-[68px] font-bold leading-none"
                  style={{ color: isStudioDark ? 'rgba(9,9,11,0.16)' : meta.lightBanner ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.22)' }}
                >
                  25TH
                </div>
                <div
                  className="font-display mt-[6px] text-[19px] font-bold tracking-[0.12em]"
                  style={{ color: isStudioDark ? '#27272A' : meta.textHex }}
                >
                  {meta.subShortEN}
                </div>
              </div>
            </div>

            {/* Matte Dark Nickname Stage — Strong Readable Contrast */}
            <div className="absolute inset-x-[84px] top-[488px] flex h-[504px] flex-col items-center justify-center">
              <div className="font-thai text-[23px] font-medium tracking-[0.06em] text-[#A1A1AA]">
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[10px] w-full overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[20px] text-center font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 266),
                  color: isPlaceholderNick ? '#A1A1AA' : '#FFFFFF',
                }}
              >
                {displayNick}
              </div>
              <div
                className="mt-[24px] h-[4px] w-[140px]"
                style={{ backgroundColor: isStudioDark ? '#F4F4F5' : meta.accentHex }}
              />
              <div className="font-thai mt-[22px] text-[22px] font-medium text-[#D4D4D8]">
                STAFF COMCAMP 25TH • {ORG_SHORT}
              </div>
            </div>

            {/* Elevated Charcoal Hairline QR Dock (Stays cohesive all-dark!) */}
            <div className="absolute inset-x-[72px] top-[1032px] rounded-[24px] border border-[#2A2D34] bg-[#181A1F] px-[44px] pb-[44px] pt-[36px]">
              <div className="mb-[28px] flex items-baseline justify-between">
                <span className="font-thai text-[24px] font-semibold text-[#F4F4F5]">ติดตามข่าวสารและเพจสาขา</span>
                <span className="font-mono-badge text-[18px] text-[#A1A1AA]">CS MJU</span>
              </div>
              <div className="grid grid-cols-3 gap-[36px]">
                {QRS.map((q) => (
                  <div key={q.slug} className="flex flex-col items-center">
                    <div className="flex h-[264px] w-full items-center justify-center rounded-[14px] border border-[#2F333B] bg-[#111214]">
                      <QrImage slug={q.slug} size={226} variant="light" />
                    </div>
                    <div className="font-display mt-[16px] text-[24px] font-bold leading-tight text-white">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[4px] text-[19px] leading-tight text-[#A1A1AA]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer with White Monochrome Seals directly on dark surface */}
            <div className="absolute inset-x-[84px] bottom-[68px] flex items-center justify-between gap-[24px]">
              <SealsRow size={44} mono="white" />
              <div className="font-thai whitespace-nowrap text-right text-[20px] font-medium text-[#D4D4D8]">
                {ORG_FOOTER}
              </div>
            </div>
            <div
              className="absolute inset-x-0 bottom-0 h-[14px]"
              style={{ backgroundColor: isStudioDark ? '#F4F4F5' : meta.colorHex }}
            />
          </>
        )}

        {/* ================= 06 ARCHIVAL GRID (Warm Paper Swiss Grid — Real '25' Block, Clear Punch Slot, Proportional QR Cells!) ================= */}
        {design === 'swissgrid' && (
          <>
            {/* Inner Paper Cells */}
            <div className="absolute left-[50px] top-[524px] h-[494px] w-[1140px] bg-white" />
            <div className="absolute left-[50px] top-[1018px] h-[68px] w-[1140px] bg-[#E5E0D5]" />
            <div className="absolute left-[50px] top-[1086px] h-[438px] w-[1140px] bg-white" />

            {/* Meaningful '25TH' Edition Accent Block (replaces meaningless hardcoded '01') */}
            <div
              className="absolute left-[50px] top-[214px] flex h-[310px] w-[310px] flex-col items-center justify-center"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div className="font-display text-[146px] font-bold leading-none" style={{ color: meta.textHex }}>
                25
              </div>
              <div
                className="font-display mt-[10px] text-[22px] font-bold tracking-[0.22em]"
                style={{ color: meta.subTextHex }}
              >
                STAFF
              </div>
            </div>

            {/* Crisp Editorial Grid Rules (top border drops cleanly below lanyard hole!) */}
            <div className="pointer-events-none absolute left-[48px] top-[106px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1674px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[106px] h-[1570px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[1190px] top-[106px] h-[1570px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[212px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[524px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1018px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1086px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1524px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[870px] top-[106px] h-[108px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[360px] top-[212px] h-[314px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[429px] top-[1086px] h-[438px] w-[2px] bg-[#D6D3D1]" />
            <div className="pointer-events-none absolute left-[809px] top-[1086px] h-[438px] w-[2px] bg-[#D6D3D1]" />

            {/* Header Row */}
            <img
              key="b6-black"
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="absolute left-[82px] top-[134px] h-[50px] w-auto object-contain"
            />
            <div className="absolute left-[872px] top-[108px] flex h-[104px] w-[318px] items-center justify-center">
              <span className="font-thai text-[23px] font-semibold text-[#18181B]">{CAMP_DATE}</span>
            </div>

            {/* Department Cell (filled with real subEN metadata) */}
            <div className="absolute left-[402px] right-[82px] top-[214px] flex h-[310px] flex-col justify-center">
              <div className="flex items-center justify-between">
                <span className="font-thai text-[23px] font-medium text-[#71717A]">ฝ่าย</span>
                <span className="font-mono-badge text-[18px] font-bold text-[#71717A]">COMCAMP 25TH</span>
              </div>
              <div
                className={`mt-[8px] font-bold leading-none text-[#111111] ${meta.titleFont === 'display' ? 'font-display text-[130px]' : 'font-thai text-[104px]'}`}
              >
                {roleShortTitle}
              </div>
              <div className="font-display mt-[18px] text-[22px] font-bold tracking-[0.10em] text-[#52525B]">
                {meta.subEN}
              </div>
            </div>

            {/* Nickname Cell */}
            <div className="absolute left-[50px] top-[524px] flex h-[494px] w-[1140px] flex-col items-center justify-center px-[44px]">
              <div className="font-thai text-[23px] font-medium tracking-[0.04em] text-[#71717A]">
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[10px] w-full overflow-visible whitespace-nowrap pb-[18px] pt-[18px] text-center font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 266),
                  color: isPlaceholderNick ? '#A1A1AA' : '#111111',
                }}
              >
                {displayNick}
              </div>
              <div className="font-thai mt-[18px] text-[21px] font-medium text-[#52525B]">
                {ORG_SHORT}
              </div>
            </div>

            {/* Section Strip */}
            <div className="absolute left-[82px] right-[82px] top-[1018px] flex h-[68px] items-center justify-between">
              <span className="font-thai text-[23px] font-bold text-[#18181B]">ติดตามข่าวสารและเพจสาขา</span>
              <span className="font-display text-[19px] font-bold tracking-[0.08em] text-[#52525B]">CS MJU • 2027</span>
            </div>

            {/* Tight, Proportional 3-Column QR Cells */}
            <div className="absolute left-[50px] top-[1086px] grid h-[438px] w-[1140px] grid-cols-3">
              {QRS.map((q) => (
                <div key={q.slug} className="flex flex-col items-center justify-center px-[24px]">
                  <QrImage slug={q.slug} size={252} variant="dark" />
                  <div className="font-display mt-[20px] text-[25px] font-bold leading-tight text-[#111111]">
                    {q.title}
                  </div>
                  <div className="font-thai mt-[4px] text-[20px] leading-tight text-[#52525B]">
                    {q.sub}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Cell */}
            <div className="absolute left-[82px] right-[82px] top-[1524px] flex h-[150px] items-center justify-between gap-[24px]">
              <SealsRow size={48} />
              <div className="font-thai whitespace-nowrap text-right text-[20px] font-medium text-[#18181B]">
                {ORG_FOOTER}
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-[24px]" style={{ backgroundColor: meta.colorHex }} />
          </>
        )}

        {/* ================= 07 MONO TECH (Clean Modern Dev Conference Badge — ZERO AI Cyber/Glow/Chamfer Clichés!) ================= */}
        {design === 'techid' && (
          <>
            {/* Subtle Precision Dot Grid */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: 'radial-gradient(rgba(148,163,184,0.16) 1.6px, transparent 1.6px)',
                backgroundSize: '36px 36px',
              }}
            />

            {/* Top Color Tab Accent */}
            <div className="absolute inset-x-0 top-0 h-[16px]" style={{ backgroundColor: monoTechAccent }} />

            {/* Clean Architectural Outer Hairline */}
            <div className="pointer-events-none absolute inset-x-[60px] bottom-[60px] top-[98px] rounded-[20px] border border-[#24324B]" />

            {/* Header */}
            <div className="absolute inset-x-[100px] top-[138px] flex items-center justify-between">
              <img key="b7-white" src="/assets/logo-white.png" alt="COMCAMP 25TH" className="h-[46px] w-auto object-contain" />
              <div className="font-mono-badge text-[20px] font-medium text-[#94A3B8]">
                {CAMP_DATE}
              </div>
            </div>

            <div className="absolute inset-x-[100px] top-[218px] h-[1px] bg-[#24324B]" />

            {/* Left-Bordered Clean Role Block (no chamfered sci-fi box!) */}
            <div
              className="absolute inset-x-[100px] top-[256px] flex items-end justify-between border-l-[8px] py-[10px] pl-[36px]"
              style={{ borderColor: monoTechAccent }}
            >
              <div>
                <div className="font-thai text-[23px] font-medium text-[#94A3B8]">ฝ่าย</div>
                <div
                  className={`mt-[8px] font-bold leading-none text-white ${meta.titleFont === 'display' ? 'font-display text-[128px]' : 'font-prompt text-[104px]'}`}
                >
                  {roleShortTitle}
                </div>
              </div>
              <div className="pb-[8px] text-right">
                <div className="font-mono-badge text-[20px] font-bold" style={{ color: monoTechAccent }}>
                  COMCAMP 25TH
                </div>
                <div className="font-mono-badge mt-[6px] text-[17px] text-[#94A3B8]">
                  {meta.subShortEN}
                </div>
              </div>
            </div>

            <div className="absolute inset-x-[100px] top-[474px] h-[1px] bg-[#24324B]" />

            {/* Open High-Contrast Dark Canvas for Nickname (No Nested Card Box!) */}
            <div className="absolute inset-x-[100px] top-[474px] flex h-[544px] flex-col items-center justify-center">
              {/* Crisp subtle registration ticks */}
              <div className="pointer-events-none absolute left-0 top-[28px] h-[14px] w-[14px] border-l-[2px] border-t-[2px] border-[#334155]" />
              <div className="pointer-events-none absolute right-0 top-[28px] h-[14px] w-[14px] border-r-[2px] border-t-[2px] border-[#334155]" />
              <div className="pointer-events-none absolute bottom-[28px] left-0 h-[14px] w-[14px] border-b-[2px] border-l-[2px] border-[#334155]" />
              <div className="pointer-events-none absolute bottom-[28px] right-0 h-[14px] w-[14px] border-b-[2px] border-r-[2px] border-[#334155]" />

              <div className="font-mono-badge text-[21px] font-medium tracking-[0.08em] text-[#94A3B8]">
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[12px] w-full overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[18px] text-center font-bold leading-[1.35]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 268),
                  color: isPlaceholderNick ? '#94A3B8' : '#FFFFFF',
                }}
              >
                {displayNick}
              </div>
              <div className="mt-[22px] h-[3px] w-[120px]" style={{ backgroundColor: monoTechAccent }} />
              <div className="font-thai mt-[20px] text-[22px] font-medium text-[#CBD5E1]">
                {ORG_SHORT}
              </div>
            </div>

            <div className="absolute inset-x-[100px] top-[1018px] h-[1px] bg-[#24324B]" />

            {/* Clean Monospace QR Row */}
            <div className="absolute inset-x-[100px] top-[1056px]">
              <div className="mb-[26px] flex items-center justify-between">
                <span className="font-thai text-[23px] font-semibold text-[#F8FAFC]">ติดตามข่าวสารและเพจสาขา</span>
                <span className="font-mono-badge text-[18px]" style={{ color: monoTechAccent }}>
                  STAFF PASS
                </span>
              </div>
              <div className="grid grid-cols-3 gap-[32px]">
                {QRS.map((q) => (
                  <div
                    key={q.slug}
                    className="flex flex-col items-center rounded-[16px] border border-[#24324B] bg-[#111C30] px-[18px] pb-[22px] pt-[24px]"
                  >
                    <QrImage slug={q.slug} size={222} variant="light" />
                    <div className="font-mono-badge mt-[18px] text-[21px] font-bold leading-tight text-white">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[4px] text-[18px] leading-tight text-[#94A3B8]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer with White Monochrome Seals directly on navy canvas (NO white sticker pill!) */}
            <div className="absolute bottom-[98px] left-[100px] right-[100px] flex items-center justify-between gap-[24px]">
              <SealsRow size={42} mono="white" />
              <div className="font-thai whitespace-nowrap text-right text-[19px] font-medium text-[#CBD5E1]">
                {ORG_FOOTER}
              </div>
            </div>
          </>
        )}

        {/* ================= 08 MAGAZINE (Bold 4-Side Poster Frame + Cover Masthead + Numbered 01/02/03 QR Index) ================= */}
        {design === 'magazine' && (
          <>
            {/* Inner Crisp White Paper Sheet framed by Full-Bleed Accent Border */}
            <div className="absolute inset-[34px] flex flex-col bg-white px-[60px] pb-[50px] pt-[84px]">
              {/* Magazine Masthead */}
              <div className="flex items-center justify-between border-b-[3px] border-[#0F172A] pb-[20px]">
                <img key="b8-black" src="/assets/logo-black.png" alt="COMCAMP 25TH" className="h-[46px] w-auto object-contain" />
                <div className="text-right">
                  <div className="font-display text-[20px] font-bold tracking-[0.14em] text-[#0F172A]">
                    STAFF EDITION
                  </div>
                  <div className="font-thai text-[18px] font-medium text-[#52525B]">{CAMP_DATE}</div>
                </div>
              </div>

              {/* Cover Title Block */}
              <div className="mt-[40px] flex items-end justify-between border-b-[2px] border-[#E4E4E7] pb-[34px]">
                <div>
                  <span
                    className="font-thai inline-block px-[16px] py-[4px] text-[22px] font-bold"
                    style={{ backgroundColor: meta.colorHex, color: meta.textHex }}
                  >
                    ฝ่าย
                  </span>
                  <div
                    className={`mt-[14px] font-bold leading-none text-[#0F172A] ${meta.titleFont === 'display' ? 'font-display text-[134px]' : 'font-prompt text-[108px]'}`}
                  >
                    {roleShortTitle}
                  </div>
                </div>
                <div className="pb-[8px] text-right">
                  <div
                    className="font-display text-[76px] font-bold leading-none"
                    style={{ color: meta.titleColorOnLight }}
                  >
                    25TH
                  </div>
                  <div className="font-display mt-[6px] text-[18px] font-bold tracking-[0.10em] text-[#52525B]">
                    {meta.subShortEN}
                  </div>
                </div>
              </div>

              {/* Editorial Nickname Feature */}
              <div className="flex flex-1 flex-col items-center justify-center">
                <div className="font-thai text-[23px] font-medium tracking-[0.06em] text-[#71717A]">
                  ชื่อเล่น
                </div>
                <div
                  className="font-prompt mt-[10px] w-full overflow-visible whitespace-nowrap px-[12px] pb-[18px] pt-[18px] text-center font-bold leading-[1.34]"
                  style={{
                    fontSize: getNicknameFontPx(displayNick, 266),
                    color: isPlaceholderNick ? '#A1A1AA' : '#0F172A',
                  }}
                >
                  {displayNick}
                </div>
                <div className="font-thai mt-[12px] text-[21px] font-medium text-[#52525B]">
                  {ORG_SHORT}
                </div>
              </div>

              {/* Numbered Editorial QR Index Bar */}
              <div className="border-t-[3px] border-[#0F172A] pt-[28px]">
                <div className="mb-[22px] flex items-baseline justify-between">
                  <span className="font-thai text-[23px] font-bold text-[#0F172A]">ติดตามข่าวสารและเพจสาขา</span>
                  <span className="font-display text-[18px] font-bold tracking-[0.12em] text-[#71717A]">01 — 03</span>
                </div>
                <div className="grid grid-cols-3 gap-[32px]">
                  {QRS.map((q) => (
                    <div key={q.slug} className="flex flex-col">
                      <div className="mb-[10px] flex items-baseline justify-between border-b border-[#D4D4D8] pb-[6px]">
                        <span className="font-display text-[20px] font-bold" style={{ color: meta.titleColorOnLight }}>
                          {q.index}
                        </span>
                        <span className="font-thai text-[18px] text-[#52525B]">{q.sub}</span>
                      </div>
                      <div className="flex justify-center rounded-[10px] bg-[#F8FAFC] p-[18px]">
                        <QrImage slug={q.slug} size={222} variant="dark" />
                      </div>
                      <div className="font-display mt-[12px] text-center text-[23px] font-bold leading-tight text-[#0F172A]">
                        {q.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="mt-[44px] flex items-center justify-between gap-[20px] border-t border-[#E4E4E7] pt-[28px]">
                <SealsRow size={42} />
                <div className="font-thai whitespace-nowrap text-right text-[18px] font-medium text-[#52525B]">
                  {ORG_FOOTER}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= 09 DUAL SPLIT (Asymmetric Hero Left + Full-Height Right QR Dock — ZERO Dead Space!) ================= */}
        {design === 'splitribbon' && (
          <>
            {/* LEFT HERO COLUMN (826px) — Pure Logo, Department, Giant Nickname & Seals */}
            <div className="absolute inset-y-0 left-0 flex w-[826px] flex-col justify-between px-[72px] pb-[72px] pt-[124px]">
              {/* Top Brand + Date */}
              <div>
                <div className="flex items-center justify-between">
                  <img key="b9-black" src="/assets/logo-black.png" alt="COMCAMP 25TH" className="h-[46px] w-auto object-contain" />
                </div>
                <div className="mt-[18px] flex items-center gap-[16px]">
                  <span className="font-thai text-[21px] font-semibold text-[#475569]">{CAMP_DATE}</span>
                  <span className="h-[1px] flex-1 bg-[#CBD5E1]" />
                  <span className="font-display text-[19px] font-bold tracking-[0.14em] text-[#475569]">STAFF</span>
                </div>

                {/* Department Lockup */}
                <div className="mt-[76px]">
                  <div className="flex items-center gap-[12px]">
                    <span className="h-[14px] w-[14px] rounded-full" style={{ backgroundColor: meta.colorHex }} />
                    <span className="font-thai text-[24px] font-semibold text-[#64748B]">ฝ่าย</span>
                  </div>
                  <div
                    className={`mt-[12px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[128px]' : 'font-thai text-[98px]'}`}
                    style={{ color: meta.titleColorOnLight }}
                  >
                    {roleShortTitle}
                  </div>
                  <div className="font-display mt-[16px] text-[21px] font-bold tracking-[0.12em] text-[#64748B]">
                    {meta.subEN}
                  </div>
                </div>
              </div>

              {/* Massive Unobstructed Nickname Centerpiece */}
              <div className="my-auto border-y-[2px] border-[#E2E8F0] py-[78px]">
                <div className="font-thai text-[24px] font-medium text-[#64748B]">ชื่อเล่น</div>
                <div
                  className="font-prompt mt-[14px] w-full overflow-visible whitespace-nowrap pb-[18px] pt-[18px] font-bold leading-[1.35]"
                  style={{
                    fontSize: getNicknameFontPx(displayNick, 250, true),
                    color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
                  }}
                >
                  {displayNick}
                </div>
                <div className="mt-[28px] h-[8px] w-[132px]" style={{ backgroundColor: meta.colorHex }} />
              </div>

              {/* Left Footer */}
              <div>
                <SealsRow size={48} />
                <div className="font-thai mt-[22px] text-[21px] font-medium text-[#475569]">
                  {ORG_FOOTER}
                </div>
              </div>
            </div>

            {/* RIGHT FULL-HEIGHT VERTICAL QR DOCK (414px) — All 3 QRs Stacked Evenly Top-to-Bottom */}
            <div
              className="absolute inset-y-0 right-0 flex w-[414px] flex-col items-center justify-between px-[42px] pb-[68px] pt-[108px]"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div className="w-full text-center">
                <div className="font-display text-[22px] font-bold tracking-[0.14em]" style={{ color: meta.textHex }}>
                  FOLLOW US
                </div>
                <div className="font-thai mt-[6px] text-[22px] font-medium" style={{ color: meta.subTextHex }}>
                  ติดตามข่าวสารและเพจสาขา
                </div>
              </div>

              <div className="flex w-full flex-col gap-[36px]">
                {QRS.map((q) => (
                  <div
                    key={q.slug}
                    className="flex w-full flex-col items-center rounded-[22px] bg-white px-[20px] pb-[20px] pt-[24px]"
                  >
                    <QrImage slug={q.slug} size={236} variant="dark" />
                    <div className="font-display mt-[14px] text-[24px] font-bold leading-tight text-[#0F172A]">
                      {q.title}
                    </div>
                    <div className="font-thai mt-[2px] text-[18px] leading-tight text-[#52525B]">
                      {q.sub}
                    </div>
                  </div>
                ))}
              </div>

              <div className="font-display text-[28px] font-bold tracking-[0.16em]" style={{ color: meta.textHex }}>
                COMCAMP 25TH
              </div>
            </div>
          </>
        )}

        {/* ================= 10 COLLECTOR PASS (Rich Tonal Poster + Open Giant White Name + Wallet-Style White QR Sheet!) ================= */}
        {design === 'collectorcard' && (
          <>
            {/* Rich Architectural Tonal Background (No Blurry Aurora SaaS Blobs!) */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: isStudioDark
                  ? 'linear-gradient(165deg, #1E293B 0%, #0F172A 55%, #090D16 100%)'
                  : meta.lightBanner
                    ? `linear-gradient(165deg, ${lightenHex(meta.colorHex, 0.44)} 0%, ${meta.colorHex} 55%, ${darkenHex(meta.colorHex, 0.90)} 100%)`
                    : `linear-gradient(165deg, ${meta.colorHex} 0%, ${darkenHex(meta.colorHex, 0.42)} 58%, ${darkenHex(meta.colorHex, 0.22)} 100%)`,
              }}
            />

            {/* Giant Cropped Editorial '25TH' Watermark Typography */}
            <div
              className="font-display pointer-events-none absolute right-[-36px] top-[156px] whitespace-nowrap text-[340px] font-bold leading-none tracking-[-0.05em]"
              style={{ color: meta.lightBanner ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.08)' }}
            >
              25
            </div>

            {/* Subtle Top Accent Bar */}
            <div
              className="absolute inset-x-0 top-0 h-[14px]"
              style={{ backgroundColor: isStudioDark ? '#F8FAFC' : meta.lightBanner ? '#0F172A' : meta.accentHex }}
            />

            {/* Top Masthead */}
            <div className="absolute inset-x-[84px] top-[118px] flex items-center justify-between">
              <img key="b10-logo" src={logoSrc} alt="COMCAMP 25TH" className="h-[48px] w-auto object-contain" />
              <div
                className="font-thai text-[22px] font-semibold"
                style={{ color: meta.lightBanner ? meta.subTextHex : 'rgba(255,255,255,0.88)' }}
              >
                {CAMP_DATE}
              </div>
            </div>

            {/* Clean Open Department Title (Zero Glass Boxes!) */}
            <div className="absolute inset-x-[84px] top-[236px]">
              <div
                className="font-thai text-[24px] font-medium"
                style={{ color: meta.lightBanner ? meta.subTextHex : 'rgba(255,255,255,0.82)' }}
              >
                ฝ่าย
              </div>
              <div
                className={`mt-[8px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[134px]' : 'font-prompt text-[110px]'}`}
                style={{ color: meta.lightBanner ? '#0F172A' : '#FFFFFF' }}
              >
                {roleShortTitle}
              </div>
              <div
                className="font-display mt-[16px] text-[22px] font-bold tracking-[0.14em]"
                style={{ color: meta.lightBanner ? meta.subTextHex : 'rgba(255,255,255,0.78)' }}
              >
                {meta.subEN}
              </div>
            </div>

            {/* Giant Open Nickname Stage */}
            <div className="absolute inset-x-[84px] top-[538px] flex h-[438px] flex-col items-center justify-center">
              <div
                className="font-thai text-[24px] font-medium tracking-[0.06em]"
                style={{ color: meta.lightBanner ? meta.subTextHex : 'rgba(255,255,255,0.75)' }}
              >
                ชื่อเล่น
              </div>
              <div
                className="font-prompt mt-[10px] w-full overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[20px] text-center font-bold leading-[1.34]"
                style={{
                  fontSize: getNicknameFontPx(displayNick, 274),
                  color: isPlaceholderNick
                    ? meta.lightBanner
                      ? 'rgba(15,23,42,0.45)'
                      : 'rgba(255,255,255,0.52)'
                    : meta.lightBanner
                      ? '#0F172A'
                      : '#FFFFFF',
                }}
              >
                {displayNick}
              </div>
              <div
                className="mt-[22px] h-[5px] w-[144px] rounded-full"
                style={{ backgroundColor: isStudioDark ? '#FFFFFF' : meta.lightBanner ? '#0F172A' : meta.accentHex }}
              />
            </div>

            {/* Sleek Wallet-Style Solid White Bottom Sheet — Crisp QR Scanning + Natural Color Seals */}
            <div className="absolute inset-x-[56px] bottom-[56px] top-[1024px] flex flex-col justify-between rounded-[32px] bg-white px-[54px] pb-[48px] pt-[44px]">
              <div>
                <div className="mb-[30px] flex items-center justify-between">
                  <span className="font-thai text-[25px] font-bold text-[#0F172A]">ติดตามข่าวสารและเพจสาขา</span>
                  <span
                    className="font-display rounded-full px-[18px] py-[5px] text-[18px] font-bold tracking-[0.08em]"
                    style={{ backgroundColor: isStudioDark ? '#0F172A' : meta.colorHex, color: meta.lightBanner ? '#0F172A' : '#FFFFFF' }}
                  >
                    COMCAMP 25TH
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-[38px]">
                  {QRS.map((q) => (
                    <div key={q.slug} className="flex flex-col items-center">
                      <div className="flex h-[268px] w-full items-center justify-center rounded-[20px] bg-[#F8FAFC] ring-1 ring-[#E2E8F0]">
                        <QrImage slug={q.slug} size={228} variant="dark" />
                      </div>
                      <div className="font-display mt-[16px] text-[24px] font-bold leading-tight text-[#0F172A]">
                        {q.title}
                      </div>
                      <div className="font-thai mt-[4px] text-[19px] leading-tight text-[#64748B]">
                        {q.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-[24px] border-t-[2px] border-[#F1F5F9] pt-[30px]">
                <SealsRow size={46} />
                <div className="font-thai whitespace-nowrap text-right text-[20px] font-medium text-[#475569]">
                  {ORG_FOOTER}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Optional centered lanyard punch slot guide */}
        {showPunchGuide && (
          <div
            className={`pointer-events-none absolute left-[525px] top-[38px] h-[26px] w-[190px] rounded-full border-[2px] ${
              isDarkPunchSlot
                ? 'border-white/35 bg-black/50'
                : 'border-[#A1A1AA] bg-white/95'
            }`}
          />
        )}
      </div>
    </div>
  )
}
