import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Grid2x2,
  Lock,
  LockOpen,
  Maximize2,
  MessageCircleWarning,
  Phone,
  RefreshCw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import { BadgePreview } from './components/BadgePreview'
import { getRoleMeta, ROLES } from './data/roles'
import {
  exportStaffCsv,
  fetchSheetState,
  getAppsScriptUrl,
  saveAppsScriptUrl,
  toggleSystemLock,
  updateStaffNickname,
} from './lib/sheetApi'
import type { BadgeDesignId, SheetState, StaffRecord } from './types'

const BADGE_DESIGNS: { id: BadgeDesignId; label: string; desc: string }[] = [
  { id: 'basic', label: 'แบบที่ 1 • Basic', desc: 'แถบสีด้านบนเรียบง่าย' },
  { id: 'rich', label: 'แบบที่ 2 • Rich', desc: 'หัวเฉียง + ลายน้ำ 25 + บาร์โค้ด' },
  { id: 'altticket', label: 'แบบที่ 3 • Alt Ticket', desc: 'สันสีแนวตั้ง + รอยปรุตั๋ว' },
  { id: 'cleanbold', label: 'แบบที่ 4 • Clean Bold', desc: 'กรอบสี 4 ด้าน + ถาด QR' },
]

const CONTACTS = [
  { label: 'Facebook : Comcamp', value: 'Comcamp', href: 'https://www.facebook.com/search/top?q=Comcamp' },
  { label: 'Facebook : CSMJU COMCLUB', value: 'CSMJU COMCLUB', href: 'https://www.facebook.com/search/top?q=CSMJU%20COMCLUB' },
  { label: 'พี่พูล', value: '080-993-8212', href: 'tel:0809938212' },
  { label: 'พี่แอม', value: '063-784-4515', href: 'tel:0637844515' },
]

const SOURCE_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1yIXWLoIy_5EwNcF-A3NyvSzFnGt34wZkm17lZfsQBVU/edit?gid=0#gid=0'
const BACKUP_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1-2urxOVc8cmqx1xmbFyXKDS6PuL9nw4af94UEhnY3Mg/edit?gid=0#gid=0'

function formatThaiTime(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function App() {
  const [sheetState, setSheetState] = useState<SheetState | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncError, setSyncError] = useState<string | null>(null)

  const [selectedRole, setSelectedRole] = useState<string>('')
  const [selectedYear, setSelectedYear] = useState<string>('')
  const [nameSearch, setNameSearch] = useState('')
  const [selectedStaffId, setSelectedStaffId] = useState<string>('')

  const [nicknameDraft, setNicknameDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const [viewMode, setViewMode] = useState<'grid' | BadgeDesignId>('grid')
  const [showPunchGuide, setShowPunchGuide] = useState(true)

  const [contactOpen, setContactOpen] = useState(false)
  const [copiedReport, setCopiedReport] = useState(false)

  const [adminOpen, setAdminOpen] = useState(false)
  const [adminPin, setAdminPin] = useState('')
  const [adminBusy, setAdminBusy] = useState(false)
  const [adminFeedback, setAdminFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [scriptUrlInput, setScriptUrlInput] = useState(() => getAppsScriptUrl())

  const loadData = useCallback(async () => {
    setLoading(true)
    setSyncError(null)
    try {
      const data = await fetchSheetState()
      setSheetState(data)
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'ไม่สามารถดึงข้อมูลได้')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const staffList = useMemo(() => sheetState?.staff ?? [], [sheetState])

  const roleCounts = useMemo(() => {
    const map: Record<string, { total: number; filled: number }> = {}
    for (const r of ROLES) {
      map[r.key] = { total: 0, filled: 0 }
    }
    for (const s of staffList) {
      if (!map[s.role]) map[s.role] = { total: 0, filled: 0 }
      map[s.role].total += 1
      if (s.nickname.trim()) map[s.role].filled += 1
    }
    return map
  }, [staffList])

  const totalFilled = useMemo(
    () => staffList.filter((s) => s.nickname.trim()).length,
    [staffList],
  )

  const yearsForRole = useMemo(() => {
    if (!selectedRole) return []
    const set = new Set<string>()
    for (const s of staffList) {
      if (s.role === selectedRole) set.add(s.year || '?')
    }
    return [...set].sort((a, b) => {
      const na = Number(a)
      const nb = Number(b)
      if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb
      return a.localeCompare(b, 'th')
    })
  }, [staffList, selectedRole])

  const staffInRoleAndYear = useMemo(() => {
    if (!selectedRole || !selectedYear) return []
    const q = nameSearch.trim().toLowerCase()
    return staffList
      .filter((s) => s.role === selectedRole && (s.year || '?') === selectedYear)
      .filter((s) => {
        if (!q) return true
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.nickname.toLowerCase().includes(q)
        )
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'th'))
  }, [staffList, selectedRole, selectedYear, nameSearch])

  const selectedStaff: StaffRecord | null = useMemo(
    () => staffList.find((s) => s.id === selectedStaffId) ?? null,
    [staffList, selectedStaffId],
  )

  const handleSelectRole = (roleKey: string) => {
    setSelectedRole(roleKey)
    setSelectedYear('')
    setSelectedStaffId('')
    setNameSearch('')
    setNicknameDraft('')
    setSaveMessage(null)
  }

  const handleSelectYear = (year: string) => {
    setSelectedYear(year)
    setSelectedStaffId('')
    setNameSearch('')
    setNicknameDraft('')
    setSaveMessage(null)
  }

  const handleSelectStaff = (record: StaffRecord) => {
    setSelectedStaffId(record.id)
    setNicknameDraft(record.nickname || '')
    setSaveMessage(null)
  }

  const handleSaveNickname = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!selectedStaff || !sheetState?.isOpen) return
    const cleaned = nicknameDraft.trim().slice(0, 24)
    if (!cleaned) {
      setSaveMessage({ type: 'err', text: 'กรุณากรอกชื่อเล่นก่อนกดบันทึก' })
      return
    }
    setSaving(true)
    setSaveMessage(null)
    try {
      const result = await updateStaffNickname(selectedStaff.id, cleaned)
      setSheetState((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          source: result.source,
          lastSyncedAt: result.updatedAt,
          staff: prev.staff.map((s) =>
            s.id === selectedStaff.id
              ? { ...s, nickname: result.nickname, updatedAt: result.updatedAt }
              : s,
          ),
        }
      })
      setNicknameDraft(result.nickname)
      setSaveMessage({
        type: 'ok',
        text:
          result.source === 'sheets'
            ? 'บันทึกลง Google Sheets เรียบร้อยแล้ว! สามารถเข้ามาแก้ไขชื่อเล่นได้ตลอดจนกว่าแอดมินจะปิดระบบ'
            : 'บันทึกในโหมดทดสอบเรียบร้อยแล้ว (เชื่อมต่อ Apps Script เพื่อบันทึกลงชีตจริง)',
      })
    } catch (err) {
      setSaveMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการบันทึก',
      })
    } finally {
      setSaving(false)
    }
  }

  const reportText = useMemo(() => {
    if (!selectedStaff) {
      return `แจ้งข้อมูลป้ายสตาฟ Comcamp 25th ไม่ถูกต้อง\n- ฝ่าย: ${selectedRole || '-'}\n- ชั้นปี: ${selectedYear || '-'}\n- ชื่อ-นามสกุล: (ระบุ)\n- รายละเอียดที่ต้องการแก้ไข: `
    }
    return [
      'แจ้งข้อมูลป้ายสตาฟ Comcamp 25th ไม่ถูกต้อง',
      `- ฝ่าย: ${selectedStaff.role}`,
      `- ชื่อ-นามสกุลในระบบ: ${selectedStaff.fullName}`,
      `- ชั้นปีในระบบ: ${selectedStaff.year}`,
      `- รหัสนักศึกษา: ${selectedStaff.studentId || '-'}`,
      `- ชื่อเล่น: ${nicknameDraft.trim() || selectedStaff.nickname || '-'}`,
      '- รายละเอียดที่ต้องการแก้ไข: ',
    ].join('\n')
  }, [selectedStaff, selectedRole, selectedYear, nicknameDraft])

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText)
      setCopiedReport(true)
      setTimeout(() => setCopiedReport(false), 2200)
    } catch {
      setCopiedReport(false)
    }
  }

  const handleToggleLock = async (nextOpen: boolean) => {
    setAdminBusy(true)
    setAdminFeedback(null)
    try {
      const res = await toggleSystemLock(adminPin, nextOpen)
      setSheetState((prev) => (prev ? { ...prev, isOpen: res.isOpen, source: res.source } : prev))
      setAdminFeedback({
        type: 'ok',
        text: res.isOpen ? 'เปิดรับแก้ไขชื่อเล่นเรียบร้อยแล้ว' : 'ปิดรับแก้ไขชื่อเล่นเรียบร้อยแล้ว',
      })
    } catch (err) {
      setAdminFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'เปลี่ยนสถานะไม่สำเร็จ',
      })
    } finally {
      setAdminBusy(false)
    }
  }

  const handleSaveScriptUrl = async () => {
    saveAppsScriptUrl(scriptUrlInput)
    setAdminFeedback({ type: 'ok', text: 'บันทึก URL แล้ว กำลังซิงค์ข้อมูลใหม่...' })
    await loadData()
  }

  const previewRole = selectedStaff?.role || selectedRole || 'STUDIO'
  const previewRoleMeta = getRoleMeta(previewRole)
  const previewFullName = selectedStaff?.fullName || ''
  const previewYear = selectedStaff?.year || selectedYear || ''
  const previewNick = nicknameDraft
  const isDirty = selectedStaff ? nicknameDraft.trim() !== (selectedStaff.nickname || '').trim() : false
  const isSystemOpen = sheetState?.isOpen ?? true

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo-black.png"
              alt="COMCAMP 25TH"
              className="h-7 w-auto object-contain sm:h-8"
            />
            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <div className="leading-tight">
              <div className="font-thai text-sm font-bold text-slate-900 sm:text-base">
                ระบบใส่ชื่อเล่นป้ายสตาฟ
              </div>
              <div className="text-[11px] text-slate-500">
                ขนาด A6 (1/4 A4) • ฟอนต์ตรงไฟล์ Photoshop ทั้ง 4 แบบ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Sync Status Pill */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                sheetState?.source === 'sheets'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
              title={
                sheetState?.source === 'sheets'
                  ? 'เชื่อมต่อ Google Sheets แบบเรียลไทม์'
                  : 'กำลังใช้ข้อมูลสำรองในเครื่อง — ตั้งค่า Apps Script URL ในเมนูแอดมินเพื่อซิงค์จริง'
              }
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  sheetState?.source === 'sheets' ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span className="hidden sm:inline">
                {sheetState?.source === 'sheets' ? 'เชื่อมต่อ Google Sheets' : 'โหมดทดสอบในเครื่อง'}
              </span>
              <span className="sm:hidden">
                {sheetState?.source === 'sheets' ? 'Sheets' : 'Local'}
              </span>
            </div>

            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              title="รีเฟรชรายชื่อจากฐานข้อมูล"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">รีเฟรช</span>
            </button>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <MessageCircleWarning className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">ติดต่อแอดมิน</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAdminOpen(true)
                setAdminFeedback(null)
                setScriptUrlInput(getAppsScriptUrl())
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden md:inline">แอดมิน</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
        {/* Sync Error Alert */}
        {syncError && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <div className="font-semibold">ไม่สามารถเชื่อมต่อ Google Sheets ได้</div>
              <div className="mt-0.5 text-xs text-rose-700">{syncError}</div>
            </div>
            <button
              type="button"
              onClick={loadData}
              className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
            >
              ลองใหม่
            </button>
          </div>
        )}

        {/* Locked Banner */}
        {!isSystemOpen && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900">
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5 shrink-0 text-red-600" />
              <div>
                <div className="text-sm font-bold">ขณะนี้แอดมินปิดรับแก้ไขชื่อเล่นแล้ว</div>
                <div className="text-xs text-red-700">
                  คุณยังสามารถเลือกชื่อเพื่อตรวจสอบตัวอย่างบัตรได้ หากจำเป็นต้องแก้ไขด่วนกรุณาติดต่อแอดมิน
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              ติดต่อแอดมิน
            </button>
          </div>
        )}

        {/* Two-column Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[430px_1fr] lg:items-start">
          {/* LEFT: 4-Step Selection & Nickname Editor */}
          <section className="space-y-4">
            {/* Step 1: Role */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">เลือกตำแหน่งสตาฟ (ฝ่าย)</h2>
                </div>
                <span className="text-xs text-slate-500">
                  กรอกแล้ว {totalFilled}/{staffList.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => {
                  const active = selectedRole === r.key
                  const stats = roleCounts[r.key] ?? { total: 0, filled: 0 }
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => handleSelectRole(r.key)}
                      className={`group flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10"
                          style={{ backgroundColor: r.colorHex }}
                        />
                        <span className="truncate text-sm font-semibold">{r.labelTH}</span>
                      </div>
                      <span
                        className={`ml-1 shrink-0 text-[11px] font-medium ${
                          active ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        {stats.filled}/{stats.total}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Step 2: Year */}
            <div
              className={`rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                selectedRole ? 'border-slate-200' : 'border-slate-100 opacity-60'
              }`}
            >
              <div className="mb-3 flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    selectedRole ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  2
                </span>
                <h2 className="text-sm font-bold text-slate-900">เลือกชั้นปี</h2>
              </div>

              {!selectedRole ? (
                <p className="text-xs text-slate-500">กรุณาเลือกฝ่ายในขั้นตอนที่ 1 ก่อน</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {yearsForRole.map((yr) => {
                    const active = selectedYear === yr
                    const count = staffList.filter(
                      (s) => s.role === selectedRole && (s.year || '?') === yr,
                    ).length
                    const isUnusualYear = !['1', '2', '3', '4'].includes(yr)
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => handleSelectYear(yr)}
                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                            : isUnusualYear
                              ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span>{yr === '?' ? 'ไม่ระบุปี' : `ปี ${yr}`}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {count} คน
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Step 3: Full Name */}
            <div
              className={`rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                selectedYear ? 'border-slate-200' : 'border-slate-100 opacity-60'
              }`}
            >
              <div className="mb-3 flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    selectedYear ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  3
                </span>
                <h2 className="text-sm font-bold text-slate-900">เลือกชื่อของตัวเอง</h2>
              </div>

              {!selectedYear ? (
                <p className="text-xs text-slate-500">กรุณาเลือกชั้นปีในขั้นตอนที่ 2 ก่อน</p>
              ) : (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={nameSearch}
                      onChange={(e) => setNameSearch(e.target.value)}
                      placeholder="ค้นหาชื่อ-นามสกุล หรือรหัสนักศึกษา..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white"
                    />
                  </div>

                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {staffInRoleAndYear.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-500">
                        ไม่พบรายชื่อที่ค้นหา
                      </div>
                    ) : (
                      staffInRoleAndYear.map((person) => {
                        const active = person.id === selectedStaffId
                        const hasNick = Boolean(person.nickname.trim())
                        return (
                          <button
                            key={person.id}
                            type="button"
                            onClick={() => handleSelectStaff(person)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                              active
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold">{person.fullName}</div>
                              {person.studentId && (
                                <div
                                  className={`font-mono-badge text-[11px] ${
                                    active ? 'text-slate-300' : 'text-slate-400'
                                  }`}
                                >
                                  {person.studentId}
                                </div>
                              )}
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                hasNick
                                  ? active
                                    ? 'bg-emerald-400/20 text-emerald-200'
                                    : 'bg-emerald-50 text-emerald-700'
                                  : active
                                    ? 'bg-white/15 text-slate-200'
                                    : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {hasNick ? person.nickname : 'ยังไม่กรอก'}
                            </span>
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Step 4: Nickname Editor (ONLY nickname editable) */}
            <form
              onSubmit={handleSaveNickname}
              className={`rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                selectedStaff ? 'border-slate-200 ring-1 ring-slate-900/5' : 'border-slate-100 opacity-60'
              }`}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      selectedStaff ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    4
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">กรอกชื่อเล่นบนป้าย</h2>
                </div>
                {selectedStaff && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isSystemOpen
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {isSystemOpen ? (
                      <>
                        <LockOpen className="h-3 w-3" /> แก้ไขได้
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" /> ปิดระบบแล้ว
                      </>
                    )}
                  </span>
                )}
              </div>

              {!selectedStaff ? (
                <p className="text-xs text-slate-500">
                  เลือกชื่อของคุณในขั้นตอนที่ 3 ระบบจะใส่ชื่อจริงและชั้นปีให้อัตโนมัติ
                </p>
              ) : (
                <div className="space-y-3">
                  {/* Read-only auto-filled fields */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <Lock className="h-3 w-3" />
                      ข้อมูลจากชีตอัตโนมัติ (แก้ไขเองไม่ได้)
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="col-span-2">
                        <div className="text-slate-400">ชื่อ-นามสกุล</div>
                        <div className="font-semibold text-slate-900">{selectedStaff.fullName}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">ฝ่าย</div>
                        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: previewRoleMeta.colorHex }}
                          />
                          {selectedStaff.role}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">ชั้นปี</div>
                        <div
                          className={`font-semibold ${
                            !['1', '2', '3', '4'].includes(selectedStaff.year)
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {selectedStaff.year === '?' ? 'ไม่ระบุ' : `ชั้นปีที่ ${selectedStaff.year}`}
                          {!['1', '2', '3', '4'].includes(selectedStaff.year) && ' (ตรวจสอบ!)'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Editable nickname */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="nickname-input" className="text-xs font-semibold text-slate-700">
                        ชื่อเล่นที่แสดงบนป้าย (แก้ไขได้เฉพาะช่องนี้)
                      </label>
                      <span className="text-[11px] text-slate-400">
                        {[...nicknameDraft].length}/24
                      </span>
                    </div>
                    <input
                      id="nickname-input"
                      type="text"
                      maxLength={24}
                      disabled={!isSystemOpen || saving}
                      value={nicknameDraft}
                      onChange={(e) => {
                        setNicknameDraft(e.target.value)
                        if (saveMessage) setSaveMessage(null)
                      }}
                      placeholder="เช่น พี่ต้น, พี่มายด์, กัส"
                      className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-lg font-bold text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-300 focus:border-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      ตัวอย่างป้ายทั้ง 4 แบบทางขวาจะอัปเดตทันทีตามที่พิมพ์ • กลับมาแก้ใหม่ได้ตลอดจนกว่าแอดมินจะปิดระบบ
                    </p>
                  </div>

                  {/* Save button */}
                  <button
                    type="submit"
                    disabled={!isSystemOpen || saving || !nicknameDraft.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {saving ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        กำลังบันทึก...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {selectedStaff.nickname
                          ? isDirty
                            ? 'บันทึกการแก้ไขชื่อเล่น'
                            : 'บันทึกซ้ำ (ชื่อเล่นปัจจุบัน)'
                          : 'บันทึกชื่อเล่น'}
                      </>
                    )}
                  </button>

                  {/* Save feedback */}
                  {saveMessage && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                        saveMessage.type === 'ok'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                    >
                      {saveMessage.type === 'ok' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <span>{saveMessage.text}</span>
                    </div>
                  )}

                  {selectedStaff.updatedAt && (
                    <div className="text-right text-[11px] text-slate-400">
                      อัปเดตล่าสุด: {formatThaiTime(selectedStaff.updatedAt)}
                    </div>
                  )}
                </div>
              )}

              {/* Always-visible Contact Admin action */}
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <MessageCircleWarning className="h-4 w-4" />
                ชื่อจริง ชั้นปี หรือข้อมูลบนป้ายไม่ถูกต้อง? ติดต่อแอดมิน
              </button>
            </form>
          </section>

          {/* RIGHT: All 4 Live Photoshop-Matched Badge Designs */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            {/* Preview Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  ตัวอย่างป้ายสตาฟทั้ง 4 แบบ
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: previewRoleMeta.colorHex,
                      color: previewRoleMeta.textHex,
                    }}
                  >
                    {previewRoleMeta.labelTH}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedStaff ? (
                    <span className="inline-flex items-center gap-1 text-slate-700">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                      {selectedStaff.fullName} (ปี {selectedStaff.year})
                    </span>
                  ) : (
                    'แสดงตัวอย่างตามฝ่ายที่เลือก • ฟอนต์ตรงไฟล์ Photoshop: IBM Plex Sans Thai, Chakra Petch, Consolas'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={showPunchGuide}
                    onChange={(e) => setShowPunchGuide(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-slate-900"
                  />
                  รูเจาะสายคล้อง
                </label>

                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'grid'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Grid2x2 className="h-3.5 w-3.5" />
                    ทั้ง 4 แบบ
                  </button>
                  {BADGE_DESIGNS.map((d, idx) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setViewMode(d.id)}
                      className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                        viewMode === d.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                      title={d.label}
                    >
                      #{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Badge Display */}
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {BADGE_DESIGNS.map((d) => (
                  <div key={d.id} className="group flex flex-col">
                    <div className="mb-2 flex items-center justify-between px-0.5">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{d.label}</div>
                        <div className="text-[11px] text-slate-500">{d.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewMode(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                      >
                        <Maximize2 className="h-3 w-3" />
                        ซูมดู
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewMode(d.id)}
                      className="block w-full cursor-zoom-in text-left transition hover:-translate-y-0.5"
                    >
                      <BadgePreview
                        design={d.id}
                        role={previewRole}
                        fullName={previewFullName}
                        year={previewYear}
                        nickname={previewNick}
                        showPunchGuide={showPunchGuide}
                      />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="mb-3 flex w-full max-w-[540px] items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {BADGE_DESIGNS.find((d) => d.id === viewMode)?.label}
                    </div>
                    <div className="text-xs text-slate-500">
                      {BADGE_DESIGNS.find((d) => d.id === viewMode)?.desc} • สัดส่วน 1240×1754 px (A6 @ 300 ppi)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Grid2x2 className="h-3.5 w-3.5" />
                    กลับดูครบ 4 แบบ
                  </button>
                </div>
                <div className="w-full max-w-[540px]">
                  <BadgePreview
                    design={viewMode}
                    role={previewRole}
                    fullName={previewFullName}
                    year={previewYear}
                    nickname={previewNick}
                    showPunchGuide={showPunchGuide}
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-500">
          <div>COMCAMP 25TH • สาขาวิชาวิทยาการคอมพิวเตอร์ มหาวิทยาลัยแม่โจ้</div>
          <div className="flex items-center gap-3">
            {sheetState?.lastSyncedAt && (
              <span>ซิงค์ล่าสุด: {formatThaiTime(sheetState.lastSyncedAt)}</span>
            )}
            <a
              href={BACKUP_SHEET_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline"
            >
              ชีตสำรองรายชื่อ <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </footer>
      </main>

      {/* Contact Admin Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setContactOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <MessageCircleWarning className="h-5 w-5 text-rose-600" />
                  ติดต่อแอดมินเพื่อแจ้งแก้ไขข้อมูล
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  หากชื่อจริง ชั้นปี ฝ่าย หรือข้อมูลบนป้ายไม่ถูกต้อง สามารถคัดลอกข้อความด้านล่างส่งให้แอดมินได้ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {CONTACTS.map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  target={c.href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    {c.href.startsWith('tel:') ? (
                      <Phone className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <ExternalLink className="h-4 w-4 text-blue-600" />
                    )}
                    <span className="font-semibold text-slate-900">{c.label}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-600">{c.value}</span>
                </a>
              ))}
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">ข้อความแจ้งแก้ไข (อัตโนมัติ)</span>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedReport ? 'คัดลอกแล้ว!' : 'คัดลอกข้อความ'}
                </button>
              </div>
              <textarea
                readOnly
                rows={7}
                value={reportText}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono-badge text-xs text-slate-700 outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {adminOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setAdminOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <ShieldCheck className="h-5 w-5 text-slate-900" />
                  จัดการระบบ (สำหรับแอดมิน)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  เปิด/ปิดการรับแก้ไขชื่อเล่น • เชื่อมต่อ Google Sheets • ส่งออก CSV สำรองข้อมูล
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdminOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Stats Overview */}
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900">ความคืบหน้าการกรอกชื่อเล่น</span>
                <span className="font-bold text-slate-900">
                  {totalFilled} / {staffList.length} คน (
                  {staffList.length ? Math.round((totalFilled / staffList.length) * 100) : 0}%)
                </span>
              </div>
              <div className="mb-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${staffList.length ? (totalFilled / staffList.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ROLES.map((r) => {
                  const s = roleCounts[r.key] ?? { total: 0, filled: 0 }
                  return (
                    <div
                      key={r.key}
                      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-1.5 truncate font-medium text-slate-700">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: r.colorHex }}
                        />
                        {r.labelTH}
                      </span>
                      <span className="font-bold text-slate-900">
                        {s.filled}/{s.total}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* System Lock Controls */}
            <div className="mb-5 rounded-xl border border-slate-200 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-slate-900">สถานะระบบรับแก้ไขชื่อเล่น</div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isSystemOpen ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {isSystemOpen ? <LockOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {isSystemOpen ? 'เปิดรับแก้ไขอยู่' : 'ปิดรับแก้ไขแล้ว'}
                </span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="password"
                  value={adminPin}
                  onChange={(e) => setAdminPin(e.target.value)}
                  placeholder="รหัสผ่านแอดมิน (ค่าเริ่มต้น: comcamp25)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                />
                {isSystemOpen ? (
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={() => handleToggleLock(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    ปิดระบบทันที
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={() => handleToggleLock(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <LockOpen className="h-3.5 w-3.5" />
                    เปิดระบบอีกครั้ง
                  </button>
                )}
              </div>
            </div>

            {/* Google Sheets Apps Script Connection */}
            <div className="mb-5 rounded-xl border border-slate-200 p-4">
              <div className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Database className="h-4 w-4 text-slate-700" />
                เชื่อมต่อ Google Sheets (Apps Script Web App URL)
              </div>
              <p className="mb-2.5 text-xs text-slate-500">
                ชีตหลัก <a href={SOURCE_SHEET_URL} target="_blank" rel="noreferrer" className="underline">สตาฟงานComcamp</a> (อ่านอย่างเดียว) → ลิงก์เรียลไทม์ไป <a href={BACKUP_SHEET_URL} target="_blank" rel="noreferrer" className="underline">สำรองรายชื่อ</a> → เชื่อมเว็บด้วย Web App URL (ดูคู่มือใน <code>GOOGLE_SHEETS_SETUP.md</code>)
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono-badge text-xs outline-none focus:border-slate-900"
                />
                <button
                  type="button"
                  onClick={handleSaveScriptUrl}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  บันทึกและซิงค์
                </button>
              </div>
              {getAppsScriptUrl() && (
                <button
                  type="button"
                  onClick={() => {
                    setScriptUrlInput('')
                    saveAppsScriptUrl('')
                    setAdminFeedback({ type: 'ok', text: 'สลับกลับไปใช้โหมดทดสอบในเครื่องแล้ว' })
                    loadData()
                  }}
                  className="mt-2 text-xs text-slate-500 underline hover:text-slate-800"
                >
                  ล้าง URL และกลับไปโหมดทดสอบในเครื่อง
                </button>
              )}
            </div>

            {adminFeedback && (
              <div
                className={`mb-4 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                  adminFeedback.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {adminFeedback.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{adminFeedback.text}</span>
              </div>
            )}

            {/* Export CSV */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <div className="text-xs text-slate-500">
                ดาวน์โหลดรายชื่อและชื่อเล่นทั้งหมดสำหรับนำไปเข้า Photoshop Data Merge
              </div>
              <button
                type="button"
                onClick={() => exportStaffCsv(staffList)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4" />
                Export CSV สำรองข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
