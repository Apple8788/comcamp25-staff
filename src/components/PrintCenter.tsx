import { useEffect, useMemo, useRef, useState } from 'react'
import { getFontEmbedCSS, toPng } from 'html-to-image'
import JSZip from 'jszip'
import {
  CheckCircle2,
  Download,
  FileImage,
  Grid2x2,
  Loader2,
  Printer,
  Square,
  X,
} from 'lucide-react'
import { getRoleMeta, ROLES } from '../data/roles'
import type { BadgeDesignId, StaffRecord } from '../types'
import { BadgePreview } from './BadgePreview'

export type PrintLayoutMode = 'a4-4up' | 'a6-1up'

interface PrintCenterProps {
  open: boolean
  onClose: () => void
  staff: StaffRecord[]
  initialDesign: BadgeDesignId
  badgeDesigns: { id: BadgeDesignId; label: string; shortLabel: string; desc: string }[]
}

// 105mm at 96 CSS px/inch = 396.8504px -> exact A6 quarter-A4 scaling
const A6_PRINT_SCALE = 396.8504 / 1240

function sanitizeFilePart(s: string): string {
  return s
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 48)
}

function waitFrames(count = 2): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number) => {
      if (left <= 0) resolve()
      else requestAnimationFrame(() => step(left - 1))
    }
    step(count)
  })
}

async function waitImagesInside(el: HTMLElement): Promise<void> {
  const imgs = Array.from(el.querySelectorAll('img'))
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve()
      return new Promise<void>((resolve) => {
        const done = () => resolve()
        img.addEventListener('load', done, { once: true })
        img.addEventListener('error', done, { once: true })
        setTimeout(done, 1500)
      })
    }),
  )
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size))
  }
  return out
}

export function PrintCenter({
  open,
  onClose,
  staff,
  initialDesign,
  badgeDesigns,
}: PrintCenterProps) {
  const [design, setDesign] = useState<BadgeDesignId>(initialDesign)
  const [roleFilter, setRoleFilter] = useState<string>('ALL')
  const [onlyFilled, setOnlyFilled] = useState(false)
  const [showPunchGuide, setShowPunchGuide] = useState(true)
  const [showCutLines, setShowCutLines] = useState(true)
  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('a4-4up')

  const [exporting, setExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState({ current: 0, total: 0, label: '' })
  const [exportDone, setExportDone] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [captureTarget, setCaptureTarget] = useState<StaffRecord | null>(null)
  const cancelRef = useRef(false)
  const captureCanvasRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (open) {
      setDesign(initialDesign)
      setExportDone(null)
      setExportError(null)
    }
  }, [open, initialDesign])

  // Dynamic @page size matching selected print mode
  useEffect(() => {
    if (!open) return
    const styleId = 'comcamp25-print-page-style'
    let tag = document.getElementById(styleId) as HTMLStyleElement | null
    if (!tag) {
      tag = document.createElement('style')
      tag.id = styleId
      document.head.appendChild(tag)
    }
    tag.textContent =
      layoutMode === 'a4-4up'
        ? '@page { size: A4 portrait; margin: 0; }'
        : '@page { size: 105mm 148.5mm; margin: 0; }'
    return () => {
      tag?.remove()
    }
  }, [open, layoutMode])

  const filteredStaff = useMemo(() => {
    const list = staff
      .filter((s) => (roleFilter === 'ALL' ? true : s.role === roleFilter))
      .filter((s) => (onlyFilled ? Boolean(s.nickname.trim()) : true))
    return [...list].sort((a, b) => {
      const rIdxA = ROLES.findIndex((r) => r.key === a.role)
      const rIdxB = ROLES.findIndex((r) => r.key === b.role)
      if (rIdxA !== rIdxB) return rIdxA - rIdxB
      return a.fullName.localeCompare(b.fullName, 'th')
    })
  }, [staff, roleFilter, onlyFilled])

  const a4Pages = useMemo(() => chunkArray(filteredStaff, 4), [filteredStaff])

  const handlePrintPdf = async () => {
    if (filteredStaff.length === 0) return
    await document.fonts.ready
    await waitFrames(2)
    window.print()
  }

  const handleExportZip = async () => {
    if (filteredStaff.length === 0 || exporting) return
    cancelRef.current = false
    setExporting(true)
    setExportDone(null)
    setExportError(null)
    setExportProgress({ current: 0, total: filteredStaff.length, label: 'กำลังเตรียมฟอนต์...' })

    try {
      await document.fonts.ready
      const zip = new JSZip()
      const roleCounters: Record<string, number> = {}
      let cachedFontCSS: string | undefined

      for (let i = 0; i < filteredStaff.length; i++) {
        if (cancelRef.current) break
        const rec = filteredStaff[i]
        setExportProgress({
          current: i + 1,
          total: filteredStaff.length,
          label: `${rec.role} • ${rec.nickname.trim() || rec.fullName}`,
        })
        setCaptureTarget(rec)
        await waitFrames(2)

        const node = captureCanvasRef.current
        if (!node) throw new Error('ไม่พบพื้นที่สร้างภาพบัตร')
        await waitImagesInside(node)

        if (cachedFontCSS === undefined) {
          try {
            cachedFontCSS = await getFontEmbedCSS(node)
          } catch {
            cachedFontCSS = ''
          }
        }

        const dataUrl = await toPng(node, {
          width: 1240,
          height: 1754,
          pixelRatio: 1,
          cacheBust: false,
          skipAutoScale: true,
          fontEmbedCSS: cachedFontCSS,
        })

        const base64 = dataUrl.split(',')[1]
        if (!base64) throw new Error(`สร้างภาพไม่สำเร็จสำหรับ ${rec.fullName}`)

        const folderName = sanitizeFilePart(rec.role) || 'STAFF'
        roleCounters[folderName] = (roleCounters[folderName] ?? 0) + 1
        const seq = String(roleCounters[folderName]).padStart(2, '0')
        const nickPart = rec.nickname.trim() ? `_${sanitizeFilePart(rec.nickname)}` : ''
        const namePart = sanitizeFilePart(rec.fullName) || 'staff'
        zip.file(`${folderName}/${seq}_${namePart}${nickPart}.png`, base64, { base64: true })
      }

      if (cancelRef.current) {
        setExportError('ยกเลิกการดาวน์โหลดแล้ว')
        return
      }

      setExportProgress({
        current: filteredStaff.length,
        total: filteredStaff.length,
        label: 'กำลังบีบอัดไฟล์ ZIP...',
      })
      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const roleTag = roleFilter === 'ALL' ? 'ALL' : sanitizeFilePart(roleFilter)
      a.download = `Comcamp25_Badges_${design}_${roleTag}_${filteredStaff.length}cards.zip`
      a.click()
      URL.revokeObjectURL(url)
      setExportDone(`ดาวน์โหลด ZIP ครบ ${filteredStaff.length} ป้ายเรียบร้อย (1240×1754 px / A6 @ 300 ppi)`)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'สร้างไฟล์ ZIP ไม่สำเร็จ')
    } finally {
      setCaptureTarget(null)
      setExporting(false)
    }
  }

  if (!open) return null

  return (
    <>
      {/* Screen UI Overlay */}
      <div className="no-print fixed inset-0 z-[60] flex flex-col bg-slate-100">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3 shadow-xs sm:px-6">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
                <Printer className="h-5 w-5 text-stone-900" />
                ปริ้นป้ายทั้งหมด (A4 / A6)
              </h2>
              <p className="text-xs text-slate-500">
                เลือกอยู่ <span className="font-bold text-slate-900">{filteredStaff.length}</span> ป้าย
                {layoutMode === 'a4-4up'
                  ? ` • จัดเรียง ${a4Pages.length} แผ่น A4 (4 ป้าย/แผ่น)`
                  : ` • ${filteredStaff.length} หน้า A6 (1 ป้าย/หน้า)`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={filteredStaff.length === 0 || exporting}
                onClick={handleExportZip}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 transition hover:bg-slate-50 active:scale-[0.99] disabled:opacity-50"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileImage className="h-4 w-4" />
                )}
                โหลด ZIP (PNG 300 DPI)
              </button>

              <button
                type="button"
                disabled={filteredStaff.length === 0 || exporting}
                onClick={handlePrintPdf}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50"
              >
                <Printer className="h-4 w-4" />
                ปริ้น / บันทึกเป็น PDF
              </button>

              <button
                type="button"
                onClick={() => {
                  cancelRef.current = true
                  onClose()
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                aria-label="ปิดหน้าต่างปริ้น"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Controls Row */}
          <div className="mx-auto mt-3 flex max-w-[1440px] flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
            {/* Design Picker */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">ดีไซน์:</span>
              <select
                value={design}
                onChange={(e) => setDesign(e.target.value as BadgeDesignId)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
              >
                {badgeDesigns.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">ฝ่าย:</span>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:border-slate-900"
              >
                <option value="ALL">ทุกฝ่าย ({staff.length} คน)</option>
                {ROLES.map((r) => {
                  const cnt = staff.filter((s) => s.role === r.key).length
                  return (
                    <option key={r.key} value={r.key}>
                      {r.labelTH} ({cnt} คน)
                    </option>
                  )
                })}
              </select>
            </div>

            {/* Layout Mode */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setLayoutMode('a4-4up')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  layoutMode === 'a4-4up'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                A4 (4 ป้าย/แผ่น)
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('a6-1up')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  layoutMode === 'a6-1up'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Square className="h-3.5 w-3.5" />
                A6 (1 ป้าย/หน้า)
              </button>
            </div>

            {/* Checkboxes */}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 select-none">
              <input
                type="checkbox"
                checked={onlyFilled}
                onChange={(e) => setOnlyFilled(e.target.checked)}
                className="h-3.5 w-3.5 accent-slate-900"
              />
              เฉพาะคนที่กรอกชื่อเล่นแล้ว
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 select-none">
              <input
                type="checkbox"
                checked={showPunchGuide}
                onChange={(e) => setShowPunchGuide(e.target.checked)}
                className="h-3.5 w-3.5 accent-slate-900"
              />
              รูเจาะสายคล้อง
            </label>

            {layoutMode === 'a4-4up' && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 select-none">
                <input
                  type="checkbox"
                  checked={showCutLines}
                  onChange={(e) => setShowCutLines(e.target.checked)}
                  className="h-3.5 w-3.5 accent-slate-900"
                />
                เส้นประสำหรับตัด
              </label>
            )}
          </div>

          {/* Export Status / Progress Bar */}
          {(exporting || exportDone || exportError) && (
            <div className="mx-auto mt-3 max-w-[1440px]">
              {exporting && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-900" />
                  <div className="flex-1">
                    <div className="mb-1 flex justify-between font-semibold text-slate-800">
                      <span>
                        กำลังสร้าง PNG ({exportProgress.current}/{exportProgress.total}): {exportProgress.label}
                      </span>
                      <span>
                        {exportProgress.total
                          ? Math.round((exportProgress.current / exportProgress.total) * 100)
                          : 0}
                        %
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-slate-900 transition-all"
                        style={{
                          width: `${
                            exportProgress.total
                              ? (exportProgress.current / exportProgress.total) * 100
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      cancelRef.current = true
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    ยกเลิก
                  </button>
                </div>
              )}

              {!exporting && exportDone && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{exportDone}</span>
                </div>
              )}

              {!exporting && exportError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
                  {exportError}
                </div>
              )}
            </div>
          )}

          {/* Print Tip */}
          <div className="mx-auto mt-2.5 flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500">
            <span>
              <Download className="mr-1 inline h-3 w-3" />
              ก่อนปริ้น / Save as PDF: ตั้ง <b>Margins = None</b>, <b>Scale = 100%</b>, เปิด <b>Background graphics</b>
            </span>
          </div>
        </div>

        {/* Scrollable Sheet Preview */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          {filteredStaff.length === 0 ? (
            <div className="mx-auto max-w-md rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              ไม่มีรายชื่อตามเงื่อนไขที่เลือก (ลองปิดตัวกรอง “เฉพาะคนที่กรอกชื่อเล่นแล้ว”)
            </div>
          ) : (
            <div className="mx-auto flex flex-col items-center gap-6">
              {layoutMode === 'a4-4up'
                ? a4Pages.map((pageItems, pIdx) => (
                    <div key={pIdx} className="flex flex-col items-center gap-1.5">
                      <div className="text-xs font-semibold text-slate-500">
                        แผ่นที่ {pIdx + 1} / {a4Pages.length} (A4 • {pageItems.length} ป้าย)
                      </div>
                      <div
                        className="relative grid grid-cols-2 grid-rows-2 bg-white shadow-xl ring-1 ring-slate-300"
                        style={{ width: '210mm', height: '297mm' }}
                      >
                        {pageItems.map((rec) => (
                          <div
                            key={rec.id}
                            className="relative overflow-hidden"
                            style={{ width: '105mm', height: '148.5mm' }}
                          >
                            <BadgePreview
                              design={design}
                              role={rec.role}
                              fullName={rec.fullName}
                              year={rec.year}
                              nickname={rec.nickname}
                              staffList={staff}
                              showPunchGuide={showPunchGuide}
                              flat
                              fixedScale={A6_PRINT_SCALE}
                            />
                          </div>
                        ))}
                        {showCutLines && (
                          <>
                            <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-slate-400/80" />
                            <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-400/80" />
                          </>
                        )}
                      </div>
                    </div>
                  ))
                : filteredStaff.map((rec, idx) => {
                    const meta = getRoleMeta(rec.role)
                    return (
                      <div key={rec.id} className="flex flex-col items-center gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: meta.colorHex }}
                          />
                          {idx + 1}/{filteredStaff.length} • {rec.role} • {rec.fullName}
                        </div>
                        <div
                          className="overflow-hidden bg-white shadow-xl ring-1 ring-slate-300"
                          style={{ width: '105mm', height: '148.5mm' }}
                        >
                          <BadgePreview
                            design={design}
                            role={rec.role}
                            fullName={rec.fullName}
                            year={rec.year}
                            nickname={rec.nickname}
                            staffList={staff}
                            showPunchGuide={showPunchGuide}
                            flat
                            fixedScale={A6_PRINT_SCALE}
                          />
                        </div>
                      </div>
                    )
                  })}
            </div>
          )}
        </div>
      </div>

      {/* Dedicated Print-Only Root (zero margins, crisp vector output!) */}
      <div className="print-only-root hidden">
        {layoutMode === 'a4-4up'
          ? a4Pages.map((pageItems, pIdx) => (
              <div
                key={pIdx}
                className="print-page-a4 relative grid grid-cols-2 grid-rows-2 bg-white"
                style={{ width: '210mm', height: '297mm' }}
              >
                {pageItems.map((rec) => (
                  <div
                    key={rec.id}
                    className="relative overflow-hidden"
                    style={{ width: '105mm', height: '148.5mm' }}
                  >
                    <BadgePreview
                      design={design}
                      role={rec.role}
                      fullName={rec.fullName}
                      year={rec.year}
                      nickname={rec.nickname}
                      staffList={staff}
                      showPunchGuide={showPunchGuide}
                      flat
                      fixedScale={A6_PRINT_SCALE}
                    />
                  </div>
                ))}
                {showCutLines && (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-slate-400/80" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-slate-400/80" />
                  </>
                )}
              </div>
            ))
          : filteredStaff.map((rec) => (
              <div
                key={rec.id}
                className="print-page-a6 overflow-hidden bg-white"
                style={{ width: '105mm', height: '148.5mm' }}
              >
                <BadgePreview
                  design={design}
                  role={rec.role}
                  fullName={rec.fullName}
                  year={rec.year}
                  nickname={rec.nickname}
                  staffList={staff}
                  showPunchGuide={showPunchGuide}
                  flat
                  fixedScale={A6_PRINT_SCALE}
                />
              </div>
            ))}
      </div>

      {/* Off-screen exact 1240x1754 canvas used only during batch PNG ZIP export */}
      {captureTarget && (
        <div
          className="no-print pointer-events-none fixed left-[-9999px] top-0 z-[-1] overflow-hidden"
          style={{ width: 1240, height: 1754 }}
          aria-hidden="true"
        >
          <BadgePreview
            design={design}
            role={captureTarget.role}
            fullName={captureTarget.fullName}
            year={captureTarget.year}
            nickname={captureTarget.nickname}
            staffList={staff}
            showPunchGuide={showPunchGuide}
            flat
            fixedScale={1}
            canvasRef={captureCanvasRef}
          />
        </div>
      )}
    </>
  )
}
