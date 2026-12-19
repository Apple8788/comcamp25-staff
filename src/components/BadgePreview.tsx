import { useEffect, useRef, useState, type RefObject } from 'react'
import { getRoleMeta } from '../data/roles'
import type { BadgeDesignId } from '../types'
import { RoleEmblem } from './RoleEmblem'

export interface BadgePreviewProps {
  design: BadgeDesignId
  role: string
  fullName: string
  year: string
  nickname: string
  showPunchGuide?: boolean
  flat?: boolean
  fixedScale?: number
  canvasRef?: RefObject<HTMLDivElement | null>
}

// Deterministic crisp decorative barcode bars (matches Photoshop stub feel)
const BAR_WIDTHS = [3, 2, 5, 2, 2, 4, 3, 2, 5, 3, 2, 2, 4, 2, 5, 2, 3, 4, 2, 3, 5, 2, 2, 4, 3, 2, 5, 2, 3]

function MiniBarcode({ width = 212, height = 44, color = '#475569' }: { width?: number; height?: number; color?: string }) {
  let x = 0
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {BAR_WIDTHS.map((w, i) => {
        const cur = x
        x += w + (i % 3 === 0 ? 3 : 2)
        if (cur + w > width) return null
        return <rect key={i} x={cur} y={0} width={w} height={height} fill={color} opacity={0.82} />
      })}
    </svg>
  )
}

function InstMiniSeals() {
  return (
    <div className="flex items-center gap-[18px]">
      <img src="/assets/seal-maejo.png" alt="Maejo University" className="h-[46px] w-auto object-contain" />
      <img src="/assets/seal-csmju.png" alt="CS MJU" className="h-[42px] w-auto object-contain" />
      <img src="/assets/seal-studio.png" alt="CSMJU Studio" className="h-[46px] w-auto object-contain" />
    </div>
  )
}

function QrItem({
  src,
  title,
  sub,
  size,
  bracketColor,
  borderColor,
  bracketMode,
}: {
  src: string
  title: string
  sub: string
  size: number
  bracketColor?: string
  borderColor?: string
  bracketMode?: 'lbracket' | 'solid' | 'plain'
}) {
  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex items-center justify-center bg-white"
        style={{
          width: size,
          height: size,
          borderRadius: bracketMode === 'solid' ? 10 : 4,
          border:
            bracketMode === 'solid'
              ? `3px solid ${borderColor || '#cbd5e1'}`
              : bracketMode === 'plain'
                ? '2px solid #cbd5e1'
                : 'none',
        }}
      >
        {bracketMode === 'lbracket' && (
          <>
            <span className="absolute -left-[10px] -top-[10px] h-[24px] w-[24px] border-l-[4px] border-t-[4px]" style={{ borderColor: bracketColor }} />
            <span className="absolute -right-[10px] -top-[10px] h-[24px] w-[24px] border-r-[4px] border-t-[4px]" style={{ borderColor: bracketColor }} />
            <span className="absolute -bottom-[10px] -left-[10px] h-[24px] w-[24px] border-b-[4px] border-l-[4px]" style={{ borderColor: bracketColor }} />
            <span className="absolute -bottom-[10px] -right-[10px] h-[24px] w-[24px] border-b-[4px] border-r-[4px]" style={{ borderColor: bracketColor }} />
          </>
        )}
        <img
          src={src}
          alt={title}
          className="h-[calc(100%-6px)] w-[calc(100%-6px)] object-contain"
          draggable={false}
        />
      </div>
      <div className="font-thai mt-[28px] text-[22px] font-semibold leading-tight text-slate-900">{title}</div>
      <div className="font-thai mt-[6px] text-[18px] leading-tight text-slate-500">{sub}</div>
    </div>
  )
}

function getNicknameFontPx(nick: string, base: number): number {
  const len = [...nick.trim()].length
  if (len <= 6) return base
  if (len <= 9) return Math.round(base * 0.84)
  if (len <= 13) return Math.round(base * 0.68)
  return Math.round(base * 0.56)
}

export function BadgePreview({
  design,
  role,
  fullName,
  year,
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
  const displayName = fullName.trim() || 'นาย/นางสาว ชื่อจริง นามสกุล'
  const displayYear = year && year !== '?' ? `สาขาวิชาวิทยาการคอมพิวเตอร์  •  ชั้นปีที่ ${year}` : 'สาขาวิชาวิทยาการคอมพิวเตอร์'
  const logoSrc = meta.lightBanner ? '/assets/logo-black.png' : '/assets/logo-white.png'

  const isStudioDark = meta.colorHex === '#09090B'
  const darkRuleAccent = isStudioDark ? '#E4E4E7' : meta.colorHex
  const darkBlockBg = isStudioDark ? '#18181B' : meta.colorHex
  const darkBlockBorder = isStudioDark ? '#52525B' : 'transparent'
  const darkBlockText = isStudioDark ? '#FFFFFF' : meta.textHex
  const darkBlockSub = isStudioDark ? '#D4D4D8' : meta.subTextHex

  return (
    <div
      ref={wrapRef}
      className={
        flat
          ? 'relative overflow-hidden bg-white'
          : 'relative w-full overflow-hidden rounded-lg bg-white shadow-[0_10px_30px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/80'
      }
      style={
        flat && typeof fixedScale === 'number'
          ? { width: 1240 * fixedScale, height: 1754 * fixedScale }
          : { aspectRatio: '1240 / 1754' }
      }
    >
      {/* Fixed 1240x1754 internal coordinate canvas (exact 1/4 A4 @ 300 ppi Photoshop parity) */}
      <div
        ref={canvasRef}
        className="font-thai origin-top-left select-none"
        style={{
          width: 1240,
          height: 1754,
          transform: scale === 1 ? 'none' : `scale(${scale})`,
          background:
            design === 'nightpass'
              ? '#111317'
              : design === 'swissgrid'
                ? '#EFECE6'
                : design === 'altticket'
                  ? '#FAF9F6'
                  : design === 'cleanbold'
                    ? '#FFFFFF'
                    : '#F7F8FA',
          position: 'absolute',
          left: 0,
          top: 0,
          overflow: 'hidden',
        }}
      >
        {/* ================= DESIGN 1: BASIC (v2 A6) ================= */}
        {design === 'basic' && (
          <>
            <div
              className="absolute inset-x-0 top-0"
              style={{ height: 520, backgroundColor: meta.colorHex }}
            >
              {/* Subtle top-right halftone accent */}
              <div
                className="pointer-events-none absolute right-0 top-0 h-[440px] w-[420px] opacity-20"
                style={{
                  backgroundImage: `radial-gradient(${meta.lightBanner ? '#0f172a' : '#ffffff'} 3px, transparent 3px)`,
                  backgroundSize: '20px 20px',
                  maskImage: 'linear-gradient(225deg, black 10%, transparent 72%)',
                  WebkitMaskImage: 'linear-gradient(225deg, black 10%, transparent 72%)',
                }}
              />
              <img
                key={meta.lightBanner ? 'basic-logo-black' : 'basic-logo-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[86px] top-[134px] h-[56px] w-auto object-contain"
              />
              <div className="font-display absolute right-[86px] top-[132px] text-right text-[26px] font-bold tracking-[0.06em]" style={{ color: meta.textHex }}>
                STAFF PASS
              </div>
              <div className="font-display absolute right-[86px] top-[170px] text-right text-[18px] font-semibold tracking-[0.04em]" style={{ color: meta.subTextHex }}>
                CS • MAEJO UNIVERSITY
              </div>
              <div className="font-thai absolute left-[88px] top-[256px] text-[22px] font-semibold" style={{ color: meta.subTextHex }}>
                ฝ่าย • DIVISION {meta.num}
              </div>
              <div
                className={`absolute left-[84px] top-[292px] leading-none font-bold ${meta.titleFont === 'display' ? 'font-display text-[130px]' : 'font-thai text-[112px]'}`}
                style={{ color: meta.textHex }}
              >
                {meta.titleText}
              </div>
              <div className="font-display absolute left-[88px] top-[446px] text-[23px] font-semibold tracking-[0.05em]" style={{ color: meta.subTextHex }}>
                {meta.subEN}
              </div>
            </div>

            <div className="absolute left-0 top-[520px] h-[1174px] w-[22px]" style={{ backgroundColor: meta.colorHex }} />

            <div className="font-thai absolute left-[88px] top-[580px] text-[22px] font-medium text-slate-500">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute left-[82px] top-[636px] max-w-[1070px] truncate font-bold leading-[1.22]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 168),
                color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
              }}
            >
              {displayNick}
            </div>
            <div className="absolute left-[88px] top-[862px] h-[2px] w-[1064px] bg-slate-300" />
            <div className="font-thai absolute left-[88px] top-[898px] max-w-[1060px] truncate text-[46px] font-semibold text-slate-900">
              {displayName}
            </div>
            <div className="font-thai absolute left-[88px] top-[968px] text-[31px] text-slate-600">{displayYear}</div>
            <div className="font-thai absolute left-[88px] top-[1024px] text-[28px] font-medium text-slate-500">
              ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
            </div>

            <div className="absolute left-[88px] top-[1138px] h-[2px] w-[1064px] bg-slate-300" />
            <div className="font-thai absolute left-[88px] top-[1176px] text-[26px] font-semibold text-slate-700">
              สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
            </div>
            <div className="absolute inset-x-[124px] top-[1246px] flex justify-between">
              <QrItem src="/assets/qr-1.png" title="เพจ Comcamp" sub="FB : Comcamp" size={220} bracketMode="plain" />
              <QrItem src="/assets/qr-2.png" title="เพจชมรมคอมฯ" sub="FB : CSMJU COMCLUB" size={220} bracketMode="plain" />
              <QrItem src="/assets/qr-3.png" title="เพจสาขา CS MJU" sub="ติดต่อ / ข้อมูลสาขา" size={220} bracketMode="plain" />
            </div>

            <div
              className="font-display absolute inset-x-0 bottom-0 flex h-[60px] items-center justify-center text-[18px] font-bold tracking-[0.08em]"
              style={{ backgroundColor: meta.colorHex, color: meta.textHex }}
            >
              COMCAMP 25TH • COMPUTER SCIENCE MAEJO UNIVERSITY
            </div>
          </>
        )}

        {/* ================= DESIGN 2: RICH (v3 Angled Header) ================= */}
        {design === 'rich' && (
          <>
            {/* Angled header */}
            <div
              className="absolute inset-x-0 top-0"
              style={{
                height: 584,
                backgroundColor: meta.accentHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 508px, 0 584px)',
              }}
            />
            <div
              className="absolute inset-x-0 top-0 overflow-hidden"
              style={{
                height: 566,
                backgroundColor: meta.colorHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 490px, 0 566px)',
              }}
            >
              {/* Soft diagonal graphic slashes */}
              <div
                className="pointer-events-none absolute top-0 h-[566px] w-[110px]"
                style={{
                  left: 745,
                  transform: 'skewX(-19deg)',
                  backgroundColor: meta.lightBanner ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)',
                }}
              />
              <div
                className="pointer-events-none absolute top-0 h-[566px] w-[46px]"
                style={{
                  left: 878,
                  transform: 'skewX(-19deg)',
                  backgroundColor: meta.lightBanner ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)',
                }}
              />
              {/* Soft right halftone */}
              <div
                className="pointer-events-none absolute right-0 top-0 h-[470px] w-[430px] opacity-20"
                style={{
                  backgroundImage: `radial-gradient(${meta.lightBanner ? '#0f172a' : '#ffffff'} 3.2px, transparent 3.2px)`,
                  backgroundSize: '22px 22px',
                  maskImage: 'linear-gradient(225deg, black 8%, transparent 72%)',
                  WebkitMaskImage: 'linear-gradient(225deg, black 8%, transparent 72%)',
                }}
              />
              <img
                key={meta.lightBanner ? 'rich-logo-black' : 'rich-logo-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[86px] top-[138px] h-[56px] w-auto object-contain"
              />
              <div className="font-display absolute right-[86px] top-[128px] text-right text-[26px] font-bold tracking-[0.06em]" style={{ color: meta.textHex }}>
                STAFF PASS
              </div>
              <div className="font-display absolute right-[86px] top-[166px] text-right text-[18px] font-semibold tracking-[0.04em]" style={{ color: meta.subTextHex }}>
                CS • MAEJO UNIVERSITY
              </div>
              <div className="font-thai absolute left-[88px] top-[256px] text-[22px] font-semibold" style={{ color: meta.subTextHex }}>
                ฝ่าย • DIVISION {meta.num}
              </div>
              <div
                className={`absolute left-[84px] top-[296px] leading-none font-bold ${meta.titleFont === 'display' ? 'font-display text-[124px]' : 'font-thai text-[108px]'}`}
                style={{ color: meta.textHex }}
              >
                {meta.titleText}
              </div>
              <div className="font-display absolute left-[88px] top-[448px] text-[22px] font-semibold tracking-[0.05em]" style={{ color: meta.subTextHex }}>
                {meta.subEN}
              </div>
              <div className="absolute left-[932px] top-[236px]">
                <RoleEmblem
                  kind={meta.emblemKind}
                  size={212}
                  color={meta.lightBanner ? 'rgba(15,23,42,0.22)' : 'rgba(255,255,255,0.28)'}
                />
              </div>
            </div>

            <div className="absolute left-0 top-[566px] h-[1128px] w-[20px]" style={{ backgroundColor: meta.colorHex }} />

            {/* Subtle 25 watermark strictly above baseline (no stray diamond!) */}
            <div
              className="font-display pointer-events-none absolute left-[796px] top-[520px] h-[314px] overflow-hidden text-[300px] font-bold leading-none"
              style={{ color: meta.colorHex, opacity: meta.colorHex === '#111827' ? 0.045 : 0.065 }}
            >
              25
            </div>

            <div className="font-thai absolute left-[88px] top-[598px] text-[21px] font-medium text-slate-500">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute left-[82px] top-[642px] max-w-[1060px] truncate font-bold leading-[1.22]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 158),
                color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
              }}
            >
              {displayNick}
            </div>
            <div className="absolute left-[88px] top-[836px] flex w-[1064px] items-center">
              <div className="h-[6px] w-[140px]" style={{ backgroundColor: meta.colorHex }} />
              <div className="h-[2px] flex-1 bg-slate-300" />
            </div>

            <div className="font-thai absolute left-[88px] top-[874px] max-w-[820px] truncate text-[43px] font-semibold text-slate-900">
              {displayName}
            </div>
            <div className="font-thai absolute left-[88px] top-[938px] text-[28px] text-slate-600">{displayYear}</div>
            <div className="font-thai absolute left-[88px] top-[992px] text-[26px] font-medium text-slate-500">
              ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
            </div>

            <div className="absolute left-[936px] top-[964px] flex flex-col items-end">
              <MiniBarcode width={212} height={44} />
              <div className="font-mono-badge mt-[12px] text-[17px] font-bold tracking-[0.04em] text-slate-500">
                NO. 25-{meta.num}
              </div>
            </div>

            <div className="absolute left-[88px] top-[1106px] flex w-[1064px] items-center">
              <div className="h-[3px] w-[56px] bg-slate-500" />
              <div className="h-[2px] flex-1 bg-slate-300" />
              <div className="h-[3px] w-[56px] bg-slate-500" />
            </div>

            <div className="font-thai absolute left-[88px] top-[1142px] text-[24px] font-semibold text-slate-700">
              สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
            </div>
            <div className="absolute inset-x-[128px] top-[1222px] flex justify-between">
              <QrItem src="/assets/qr-1.png" title="เพจ Comcamp" sub="FB : Comcamp" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
              <QrItem src="/assets/qr-2.png" title="เพจชมรมคอมฯ" sub="FB : CSMJU COMCLUB" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
              <QrItem src="/assets/qr-3.png" title="เพจสาขา CS MJU" sub="ติดต่อ / ข้อมูลสาขา" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
            </div>

            <div className="absolute inset-x-[88px] top-[1590px] flex items-center justify-between">
              <InstMiniSeals />
              <div className="font-thai text-[19px] font-medium text-slate-500">คณะวิทยาศาสตร์ มหาวิทยาลัยแม่โจ้</div>
            </div>

            <div
              className="absolute inset-x-0 bottom-0"
              style={{
                height: 84,
                backgroundColor: meta.accentHex,
                clipPath: 'polygon(0 24px, 100% 0, 100% 100%, 0 100%)',
              }}
            />
            <div
              className="font-display absolute inset-x-0 bottom-0 flex items-center justify-center pb-[10px] text-[18px] font-bold tracking-[0.08em]"
              style={{
                height: 76,
                backgroundColor: meta.colorHex,
                color: meta.textHex,
                clipPath: 'polygon(0 24px, 100% 0, 100% 100%, 0 100%)',
              }}
            >
              COMCAMP 25TH • COMPUTER SCIENCE MAEJO UNIVERSITY
            </div>
          </>
        )}

        {/* ================= DESIGN 3: ALT TICKET (v4 Vertical Spine) ================= */}
        {design === 'altticket' && (
          <>
            {/* Left vertical full-height color spine */}
            <div className="absolute inset-y-0 left-0 w-[286px] overflow-hidden" style={{ backgroundColor: meta.colorHex }}>
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-[380px] opacity-20"
                style={{
                  backgroundImage: `radial-gradient(${meta.lightBanner ? '#0f172a' : '#ffffff'} 3px, transparent 3px)`,
                  backgroundSize: '22px 22px',
                  maskImage: 'linear-gradient(180deg, black 5%, transparent 90%)',
                  WebkitMaskImage: 'linear-gradient(180deg, black 5%, transparent 90%)',
                }}
              />
              <div
                className="pointer-events-none absolute left-0 top-[1180px] h-[54px] w-[360px]"
                style={{
                  transform: 'rotate(-24deg)',
                  backgroundColor: meta.lightBanner ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)',
                }}
              />
              <div className="font-display absolute left-[48px] top-[86px] text-[22px] font-bold" style={{ color: meta.subTextHex }}>
                DIV.
              </div>
              <div className="font-display absolute left-[46px] top-[112px] text-[84px] font-bold leading-none" style={{ color: meta.textHex }}>
                {meta.num}
              </div>
              <div className="absolute left-[48px] top-[218px] h-[3px] w-[190px]" style={{ backgroundColor: meta.subTextHex, opacity: 0.7 }} />

              <div className="absolute inset-x-0 top-[790px] flex -translate-y-1/2 items-center justify-center">
                <div
                  className={`whitespace-nowrap font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[104px]' : 'font-thai text-[110px]'}`}
                  style={{ color: meta.textHex, transform: 'rotate(-90deg)' }}
                >
                  {meta.spineText}
                </div>
              </div>

              <div className="absolute left-1/2 top-[1480px] -translate-x-1/2">
                <RoleEmblem kind={meta.emblemKind} size={136} color={meta.textHex} />
              </div>
              <div className="font-display absolute inset-x-0 top-[1638px] text-center text-[22px] font-bold" style={{ color: meta.subTextHex }}>
                COMCAMP 25TH
              </div>
            </div>

            {/* Matching thin bottom bar across right ticket body */}
            <div className="absolute bottom-0 left-[286px] right-0 h-[18px]" style={{ backgroundColor: meta.colorHex }} />

            {/* Top right brand header */}
            <img src="/assets/logo-black.png" alt="COMCAMP 25TH" className="absolute left-[344px] top-[146px] h-[54px] w-auto object-contain" />
            <div className="font-display absolute left-[344px] top-[208px] text-[16px] font-semibold tracking-[0.04em] text-slate-500">
              COMPUTER SCIENCE • MAEJO UNIVERSITY
            </div>
            <div className="absolute left-[1072px] top-[126px] h-[8px] w-[88px]" style={{ backgroundColor: meta.colorHex }} />
            <div className="font-display absolute right-[80px] top-[148px] text-[26px] font-bold tracking-[0.06em] text-slate-900">
              STAFF PASS
            </div>
            <div className="font-mono-badge absolute right-[80px] top-[192px] text-[18px] font-bold text-slate-500">
              NO. 25-{meta.num}
            </div>
            <div className="absolute left-[344px] top-[246px] h-[2px] w-[816px] bg-slate-300/80" />

            {/* Role header + Nickname */}
            <div className="font-thai absolute left-[344px] top-[308px] text-[44px] font-bold" style={{ color: meta.titleColorOnLight }}>
              {meta.headerTH}
            </div>
            <div className="font-display absolute left-[344px] top-[374px] text-[19px] font-bold tracking-[0.06em] text-slate-500">
              {meta.subShortEN}
            </div>

            {/* Subtle 25 watermark (zero stray diamond!) */}
            <div
              className="font-display pointer-events-none absolute left-[848px] top-[360px] text-[260px] font-bold leading-none"
              style={{ color: meta.colorHex, opacity: meta.colorHex === '#111827' ? 0.045 : 0.06 }}
            >
              25
            </div>

            <div className="font-thai absolute left-[344px] top-[476px] text-[20px] font-medium text-slate-500">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute left-[340px] top-[522px] max-w-[820px] truncate font-bold leading-[1.22]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 158),
                color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
              }}
            >
              {displayNick}
            </div>
            <div className="absolute left-[344px] top-[730px] flex w-[816px] items-center">
              <div className="h-[6px] w-[120px]" style={{ backgroundColor: meta.colorHex }} />
              <div className="h-[2px] flex-1 bg-slate-300" />
            </div>

            <div className="font-thai absolute left-[344px] top-[778px] max-w-[816px] truncate text-[41px] font-semibold text-slate-900">
              {displayName}
            </div>
            <div className="font-thai absolute left-[344px] top-[848px] text-[27px] text-slate-600">{displayYear}</div>
            <div className="font-thai absolute left-[344px] top-[904px] text-[25px] font-medium text-slate-500">
              ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
            </div>

            <div className="font-mono-badge absolute left-[344px] top-[1036px] text-[16px] font-bold tracking-[0.05em] text-slate-500">
              STAFF PASS • MJU
            </div>
            <div className="absolute left-[928px] top-[1022px]">
              <MiniBarcode width={232} height={44} />
            </div>

            {/* Perforated dashed tear-line & die-cut notches */}
            <div className="absolute left-[316px] right-[18px] top-[1140px] border-t-[3px] border-dashed border-slate-400/70" />
            <div className="absolute left-[264px] top-[1120px] h-[44px] w-[44px] rounded-full bg-slate-200" />
            <div className="absolute right-[-22px] top-[1120px] h-[44px] w-[44px] rounded-full bg-slate-200" />

            <div className="font-thai absolute left-[344px] top-[1188px] text-[23px] font-semibold text-slate-700">
              สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
            </div>
            <div className="absolute left-[344px] top-[1262px] flex w-[816px] justify-between">
              <QrItem src="/assets/qr-1.png" title="เพจ Comcamp" sub="FB : Comcamp" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
              <QrItem src="/assets/qr-2.png" title="เพจชมรมคอมฯ" sub="FB : CSMJU COMCLUB" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
              <QrItem src="/assets/qr-3.png" title="เพจสาขา CS MJU" sub="ติดต่อ / ข้อมูลสาขา" size={204} bracketMode="lbracket" bracketColor={meta.colorHex} />
            </div>

            <div className="absolute left-[344px] right-[80px] top-[1614px] flex items-center justify-between">
              <InstMiniSeals />
              <div className="font-thai text-[18px] font-medium text-slate-500">คณะวิทยาศาสตร์ มหาวิทยาลัยแม่โจ้</div>
            </div>
          </>
        )}

        {/* ================= DESIGN 4: CLEAN BOLD (v5 4-Sided Border) ================= */}
        {design === 'cleanbold' && (
          <>
            {/* 4-sided thick solid role border */}
            <div className="pointer-events-none absolute inset-0" style={{ border: `24px solid ${meta.colorHex}` }} />

            <img src="/assets/logo-black.png" alt="COMCAMP 25TH" className="absolute left-[76px] top-[142px] h-[56px] w-auto object-contain" />
            <div className="font-display absolute right-[76px] top-[132px] text-right text-[26px] font-bold tracking-[0.06em]" style={{ color: meta.titleColorOnLight }}>
              STAFF PASS • {meta.num}
            </div>
            <div className="font-display absolute right-[76px] top-[174px] text-right text-[16px] font-semibold tracking-[0.04em] text-slate-500">
              COMPUTER SCIENCE • MAEJO UNIVERSITY
            </div>
            <div className="absolute left-[76px] top-[236px] h-[3px] w-[1088px] bg-slate-900" />

            {/* Flat inset role band */}
            <div
              className="absolute left-[76px] top-[274px] flex h-[230px] w-[1088px] items-center justify-between rounded-[14px] px-[44px]"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div>
                <div className="font-thai text-[20px] font-semibold" style={{ color: meta.subTextHex }}>
                  ฝ่าย • DIVISION {meta.num}
                </div>
                <div
                  className={`mt-[4px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[120px]' : 'font-thai text-[104px]'}`}
                  style={{ color: meta.textHex }}
                >
                  {meta.titleText}
                </div>
                <div className="font-display mt-[8px] text-[20px] font-semibold tracking-[0.06em]" style={{ color: meta.subTextHex }}>
                  {meta.subEN}
                </div>
              </div>
              <div className="flex items-center">
                <div
                  className="mr-[48px] h-[150px] w-[3px]"
                  style={{ backgroundColor: meta.lightBanner ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.24)' }}
                />
                <RoleEmblem kind={meta.emblemKind} size={152} color={meta.textHex} />
              </div>
            </div>

            <div className="font-thai absolute left-[76px] top-[572px] text-[21px] font-medium text-slate-500">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute left-[72px] top-[614px] max-w-[1090px] truncate font-bold leading-[1.22]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 174),
                color: isPlaceholderNick ? '#94A3B8' : '#0F172A',
              }}
            >
              {displayNick}
            </div>
            <div className="absolute left-[76px] top-[836px] flex w-[1088px] items-center">
              <div className="h-[6px] w-[164px]" style={{ backgroundColor: meta.colorHex }} />
              <div className="h-[2px] flex-1 bg-slate-300" />
            </div>

            <div className="font-thai absolute left-[76px] top-[876px] max-w-[850px] truncate text-[44px] font-semibold text-slate-900">
              {displayName}
            </div>
            <div className="font-thai absolute left-[76px] top-[944px] text-[28px] text-slate-600">{displayYear}</div>
            <div className="font-thai absolute left-[76px] top-[1000px] text-[26px] font-medium text-slate-500">
              ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
            </div>

            <div className="absolute left-[952px] top-[958px] flex flex-col items-end">
              <MiniBarcode width={212} height={46} />
              <div className="font-mono-badge mt-[12px] text-[17px] font-bold tracking-[0.04em] text-slate-500">
                NO. 25-{meta.num}
              </div>
            </div>

            {/* Cool-gray QR footer tray */}
            <div className="absolute bottom-[24px] left-[24px] right-[24px] top-[1124px] border-t-[2px] border-slate-300 bg-[#F4F6F9]">
              <div className="font-thai absolute left-[52px] top-[34px] text-[24px] font-semibold text-slate-700">
                สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
              </div>
              <div className="absolute inset-x-[96px] top-[102px] flex justify-between">
                <QrItem src="/assets/qr-1.png" title="เพจ Comcamp" sub="FB : Comcamp" size={212} bracketMode="solid" borderColor={meta.colorHex} />
                <QrItem src="/assets/qr-2.png" title="เพจชมรมคอมฯ" sub="FB : CSMJU COMCLUB" size={212} bracketMode="solid" borderColor={meta.colorHex} />
                <QrItem src="/assets/qr-3.png" title="เพจสาขา CS MJU" sub="ติดต่อ / ข้อมูลสาขา" size={212} bracketMode="solid" borderColor={meta.colorHex} />
              </div>
              <div className="absolute inset-x-[52px] top-[484px] flex items-center justify-between">
                <InstMiniSeals />
                <div className="font-thai text-[19px] font-medium text-slate-500">
                  COMCAMP 25TH • คณะวิทยาศาสตร์ มหาวิทยาลัยแม่โจ้
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= DESIGN 5: DARK EDITORIAL (Matte Print Pass) ================= */}
        {design === 'nightpass' && (
          <>
            {/* Top role color edge bar */}
            <div
              className="absolute inset-x-0 top-0 h-[18px]"
              style={{ backgroundColor: darkRuleAccent }}
            />

            {/* Header brand + clean right pass label (no AI pills or glows) */}
            <img
              key="night-logo-white"
              src="/assets/logo-white.png"
              alt="COMCAMP 25TH"
              className="absolute left-[84px] top-[128px] h-[54px] w-auto object-contain"
            />
            <div className="font-display absolute right-[84px] top-[126px] text-right text-[26px] font-bold tracking-[0.06em] text-white">
              STAFF PASS
            </div>
            <div className="font-mono-badge absolute right-[84px] top-[164px] text-right text-[17px] font-medium tracking-[0.04em] text-zinc-400">
              NO. 25-{meta.num}
            </div>
            <div className="absolute left-[84px] right-[84px] top-[218px] h-[2px] bg-zinc-700/80" />

            {/* Clean flat role block */}
            <div
              className="absolute left-[84px] top-[262px] flex h-[228px] w-[1072px] items-center justify-between rounded-[12px] px-[48px]"
              style={{
                backgroundColor: darkBlockBg,
                border: isStudioDark ? `2px solid ${darkBlockBorder}` : 'none',
              }}
            >
              <div>
                <div
                  className="font-thai text-[20px] font-semibold"
                  style={{ color: darkBlockSub }}
                >
                  ฝ่าย • DIVISION {meta.num}
                </div>
                <div
                  className={`mt-[4px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[122px]' : 'font-thai text-[104px]'}`}
                  style={{ color: darkBlockText }}
                >
                  {meta.titleText}
                </div>
                <div
                  className="font-display mt-[8px] text-[20px] font-semibold tracking-[0.06em]"
                  style={{ color: darkBlockSub }}
                >
                  {meta.subEN}
                </div>
              </div>
              <div className="flex items-center gap-[40px]">
                <div
                  className="h-[144px] w-[2px]"
                  style={{
                    backgroundColor: meta.lightBanner
                      ? 'rgba(15,23,42,0.18)'
                      : 'rgba(255,255,255,0.2)',
                  }}
                />
                <RoleEmblem
                  kind={meta.emblemKind}
                  size={146}
                  color={meta.lightBanner ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.92)'}
                />
              </div>
            </div>

            {/* Hero nickname */}
            <div className="font-thai absolute left-[86px] top-[558px] text-[22px] font-medium text-zinc-400">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute left-[82px] top-[604px] max-w-[1076px] truncate font-bold leading-[1.22]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 174),
                color: isPlaceholderNick ? '#71717A' : '#FFFFFF',
              }}
            >
              {displayNick}
            </div>

            {/* Editorial hairline rule */}
            <div className="absolute left-[84px] top-[830px] flex w-[1072px] items-center">
              <div className="h-[5px] w-[160px]" style={{ backgroundColor: darkRuleAccent }} />
              <div className="h-[2px] flex-1 bg-zinc-700" />
            </div>

            {/* Full name, year, emergency contact (same real structure as #1–#4) */}
            <div className="font-thai absolute left-[84px] top-[874px] max-w-[820px] truncate text-[44px] font-semibold text-white">
              {displayName}
            </div>
            <div className="font-thai absolute left-[84px] top-[942px] text-[28px] text-zinc-300">
              {displayYear}
            </div>
            <div className="font-thai absolute left-[84px] top-[996px] text-[25px] font-medium text-zinc-400">
              ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
            </div>

            {/* Clean barcode stub */}
            <div className="absolute right-[84px] top-[956px] flex flex-col items-end">
              <MiniBarcode width={212} height={44} color="#E4E4E7" />
              <div className="font-mono-badge mt-[12px] text-[17px] font-bold tracking-[0.04em] text-zinc-400">
                NO. 25-{meta.num}
              </div>
            </div>

            {/* Clean full-width white QR footer band (practical for real-world printing & scanning) */}
            <div className="absolute inset-x-0 bottom-0 top-[1128px] bg-white">
              <div
                className="h-[6px] w-full"
                style={{ backgroundColor: darkRuleAccent }}
              />
              <div className="font-thai absolute left-[84px] top-[42px] text-[25px] font-semibold text-slate-800">
                สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
              </div>
              <div className="absolute inset-x-[112px] top-[114px] flex justify-between">
                <QrItem
                  src="/assets/qr-1.png"
                  title="เพจ Comcamp"
                  sub="FB : Comcamp"
                  size={212}
                  bracketMode="plain"
                />
                <QrItem
                  src="/assets/qr-2.png"
                  title="เพจชมรมคอมฯ"
                  sub="FB : CSMJU COMCLUB"
                  size={212}
                  bracketMode="plain"
                />
                <QrItem
                  src="/assets/qr-3.png"
                  title="เพจสาขา CS MJU"
                  sub="ติดต่อ / ข้อมูลสาขา"
                  size={212}
                  bracketMode="plain"
                />
              </div>
              <div className="absolute inset-x-[84px] top-[488px] flex items-center justify-between border-t border-slate-200 pt-[26px]">
                <InstMiniSeals />
                <div className="font-thai text-[19px] font-medium text-slate-500">
                  คณะวิทยาศาสตร์ มหาวิทยาลัยแม่โจ้
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= DESIGN 6: SWISS GRID (Warm Paper + 4-QR Directory) ================= */}
        {design === 'swissgrid' && (
          <>
            {/* White panels inside the architectural ink grid */}
            <div className="absolute left-[48px] top-[506px] h-[318px] w-[1144px] bg-white" />
            <div className="absolute left-[48px] top-[996px] h-[68px] w-[1144px] bg-[#111111]" />
            <div className="absolute left-[48px] top-[1064px] h-[504px] w-[1144px] bg-white" />

            {/* Left color block for oversized division number */}
            <div
              className="absolute left-[51px] top-[199px] flex h-[307px] w-[307px] flex-col items-center justify-center"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div
                className="font-display text-[148px] font-bold leading-none"
                style={{ color: meta.textHex }}
              >
                {meta.num}
              </div>
              <div
                className="font-mono-badge mt-[12px] text-[18px] font-bold tracking-[0.08em]"
                style={{ color: meta.subTextHex }}
              >
                DIVISION
              </div>
            </div>

            {/* Crisp 3px ink-black outer frame + internal grid rules */}
            <div className="pointer-events-none absolute left-[48px] top-[96px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[1688px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[96px] h-[1595px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[1189px] top-[96px] h-[1595px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[196px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[506px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[824px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[996px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[1316px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[48px] top-[1568px] h-[3px] w-[1144px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[880px] top-[96px] h-[103px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[358px] top-[196px] h-[313px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[792px] top-[824px] h-[175px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[992px] top-[824px] h-[175px] w-[3px] bg-[#111111]" />
            <div className="pointer-events-none absolute left-[620px] top-[1064px] h-[507px] w-[3px] bg-[#111111]" />

            {/* Row 1: Brand wordmark + right pass label */}
            <img
              key="swiss-logo-black"
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="absolute left-[82px] top-[120px] h-[54px] w-auto object-contain"
            />
            <div className="absolute left-[883px] top-[99px] flex h-[97px] w-[306px] flex-col items-center justify-center">
              <div className="font-display text-[24px] font-bold leading-tight tracking-[0.06em] text-[#111111]">
                STAFF PASS
              </div>
              <div className="font-mono-badge mt-[4px] text-[16px] font-bold tracking-[0.04em] text-[#52525B]">
                COMCAMP 25TH
              </div>
            </div>

            {/* Row 2 right: division title on warm paper */}
            <div className="font-thai absolute left-[402px] top-[244px] text-[20px] font-medium text-[#71717A]">
              ฝ่าย / DIVISION
            </div>
            <div
              className={`absolute left-[398px] top-[292px] font-bold leading-none text-[#111111] ${meta.titleFont === 'display' ? 'font-display text-[116px]' : 'font-thai text-[98px]'}`}
            >
              {meta.titleText}
            </div>
            <div className="font-display absolute left-[402px] top-[432px] text-[22px] font-semibold tracking-[0.05em] text-[#3F3F46]">
              {meta.subEN}
            </div>

            {/* Row 3: Centered Hero Nickname (unique centered silhouette!) */}
            <div className="font-thai absolute inset-x-[60px] top-[544px] text-center text-[21px] font-medium text-[#71717A]">
              ชื่อเล่น / NICKNAME
            </div>
            <div
              className="font-thai absolute inset-x-[72px] top-[592px] truncate text-center font-bold leading-[1.2]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 162),
                color: isPlaceholderNick ? '#94A3B8' : '#111111',
              }}
            >
              {displayNick}
            </div>

            {/* Row 4: 3-column hairline spec table */}
            <div className="font-thai absolute left-[80px] top-[848px] text-[17px] font-medium text-[#71717A]">
              ชื่อ-นามสกุล / FULL NAME
            </div>
            <div className="font-thai absolute left-[80px] top-[882px] max-w-[686px] truncate text-[37px] font-semibold text-[#111111]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[80px] top-[938px] text-[20px] text-[#52525B]">
              สาขาวิชาวิทยาการคอมพิวเตอร์
            </div>

            <div className="absolute left-[795px] top-[827px] flex h-[169px] w-[197px] flex-col items-center justify-center">
              <div className="font-thai text-[17px] font-medium text-[#71717A]">ชั้นปี</div>
              <div className="font-thai mt-[8px] text-[46px] font-bold leading-none text-[#111111]">
                {year && year !== '?' ? `ปี ${year}` : '—'}
              </div>
            </div>
            <div className="absolute left-[995px] top-[827px] flex h-[169px] w-[194px] flex-col items-center justify-center">
              <div className="font-thai text-[17px] font-medium text-[#71717A]">รหัสฝ่าย</div>
              <div className="font-mono-badge mt-[12px] text-[38px] font-bold leading-none text-[#111111]">
                25-{meta.num}
              </div>
            </div>

            {/* Row 5: QR header bar */}
            <div className="absolute left-[80px] right-[80px] top-[996px] flex h-[68px] items-center justify-between">
              <span className="font-thai text-[22px] font-semibold text-white">
                สแกนติดตามข่าวสารและช่องทางติดต่อสาขา
              </span>
              <span className="font-mono-badge text-[16px] font-bold tracking-[0.06em] text-[#D4D4D8]">
                4 CHANNELS
              </span>
            </div>

            {/* Row 6: 2x2 Quad QR Directory (4 verified scannable QR codes!) */}
            {[
              { src: '/assets/qr-4-comcamp.png', x: 48,  y: 1064, title: 'Comcamp',      sub: 'เพจหลักค่ายคอมแคมป์', handle: 'fb: comcamp' },
              { src: '/assets/qr-4-club.png',    x: 620, y: 1064, title: 'CSMJU Club',   sub: 'เพจชมรมคอมฯ',        handle: 'fb: csmju club' },
              { src: '/assets/qr-4-cs.png',      x: 48,  y: 1316, title: 'CS MJU',       sub: 'เพจวิทย์คอมหลัก',     handle: 'computersciencemju' },
              { src: '/assets/qr-4-studio.png',  x: 620, y: 1316, title: 'CSMJU Studio', sub: 'เพจสตูดิโอสาขา',      handle: 'csmju.studio' },
            ].map((q) => (
              <div
                key={q.title}
                className="absolute flex h-[252px] w-[572px] items-center px-[28px]"
                style={{ left: q.x, top: q.y }}
              >
                <div className="flex h-[200px] w-[200px] shrink-0 items-center justify-center border-[2px] border-[#E4E4E7] bg-white p-[4px]">
                  <img
                    src={q.src}
                    alt={q.title}
                    className="h-full w-full object-contain"
                    style={{ imageRendering: 'pixelated' }}
                    draggable={false}
                  />
                </div>
                <div className="ml-[24px] min-w-0">
                  <div className="font-display text-[29px] font-bold leading-tight text-[#111111]">
                    {q.title}
                  </div>
                  <div className="font-thai mt-[8px] text-[20px] leading-snug text-[#52525B]">
                    {q.sub}
                  </div>
                  <div className="font-mono-badge mt-[12px] truncate text-[15px] text-[#71717A]">
                    {q.handle}
                  </div>
                </div>
              </div>
            ))}

            {/* Row 7: Footer seals + faculty info */}
            <div className="absolute left-[80px] right-[80px] top-[1568px] flex h-[120px] items-center justify-between">
              <div className="flex items-center gap-[20px]">
                <img src="/assets/seal-maejo.png" alt="Maejo University" className="h-[52px] w-auto object-contain" />
                <img src="/assets/seal-csmju.png" alt="CS MJU" className="h-[46px] w-auto object-contain" />
                <img src="/assets/seal-studio.png" alt="CSMJU Studio" className="h-[52px] w-auto object-contain" />
              </div>
              <div className="text-right">
                <div className="font-thai text-[20px] font-medium text-[#27272A]">
                  คณะวิทยาศาสตร์ มหาวิทยาลัยแม่โจ้
                </div>
                <div className="font-thai mt-[6px] text-[17px] text-[#71717A]">
                  ติดต่อฉุกเฉิน : 08X-XXX-XXXX (หัวหน้าฝ่าย)
                </div>
              </div>
            </div>

            {/* Bottom role color edge bar */}
            <div
              className="absolute inset-x-0 bottom-0 h-[28px]"
              style={{ backgroundColor: meta.colorHex }}
            />
          </>
        )}

        {/* Shared optional punch-slot guide */}
        {showPunchGuide && (
          <div
            className={`pointer-events-none absolute top-[46px] h-[28px] w-[190px] rounded-full border-[2px] ${
              design === 'nightpass' ? 'border-zinc-500 bg-[#111317]' : 'border-slate-400 bg-white/90'
            }`}
            style={{ left: design === 'altticket' ? 580 : 525 }}
          />
        )}
      </div>
    </div>
  )
}
