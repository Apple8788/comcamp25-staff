import initialStaff from '../data/initialStaff.json'
import type { SheetState, StaffRecord } from '../types'

const LS_STAFF_KEY = 'comcamp25_staff_local_v1'
const LS_LOCK_KEY = 'comcamp25_admin_open_v1'
const LS_URL_KEY = 'comcamp25_apps_script_url_v1'

export function getAppsScriptUrl(): string {
  const fromEnv = (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim()
  if (fromEnv) return fromEnv
  return localStorage.getItem(LS_URL_KEY)?.trim() ?? ''
}

export function saveAppsScriptUrl(url: string): void {
  const cleaned = url.trim()
  if (cleaned) {
    localStorage.setItem(LS_URL_KEY, cleaned)
  } else {
    localStorage.removeItem(LS_URL_KEY)
  }
}

function loadLocalState(): SheetState {
  let savedMap: Record<string, { nickname: string; updatedAt: string }> = {}
  try {
    const raw = localStorage.getItem(LS_STAFF_KEY)
    if (raw) savedMap = JSON.parse(raw)
  } catch {
    savedMap = {}
  }

  const isOpenRaw = localStorage.getItem(LS_LOCK_KEY)
  const isOpen = isOpenRaw === null ? true : isOpenRaw === 'true'

  const staff: StaffRecord[] = (initialStaff as StaffRecord[]).map((row) => {
    const ov = savedMap[row.id]
    return ov ? { ...row, nickname: ov.nickname, updatedAt: ov.updatedAt } : row
  })

  return {
    isOpen,
    campDate: '5–7 กุมภาพันธ์ 2570',
    source: 'local',
    lastSyncedAt: new Date().toISOString(),
    staff,
  }
}

function saveLocalNickname(id: string, nickname: string, updatedAt: string): void {
  let savedMap: Record<string, { nickname: string; updatedAt: string }> = {}
  try {
    const raw = localStorage.getItem(LS_STAFF_KEY)
    if (raw) savedMap = JSON.parse(raw)
  } catch {
    savedMap = {}
  }
  savedMap[id] = { nickname, updatedAt }
  localStorage.setItem(LS_STAFF_KEY, JSON.stringify(savedMap))
}

export async function fetchSheetState(): Promise<SheetState> {
  const url = getAppsScriptUrl()
  if (!url) return loadLocalState()

  const res = await fetch(url, { method: 'GET', cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (!data.ok) throw new Error(data.error || 'ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้')

  return {
    isOpen: Boolean(data.isOpen),
    campDate: data.campDate || '5–7 กุมภาพันธ์ 2570',
    source: 'sheets',
    lastSyncedAt: data.lastSyncedAt || new Date().toISOString(),
    staff: Array.isArray(data.staff) ? data.staff : [],
  }
}

export async function updateStaffNickname(
  id: string,
  nickname: string,
): Promise<{ nickname: string; updatedAt: string; source: 'sheets' | 'local' }> {
  const cleanNick = nickname.trim().slice(0, 24)
  const nowIso = new Date().toISOString()
  const url = getAppsScriptUrl()

  if (!url) {
    saveLocalNickname(id, cleanNick, nowIso)
    return { nickname: cleanNick, updatedAt: nowIso, source: 'local' }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'updateNickname', id, nickname: cleanNick }),
  })
  const data = await res.json()
  if (!data.ok) throw new Error(data.error || 'บันทึกชื่อเล่นไม่สำเร็จ')
  return {
    nickname: data.nickname ?? cleanNick,
    updatedAt: data.updatedAt ?? nowIso,
    source: 'sheets',
  }
}

export async function verifyAdminPin(
  pin: string,
  currentIsOpen: boolean,
): Promise<{ isOpen: boolean; source: 'sheets' | 'local' }> {
  const cleanPin = pin.trim()
  if (!cleanPin) throw new Error('กรุณากรอกรหัสผ่านแอดมิน')
  const url = getAppsScriptUrl()
  if (!url) {
    if (cleanPin !== 'comcamp25') {
      throw new Error('รหัสผ่านแอดมินไม่ถูกต้อง')
    }
    return { isOpen: currentIsOpen, source: 'local' }
  }

  // Calls toggleLock with the current isOpen value so it verifies the PIN safely
  // even against previously deployed Code.gs without changing system status.
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'toggleLock', pin: cleanPin, isOpen: currentIsOpen }),
  })
  const data = await res.json()
  if (!data.ok) throw new Error(data.error || 'รหัสผ่านแอดมินไม่ถูกต้อง')
  return { isOpen: Boolean(data.isOpen), source: 'sheets' }
}

export async function toggleSystemLock(
  pin: string,
  nextOpen: boolean,
): Promise<{ isOpen: boolean; source: 'sheets' | 'local' }> {
  const url = getAppsScriptUrl()
  if (!url) {
    if (pin.trim() !== 'comcamp25') {
      throw new Error('รหัสผ่านแอดมินไม่ถูกต้อง (ค่าเริ่มต้น: comcamp25)')
    }
    localStorage.setItem(LS_LOCK_KEY, String(nextOpen))
    return { isOpen: nextOpen, source: 'local' }
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'toggleLock', pin: pin.trim(), isOpen: nextOpen }),
  })
  const data = await res.json()
  if (!data.ok) throw new Error(data.error || 'เปลี่ยนสถานะระบบไม่สำเร็จ')
  return { isOpen: Boolean(data.isOpen), source: 'sheets' }
}

export function exportStaffCsv(staff: StaffRecord[]): void {
  const header = ['id', 'role', 'fullName', 'studentId', 'year', 'nickname', 'contact', 'duty', 'updatedAt']
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [header.join(',')]
  for (const r of staff) {
    lines.push([r.id, r.role, r.fullName, r.studentId, r.year, r.nickname, r.contact, r.duty, r.updatedAt].map(esc).join(','))
  }
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `Comcamp25_Staff_Badges_${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
