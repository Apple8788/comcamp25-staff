export type RoleKey =
  | 'STUDIO'
  | 'ประสานงาน'
  | 'ลงทะเบียน'
  | 'สันทนาการ'
  | 'สวัสดิการ'
  | 'TA'
  | 'สถานที่'

export type BadgeDesignId =
  | 'basic'
  | 'rich'
  | 'altticket'
  | 'cleanbold'
  | 'nightpass'
  | 'swissgrid'
  | 'techid'
  | 'magazine'
  | 'splitribbon'
  | 'collectorcard'

export interface StaffRecord {
  id: string
  role: RoleKey | string
  fullName: string
  studentId: string
  year: string
  contact: string
  duty: string
  nickname: string
  updatedAt: string
}

export interface SheetState {
  isOpen: boolean
  campDate: string
  source: 'sheets' | 'local'
  lastSyncedAt: string
  staff: StaffRecord[]
}
