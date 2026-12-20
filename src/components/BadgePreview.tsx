import { useEffect, useRef, useState, type RefObject } from 'react'
import { getCoordinatorsForYear, type CoordinatorContact } from '../data/coordinators'
import { getRoleMeta } from '../data/roles'
import type { BadgeDesignId, StaffRecord } from '../types'

export interface BadgePreviewProps {
  design: BadgeDesignId
  role: string
  fullName: string
  year: string
  nickname: string
  staffList?: StaffRecord[]
  showPunchGuide?: boolean
  flat?: boolean
  fixedScale?: number
  canvasRef?: RefObject<HTMLDivElement | null>
}

function FbMonoIcon({ size = 18, color = '#18181B', glyphColor = '#FFFFFF' }: { size?: number; color?: string; glyphColor?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="24" height="24" rx="5" fill={color} />
      <path
        d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.29-1.73 1.76-1.73Z"
        fill={glyphColor}
      />
    </svg>
  )
}

function CoordinatorBlock({
  coordinators,
  year,
  left,
  top,
  maxWidth = 1072,
  labelColor = '#71717A',
  nameColor = '#18181B',
  fbColor = '#52525B',
  iconBg = '#18181B',
  iconGlyph = '#FFFFFF',
  fontSize = 23,
}: {
  coordinators: CoordinatorContact[]
  year: string
  left: number
  top: number
  maxWidth?: number
  labelColor?: string
  nameColor?: string
  fbColor?: string
  iconBg?: string
  iconGlyph?: string
  fontSize?: number
}) {
  const yearLabel = year && year !== '?' ? `ติดต่อประสานงาน (ปี ${year})` : 'ติดต่อประสานงาน'
  const isTwoCol = coordinators.length >= 2

  return (
    <div className="font-thai absolute text-left" style={{ left, top, width: maxWidth }}>
      <div
        className="font-medium leading-tight"
        style={{ fontSize: fontSize - 5, color: labelColor }}
      >
        {yearLabel}
      </div>
      {coordinators.length === 0 ? (
        <div className="mt-[6px] leading-snug" style={{ fontSize: fontSize - 2, color: fbColor }}>
          กรุณาเลือกชั้นปีเพื่อแสดงผู้ประสานงาน
        </div>
      ) : (
        <div
          className={`mt-[8px] grid gap-x-[32px] gap-y-[6px] ${isTwoCol ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          {coordinators.map((c) => (
            <div key={`${c.fullName}-${c.fb}`} className="min-w-0">
              <div
                className="truncate font-semibold leading-tight"
                style={{ fontSize, color: nameColor }}
              >
                {c.shortName}
              </div>
              {c.fb && (
                <div className="mt-[4px] flex items-center gap-[8px]">
                  <FbMonoIcon size={Math.max(15, fontSize - 5)} color={iconBg} glyphColor={iconGlyph} />
                  <span
                    className="truncate leading-tight"
                    style={{ fontSize: fontSize - 4, color: fbColor }}
                  >
                    {c.fb}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const CAMP_DATE = '5–7 ก.พ. 2570'

const QRS = [
  { src: '/assets/qr-4-comcamp.png', title: 'Comcamp', sub: 'เพจค่าย' },
  { src: '/assets/qr-4-club.png', title: 'CSMJU Club', sub: 'ชมรมคอมฯ' },
  { src: '/assets/qr-4-cs.png', title: 'CS MJU', sub: 'เพจสาขา' },
  { src: '/assets/qr-4-studio.png', title: 'CSMJU Studio', sub: 'สตูดิโอ' },
] as const

function SealsRow({ size = 48 }: { size?: number }) {
  return (
    <div className="flex items-center gap-[16px]">
      <img src="/assets/seal-maejo.png" alt="Maejo University" style={{ height: size }} className="w-auto object-contain" />
      <img src="/assets/seal-csmju.png" alt="CS MJU" style={{ height: Math.round(size * 0.9) }} className="w-auto object-contain" />
      <img src="/assets/seal-studio.png" alt="CSMJU Studio" style={{ height: size }} className="w-auto object-contain" />
    </div>
  )
}

function QrRow4({
  startX,
  y,
  totalW,
  qrSize,
  titleColor = '#0F172A',
  subColor = '#71717A',
}: {
  startX: number
  y: number
  totalW: number
  qrSize: number
  titleColor?: string
  subColor?: string
}) {
  return (
    <div className="absolute flex items-start justify-between" style={{ left: startX, top: y, width: totalW }}>
      {QRS.map((q) => (
        <div key={q.title} className="flex flex-col items-center" style={{ width: qrSize }}>
          <div
            className="flex items-center justify-center border border-[#E4E4E7] bg-white p-[3px]"
            style={{ width: qrSize, height: qrSize }}
          >
            <img
              src={q.src}
              alt={q.title}
              className="h-full w-full object-contain"
              style={{ imageRendering: 'pixelated' }}
              draggable={false}
            />
          </div>
          <div
            className="font-display mt-[14px] whitespace-nowrap text-[22px] font-bold leading-tight"
            style={{ color: titleColor }}
          >
            {q.title}
          </div>
          <div
            className="font-thai mt-[4px] whitespace-nowrap text-[18px] leading-tight"
            style={{ color: subColor }}
          >
            {q.sub}
          </div>
        </div>
      ))}
    </div>
  )
}

function QrGrid2x2({
  startX,
  startY,
  cellW,
  cellH,
  qrSize,
  lineHex = '#D4D4D8',
}: {
  startX: number
  startY: number
  cellW: number
  cellH: number
  qrSize: number
  lineHex?: string
}) {
  return (
    <>
      <div
        className="pointer-events-none absolute h-[2px]"
        style={{ left: startX, top: startY + cellH, width: cellW * 2, backgroundColor: lineHex }}
      />
      <div
        className="pointer-events-none absolute w-[2px]"
        style={{ left: startX + cellW, top: startY, height: cellH * 2, backgroundColor: lineHex }}
      />
      {QRS.map((q, i) => {
        const col = i % 2
        const row = Math.floor(i / 2)
        return (
          <div
            key={q.title}
            className="absolute flex items-center px-[26px]"
            style={{ left: startX + col * cellW, top: startY + row * cellH, width: cellW, height: cellH }}
          >
            <div
              className="flex shrink-0 items-center justify-center border border-[#E4E4E7] bg-white p-[3px]"
              style={{ width: qrSize, height: qrSize }}
            >
              <img
                src={q.src}
                alt={q.title}
                className="h-full w-full object-contain"
                style={{ imageRendering: 'pixelated' }}
                draggable={false}
              />
            </div>
            <div className="ml-[24px] min-w-0">
              <div className="font-display text-[28px] font-bold leading-tight text-[#111111]">
                {q.title}
              </div>
              <div className="font-thai mt-[6px] text-[20px] leading-snug text-[#52525B]">
                {q.sub}
              </div>
            </div>
          </div>
        )
      })}
    </>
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
  staffList,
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
  const displayYear = year && year !== '?' ? `วิทยาการคอมพิวเตอร์ • ชั้นปีที่ ${year}` : 'วิทยาการคอมพิวเตอร์'
  const logoSrc = meta.lightBanner ? '/assets/logo-black.png' : '/assets/logo-white.png'
  const isStudioDark = meta.colorHex === '#09090B'
  const roleShortTitle = meta.titleText
  const coordinators = getCoordinatorsForYear(staffList, year)

  const bgMap: Record<BadgeDesignId, string> = {
    basic: '#FAFAFA',
    rich: '#F8F8F7',
    altticket: '#FAF7F2',
    cleanbold: '#FFFFFF',
    nightpass: '#141518',
    swissgrid: '#EFECE6',
  }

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
      {/* Exact 1240×1754 internal canvas (1/4 A4 @ 300 ppi Photoshop parity) */}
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
        {/* ================= 01 BASIC ================= */}
        {design === 'basic' && (
          <>
            <div className="absolute inset-x-0 top-0 h-[486px]" style={{ backgroundColor: meta.colorHex }}>
              <img
                key={meta.lightBanner ? 'b1-black' : 'b1-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[84px] top-[126px] h-[50px] w-auto object-contain"
              />
              <div
                className="font-thai absolute right-[84px] top-[138px] text-[22px] font-semibold"
                style={{ color: meta.subTextHex }}
              >
                {CAMP_DATE}
              </div>
              <div className="font-thai absolute left-[86px] top-[244px] text-[22px] font-medium" style={{ color: meta.subTextHex }}>
                ฝ่าย
              </div>
              <div
                className={`absolute left-[80px] top-[282px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[132px]' : 'font-thai text-[112px]'}`}
                style={{ color: meta.textHex }}
              >
                {roleShortTitle}
              </div>
            </div>

            <div className="font-thai absolute left-[84px] top-[556px] text-[22px] font-medium text-[#71717A]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute left-[64px] top-[548px] max-w-[1112px] overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[52px] font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 172),
                color: isPlaceholderNick ? '#A1A1AA' : '#0F172A',
              }}
            >
              {displayNick}
            </div>

            <div className="absolute left-[84px] top-[868px] h-[2px] w-[1072px] bg-[#E4E4E7]" />
            <div className="font-thai absolute left-[78px] top-[888px] max-w-[1088px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[16px] text-[46px] font-semibold leading-[1.4] text-[#0F172A]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[84px] top-[964px] text-[27px] text-[#52525B]">{displayYear}</div>
            <CoordinatorBlock
              coordinators={coordinators}
              year={year}
              left={84}
              top={1016}
              maxWidth={1072}
              fontSize={23}
            />

            <div className="absolute left-[84px] top-[1138px] h-[2px] w-[1072px] bg-[#E4E4E7]" />
            <div className="font-thai absolute left-[84px] top-[1168px] text-[24px] font-semibold text-[#27272A]">
              ติดตามข่าวสาร
            </div>
            <QrRow4 startX={84} y={1228} totalW={1072} qrSize={212} />

            <div className="absolute inset-x-[84px] top-[1592px] flex items-center justify-between">
              <SealsRow size={48} />
              <div className="font-thai text-[20px] font-medium text-[#52525B]">คณะวิทยาศาสตร์ ม.แม่โจ้</div>
            </div>
            <div className="absolute inset-x-0 bottom-0 h-[42px]" style={{ backgroundColor: meta.colorHex }} />
          </>
        )}

        {/* ================= 02 RICH (De-cluttered Angled Header + Subtle 25) ================= */}
        {design === 'rich' && (
          <>
            <div
              className="absolute inset-x-0 top-0"
              style={{
                height: 542,
                backgroundColor: meta.colorHex,
                clipPath: 'polygon(0 0, 100% 0, 100% 466px, 0 542px)',
              }}
            >
              <img
                key={meta.lightBanner ? 'b2-black' : 'b2-white'}
                src={logoSrc}
                alt="COMCAMP 25TH"
                className="absolute left-[84px] top-[126px] h-[50px] w-auto object-contain"
              />
              <div
                className="font-thai absolute right-[84px] top-[138px] text-[22px] font-semibold"
                style={{ color: meta.subTextHex }}
              >
                {CAMP_DATE}
              </div>
              <div className="font-thai absolute left-[86px] top-[244px] text-[22px] font-medium" style={{ color: meta.subTextHex }}>
                ฝ่าย
              </div>
              <div
                className={`absolute left-[80px] top-[282px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[128px]' : 'font-thai text-[110px]'}`}
                style={{ color: meta.textHex }}
              >
                {roleShortTitle}
              </div>
            </div>

            {/* Subtle typographic 25 watermark only */}
            <div
              className="font-display pointer-events-none absolute right-[84px] top-[520px] text-[320px] font-bold leading-none"
              style={{ color: isStudioDark ? '#18181B' : meta.colorHex, opacity: 0.07 }}
            >
              25
            </div>

            <div className="font-thai absolute left-[84px] top-[572px] text-[22px] font-medium text-[#71717A]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute left-[64px] top-[562px] max-w-[1112px] overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[52px] font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 168),
                color: isPlaceholderNick ? '#A1A1AA' : '#0F172A',
              }}
            >
              {displayNick}
            </div>

            <div className="absolute left-[84px] top-[866px] flex w-[1072px] items-center">
              <div className="h-[6px] w-[132px]" style={{ backgroundColor: meta.colorHex }} />
              <div className="h-[2px] flex-1 bg-[#D4D4D8]" />
            </div>

            <div className="font-thai absolute left-[78px] top-[888px] max-w-[1088px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[16px] text-[46px] font-semibold leading-[1.4] text-[#0F172A]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[84px] top-[964px] text-[27px] text-[#52525B]">{displayYear}</div>
            <CoordinatorBlock
              coordinators={coordinators}
              year={year}
              left={84}
              top={1016}
              maxWidth={1072}
              fontSize={23}
            />

            <div className="absolute left-[84px] top-[1138px] h-[2px] w-[1072px] bg-[#E4E4E7]" />
            <div className="font-thai absolute left-[84px] top-[1168px] text-[24px] font-semibold text-[#27272A]">
              ติดตามข่าวสาร
            </div>
            <QrRow4 startX={84} y={1228} totalW={1072} qrSize={212} />

            <div className="absolute inset-x-[84px] top-[1594px] flex items-center justify-between">
              <SealsRow size={48} />
              <div className="font-thai text-[20px] font-medium text-[#52525B]">คณะวิทยาศาสตร์ ม.แม่โจ้</div>
            </div>
            <div
              className="absolute inset-x-0 bottom-0"
              style={{
                height: 62,
                backgroundColor: meta.colorHex,
                clipPath: 'polygon(0 20px, 100% 0, 100% 100%, 0 100%)',
              }}
            />
          </>
        )}

        {/* ================= 03 ALT TICKET (Signature Vertical Rotated Spine + 4 QRs) ================= */}
        {design === 'altticket' && (
          <>
            <div className="absolute inset-y-0 left-0 w-[256px]" style={{ backgroundColor: meta.colorHex }}>
              <div className="font-display absolute inset-x-0 top-[90px] text-center text-[82px] font-bold leading-none" style={{ color: meta.textHex }}>
                {meta.num}
              </div>
              <div className="absolute left-[48px] top-[188px] h-[3px] w-[160px]" style={{ backgroundColor: meta.subTextHex, opacity: 0.65 }} />
              <div className="font-display absolute inset-x-0 top-[210px] text-center text-[22px] font-bold tracking-[0.06em]" style={{ color: meta.subTextHex }}>
                STAFF
              </div>

              {/* Signature rotated vertical role title on the spine */}
              <div className="absolute inset-x-0 top-[880px] flex -translate-y-1/2 items-center justify-center">
                <div
                  className={`whitespace-nowrap font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[110px]' : 'font-thai text-[96px]'}`}
                  style={{ color: meta.textHex, transform: 'rotate(-90deg)' }}
                >
                  {roleShortTitle}
                </div>
              </div>

              <div className="font-display absolute inset-x-0 top-[1616px] text-center text-[28px] font-bold" style={{ color: meta.textHex }}>
                25TH
              </div>
            </div>

            <div className="absolute bottom-0 left-[256px] right-0 h-[22px]" style={{ backgroundColor: meta.colorHex }} />

            <img
              key="b3-black"
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="absolute left-[312px] top-[128px] h-[48px] w-auto object-contain"
            />
            <div className="font-thai absolute right-[68px] top-[138px] text-[21px] font-semibold text-[#52525B]">
              {CAMP_DATE}
            </div>
            <div className="absolute left-[312px] right-[68px] top-[212px] h-[2px] bg-[#D6D3D1]" />

            <div className="font-thai absolute left-[312px] top-[278px] text-[22px] font-medium text-[#78716C]">ฝ่าย</div>
            <div
              className="font-thai absolute left-[312px] top-[318px] font-bold leading-[1.3]"
              style={{ fontSize: 52, color: meta.titleColorOnLight }}
            >
              {roleShortTitle}
            </div>

            <div className="font-thai absolute left-[312px] top-[446px] text-[22px] font-medium text-[#78716C]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute left-[292px] top-[442px] max-w-[900px] overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[52px] font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 162),
                color: isPlaceholderNick ? '#A8A29E' : '#0F172A',
              }}
            >
              {displayNick}
            </div>
            <div className="absolute left-[312px] right-[68px] top-[762px] h-[2px] bg-[#D6D3D1]" />

            <div className="font-thai absolute left-[306px] top-[784px] max-w-[876px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[16px] text-[42px] font-semibold leading-[1.4] text-[#0F172A]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[312px] top-[856px] text-[26px] text-[#57534E]">{displayYear}</div>
            <CoordinatorBlock
              coordinators={coordinators}
              year={year}
              left={312}
              top={908}
              maxWidth={860}
              labelColor="#78716C"
              nameColor="#1C1917"
              fbColor="#57534E"
              iconBg="#1C1917"
              fontSize={22}
            />

            <div className="absolute left-[278px] right-[36px] top-[1028px] border-t-[3px] border-dashed border-[#A8A29E]" />
            <div className="font-thai absolute left-[312px] top-[1060px] text-[22px] font-semibold text-[#292524]">
              ติดตามข่าวสารและเพจสาขา
            </div>
            <QrGrid2x2 startX={288} startY={1106} cellW={452} cellH={220} qrSize={164} lineHex="#E7E5E4" />

            <div className="absolute left-[312px] right-[68px] top-[1602px] flex items-center justify-between">
              <SealsRow size={44} />
              <div className="font-thai text-[19px] font-medium text-[#57534E]">คณะวิทยาศาสตร์ ม.แม่โจ้</div>
            </div>
          </>
        )}

        {/* ================= 04 CLEAN BOLD (Trim-Safe Top/Bottom Bands) ================= */}
        {design === 'cleanbold' && (
          <>
            <div className="absolute inset-x-0 top-0 h-[26px]" style={{ backgroundColor: meta.colorHex }} />

            <img
              key="b4-black"
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="absolute left-[80px] top-[128px] h-[50px] w-auto object-contain"
            />
            <div className="font-thai absolute right-[80px] top-[140px] text-[22px] font-semibold text-[#52525B]">
              {CAMP_DATE}
            </div>
            <div className="absolute left-[80px] right-[80px] top-[212px] h-[3px] bg-[#0F172A]" />

            <div
              className="absolute left-[80px] top-[250px] flex h-[218px] w-[1080px] flex-col justify-center px-[44px]"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div className="font-thai text-[22px] font-medium" style={{ color: meta.subTextHex }}>
                ฝ่าย
              </div>
              <div
                className={`mt-[4px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[124px]' : 'font-thai text-[108px]'}`}
                style={{ color: meta.textHex }}
              >
                {roleShortTitle}
              </div>
            </div>

            <div className="font-thai absolute left-[80px] top-[516px] text-[22px] font-medium text-[#71717A]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute left-[60px] top-[508px] max-w-[1120px] overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[52px] font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 186),
                color: isPlaceholderNick ? '#A1A1AA' : '#0F172A',
              }}
            >
              {displayNick}
            </div>

            <div className="absolute left-[80px] right-[80px] top-[840px] h-[2px] bg-[#E4E4E7]" />
            <div className="font-thai absolute left-[74px] top-[860px] max-w-[1092px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[16px] text-[46px] font-semibold leading-[1.4] text-[#0F172A]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[80px] top-[936px] text-[27px] text-[#52525B]">{displayYear}</div>
            <CoordinatorBlock
              coordinators={coordinators}
              year={year}
              left={80}
              top={988}
              maxWidth={1080}
              fontSize={23}
            />

            <div className="absolute inset-x-0 top-[1110px] h-[560px] border-t-[2px] border-[#D4D4D8] bg-[#F4F3EF]">
              <div className="font-thai absolute left-[80px] top-[40px] text-[24px] font-semibold text-[#27272A]">
                ติดตามข่าวสาร
              </div>
              <QrRow4 startX={80} y={102} totalW={1080} qrSize={216} titleColor="#0F172A" subColor="#52525B" />
              <div className="absolute inset-x-[80px] top-[470px] flex items-center justify-between">
                <SealsRow size={46} />
                <div className="font-thai text-[20px] font-medium text-[#52525B]">คณะวิทยาศาสตร์ ม.แม่โจ้</div>
              </div>
            </div>

            <div
              className="font-display absolute inset-x-0 bottom-0 flex h-[84px] items-center justify-center text-[22px] font-bold tracking-[0.08em]"
              style={{ backgroundColor: meta.colorHex, color: meta.textHex }}
            >
              COMCAMP 25TH • STAFF
            </div>
          </>
        )}

        {/* ================= 05 DARK (Matte Print Crew Pass) ================= */}
        {design === 'nightpass' && (
          <>
            <div
              className="absolute inset-x-0 top-0 h-[18px]"
              style={{ backgroundColor: isStudioDark ? '#E4E4E7' : meta.colorHex }}
            />
            <img
              key="b5-white"
              src="/assets/logo-white.png"
              alt="COMCAMP 25TH"
              className="absolute left-[84px] top-[124px] h-[50px] w-auto object-contain"
            />
            <div className="font-thai absolute right-[84px] top-[136px] text-[22px] font-semibold text-[#A1A1AA]">
              {CAMP_DATE}
            </div>
            <div className="absolute left-[84px] right-[84px] top-[210px] h-[2px] bg-[#27272A]" />

            <div
              className="absolute left-[84px] top-[252px] flex h-[228px] w-[1072px] flex-col justify-center px-[44px]"
              style={{
                backgroundColor: isStudioDark ? '#1F2024' : meta.colorHex,
                border: isStudioDark ? '2px solid #52525B' : 'none',
              }}
            >
              <div className="font-thai text-[22px] font-medium" style={{ color: meta.subTextHex }}>
                ฝ่าย
              </div>
              <div
                className={`mt-[4px] font-bold leading-none ${meta.titleFont === 'display' ? 'font-display text-[126px]' : 'font-thai text-[108px]'}`}
                style={{ color: meta.textHex }}
              >
                {roleShortTitle}
              </div>
            </div>

            <div className="font-thai absolute left-[84px] top-[538px] text-[22px] font-medium text-[#A1A1AA]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute left-[64px] top-[528px] max-w-[1112px] overflow-visible whitespace-nowrap px-[16px] pb-[20px] pt-[52px] font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 174),
                color: isPlaceholderNick ? '#71717A' : '#FFFFFF',
              }}
            >
              {displayNick}
            </div>

            <div className="absolute left-[84px] right-[84px] top-[850px] h-[2px] bg-[#27272A]" />
            <div className="font-thai absolute left-[78px] top-[870px] max-w-[1088px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[16px] text-[46px] font-semibold leading-[1.4] text-white">
              {displayName}
            </div>
            <div className="font-thai absolute left-[84px] top-[946px] text-[27px] text-[#D4D4D8]">{displayYear}</div>
            <CoordinatorBlock
              coordinators={coordinators}
              year={year}
              left={84}
              top={998}
              maxWidth={1072}
              labelColor="#A1A1AA"
              nameColor="#FFFFFF"
              fbColor="#A1A1AA"
              iconBg="#E4E4E7"
              iconGlyph="#141518"
              fontSize={23}
            />

            <div className="absolute inset-x-0 bottom-0 top-[1126px] bg-white">
              <div
                className="h-[8px] w-full"
                style={{ backgroundColor: isStudioDark ? '#E4E4E7' : meta.colorHex }}
              />
              <div className="font-thai absolute left-[84px] top-[40px] text-[24px] font-semibold text-[#18181B]">
                ติดตามข่าวสาร
              </div>
              <QrRow4 startX={84} y={100} totalW={1072} qrSize={212} titleColor="#09090B" subColor="#52525B" />
              <div className="absolute left-[84px] right-[84px] top-[450px] h-[2px] bg-[#E4E4E7]" />
              <div className="absolute inset-x-[84px] top-[486px] flex items-center justify-between">
                <SealsRow size={48} />
                <div className="font-thai text-[20px] font-medium text-[#52525B]">คณะวิทยาศาสตร์ ม.แม่โจ้</div>
              </div>
            </div>
          </>
        )}

        {/* ================= 06 SWISS GRID (Refined 2px Grid + Calm QR Header) ================= */}
        {design === 'swissgrid' && (
          <>
            <div className="absolute left-[48px] top-[506px] h-[318px] w-[1144px] bg-white" />
            <div className="absolute left-[48px] top-[996px] h-[62px] w-[1144px] bg-[#E5E1D8]" />
            <div className="absolute left-[48px] top-[1058px] h-[510px] w-[1144px] bg-white" />

            <div
              className="absolute left-[50px] top-[198px] flex h-[308px] w-[308px] items-center justify-center"
              style={{ backgroundColor: meta.colorHex }}
            >
              <div className="font-display text-[152px] font-bold leading-none" style={{ color: meta.textHex }}>
                {meta.num}
              </div>
            </div>

            {/* Refined 2px #27272A structural grid */}
            <div className="pointer-events-none absolute left-[48px] top-[96px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1688px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[96px] h-[1594px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[1190px] top-[96px] h-[1594px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[196px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[506px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[824px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[996px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1058px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[48px] top-[1568px] h-[2px] w-[1144px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[880px] top-[96px] h-[102px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[358px] top-[196px] h-[312px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[792px] top-[824px] h-[174px] w-[2px] bg-[#27272A]" />
            <div className="pointer-events-none absolute left-[992px] top-[824px] h-[174px] w-[2px] bg-[#27272A]" />

            <img
              key="b6-black"
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="absolute left-[82px] top-[120px] h-[52px] w-auto object-contain"
            />
            <div className="absolute left-[882px] top-[98px] flex h-[98px] w-[308px] items-center justify-center">
              <span className="font-thai text-[22px] font-semibold text-[#27272A]">{CAMP_DATE}</span>
            </div>

            <div className="font-thai absolute left-[402px] top-[252px] text-[22px] font-medium text-[#71717A]">
              ฝ่าย
            </div>
            <div
              className={`absolute left-[398px] top-[300px] font-bold leading-none text-[#111111] ${meta.titleFont === 'display' ? 'font-display text-[124px]' : 'font-thai text-[104px]'}`}
            >
              {roleShortTitle}
            </div>

            <div className="font-thai absolute inset-x-[60px] top-[540px] text-center text-[22px] font-medium text-[#71717A]">
              ชื่อเล่น
            </div>
            <div
              className="font-thai absolute inset-x-[56px] top-[540px] overflow-visible whitespace-nowrap px-[20px] pb-[20px] pt-[52px] text-center font-bold leading-[1.45]"
              style={{
                fontSize: getNicknameFontPx(displayNick, 166),
                color: isPlaceholderNick ? '#A1A1AA' : '#111111',
              }}
            >
              {displayNick}
            </div>

            <div className="font-thai absolute left-[80px] top-[848px] text-[18px] font-medium text-[#71717A]">
              ชื่อ-นามสกุล
            </div>
            <div className="font-thai absolute left-[74px] top-[868px] max-w-[706px] overflow-visible whitespace-nowrap px-[6px] pb-[10px] pt-[14px] text-[38px] font-semibold leading-[1.4] text-[#111111]">
              {displayName}
            </div>
            <div className="font-thai absolute left-[80px] top-[938px] text-[20px] text-[#52525B]">
              สาขาวิชาวิทยาการคอมพิวเตอร์
            </div>

            <div className="absolute left-[794px] top-[826px] flex h-[170px] w-[198px] flex-col items-center justify-center">
              <div className="font-thai text-[18px] font-medium text-[#71717A]">ชั้นปี</div>
              <div className="font-thai mt-[8px] text-[46px] font-bold leading-none text-[#111111]">
                {year && year !== '?' ? `ปี ${year}` : '—'}
              </div>
            </div>
            <div className="absolute left-[994px] top-[826px] flex h-[170px] w-[196px] flex-col items-center justify-center">
              <div className="font-thai text-[18px] font-medium text-[#71717A]">ลำดับฝ่าย</div>
              <div className="font-display mt-[10px] text-[46px] font-bold leading-none text-[#111111]">
                {meta.num}
              </div>
            </div>

            <div className="absolute left-[80px] right-[80px] top-[996px] flex h-[62px] items-center justify-between">
              <span className="font-thai text-[22px] font-semibold text-[#27272A]">ติดตามข่าวสาร</span>
              <span className="font-thai text-[18px] font-medium text-[#52525B]">Comcamp 25th • CS MJU</span>
            </div>

            <QrGrid2x2 startX={48} startY={1058} cellW={572} cellH={255} qrSize={194} lineHex="#D4D4D8" />

            <div className="absolute left-[80px] right-[80px] top-[1568px] flex h-[120px] items-center justify-between gap-[24px]">
              <SealsRow size={48} />
              <div className="min-w-0 flex-1 text-right">
                <div className="font-thai text-[17px] font-medium text-[#71717A]">
                  คณะวิทยาศาสตร์ ม.แม่โจ้
                  {year && year !== '?' ? ` • ประสานงาน (ปี ${year})` : ' • ติดต่อประสานงาน'}
                </div>
                {coordinators.length === 0 ? (
                  <div className="font-thai mt-[6px] text-[17px] text-[#71717A]">
                    กรุณาเลือกชั้นปีเพื่อแสดงผู้ประสานงาน
                  </div>
                ) : (
                  <div
                    className={`font-thai mt-[6px] inline-grid gap-x-[28px] gap-y-[4px] text-left ${
                      coordinators.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {coordinators.map((c) => (
                      <div key={`${c.fullName}-${c.fb}`} className="min-w-0">
                        <div className="truncate text-[19px] font-semibold leading-tight text-[#111111]">
                          {c.shortName}
                        </div>
                        {c.fb && (
                          <div className="mt-[3px] flex items-center gap-[6px]">
                            <FbMonoIcon size={15} color="#18181B" glyphColor="#EFECE6" />
                            <span className="truncate text-[16px] leading-tight text-[#52525B]">
                              {c.fb}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-[28px]" style={{ backgroundColor: meta.colorHex }} />
          </>
        )}

        {/* Optional centered lanyard punch slot guide (now aligned identically across ALL 6!) */}
        {showPunchGuide && (
          <div
            className={`pointer-events-none absolute left-[525px] top-[40px] h-[26px] w-[190px] rounded-full border-[2px] ${
              design === 'nightpass' ? 'border-[#52525B] bg-[#141518]' : 'border-[#A1A1AA] bg-white/95'
            }`}
          />
        )}
      </div>
    </div>
  )
}
