import initialStaff from './initialStaff.json'
import type { StaffRecord } from '../types'

export interface CoordinatorContact {
  fullName: string
  fb: string
  year: string
}

/**
 * Returns the real ประสานงาน (Coordinator) staff for a given year,
 * pulling dynamically from the live staff list (Google Sheets).
 */
export function getCoordinatorsForYear(
  staff: StaffRecord[] | undefined,
  year: string,
): CoordinatorContact[] {
  const source = staff && staff.length > 0 ? staff : (initialStaff as StaffRecord[])
  const cleanYear = year?.trim()
  if (!cleanYear || cleanYear === '?') return []

  return source
    .filter((s) => s.role === 'ประสานงาน' && s.year?.trim() === cleanYear)
    .sort((a, b) => a.fullName.localeCompare(b.fullName, 'th'))
    .map((s) => ({
      fullName: s.fullName.trim(),
      fb: (s.contact || '').trim(),
      year: s.year.trim(),
    }))
}

export function formatCoordinatorLine(c: CoordinatorContact): string {
  return c.fb ? `${c.fullName}  FB: ${c.fb}` : c.fullName
}
