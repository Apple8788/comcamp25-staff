import initialStaff from './initialStaff.json'
import type { StaffRecord } from '../types'

export interface CoordinatorContact {
  fullName: string
  shortName: string
  fb: string
  year: string
}

function stripThaiPrefix(name: string): string {
  return name
    .trim()
    .replace(/^(นางสาว|น\.ส\.|นาย|นาง)\s*/u, '')
    .trim()
}

function normalizeFbDisplay(fb: string): string {
  const cleaned = fb.trim()
  if (!cleaned) return ''
  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (!word) return word
      // Capitalize first letter of all-lowercase English tokens (e.g. "pimpapak" -> "Pimpapak")
      if (/^[a-z]/.test(word) && word === word.toLowerCase()) {
        return word[0].toUpperCase() + word.slice(1)
      }
      return word
    })
    .join(' ')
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
    .map((s) => {
      const fullName = s.fullName.trim()
      return {
        fullName,
        shortName: stripThaiPrefix(fullName),
        fb: normalizeFbDisplay(s.contact || ''),
        year: s.year.trim(),
      }
    })
}
