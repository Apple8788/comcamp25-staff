import type { RoleKey } from '../types'

export interface RoleMeta {
  key: RoleKey
  num: string
  labelTH: string
  headerTH: string
  titleFont: 'display' | 'thai'
  titleText: string
  subEN: string
  subShortEN: string
  spineText: string
  colorHex: string
  accentHex: string
  textHex: string
  subTextHex: string
  lightBanner: boolean
  titleColorOnLight: string
  emblemKind: 'studio' | 'coord' | 'regis' | 'rec' | 'welfare' | 'ta' | 'venue'
}

export const ROLES: RoleMeta[] = [
  {
    key: 'STUDIO',
    num: '01',
    labelTH: 'STUDIO',
    headerTH: 'ฝ่าย STUDIO',
    titleFont: 'display',
    titleText: 'STUDIO',
    subEN: 'MEDIA & CREATIVE TEAM',
    subShortEN: 'MEDIA & CREATIVE',
    spineText: 'STUDIO',
    colorHex: '#09090B',
    accentHex: '#71717A',
    textHex: '#FFFFFF',
    subTextHex: '#E4E4E7',
    lightBanner: false,
    titleColorOnLight: '#09090B',
    emblemKind: 'studio',
  },
  {
    key: 'ประสานงาน',
    num: '02',
    labelTH: 'ประสานงาน',
    headerTH: 'ฝ่ายประสานงาน',
    titleFont: 'thai',
    titleText: 'ประสานงาน',
    subEN: 'COORDINATOR & OPERATIONS',
    subShortEN: 'COORDINATOR',
    spineText: 'ประสานงาน',
    colorHex: '#DC2626',
    accentHex: '#F87171',
    textHex: '#FFFFFF',
    subTextHex: '#FEE2E2',
    lightBanner: false,
    titleColorOnLight: '#DC2626',
    emblemKind: 'coord',
  },
  {
    key: 'ลงทะเบียน',
    num: '03',
    labelTH: 'ลงทะเบียน',
    headerTH: 'ฝ่ายลงทะเบียน',
    titleFont: 'thai',
    titleText: 'ลงทะเบียน',
    subEN: 'REGISTRATION & CHECK-IN',
    subShortEN: 'REGISTRATION',
    spineText: 'ลงทะเบียน',
    colorHex: '#0284C7',
    accentHex: '#38BDF8',
    textHex: '#FFFFFF',
    subTextHex: '#E0F2FE',
    lightBanner: false,
    titleColorOnLight: '#0284C7',
    emblemKind: 'regis',
  },
  {
    key: 'สันทนาการ',
    num: '04',
    labelTH: 'สันทนาการ',
    headerTH: 'ฝ่ายสันทนาการ',
    titleFont: 'thai',
    titleText: 'สันทนาการ',
    subEN: 'RECREATION & STAGE',
    subShortEN: 'RECREATION & STAGE',
    spineText: 'สันทนาการ',
    colorHex: '#FACC15',
    accentHex: '#FEF08A',
    textHex: '#0F172A',
    subTextHex: '#372A08',
    lightBanner: true,
    titleColorOnLight: '#B48200',
    emblemKind: 'rec',
  },
  {
    key: 'สวัสดิการ',
    num: '05',
    labelTH: 'สวัสดิการ',
    headerTH: 'ฝ่ายสวัสดิการ',
    titleFont: 'thai',
    titleText: 'สวัสดิการ',
    subEN: 'WELFARE & CARE',
    subShortEN: 'WELFARE & CARE',
    spineText: 'สวัสดิการ',
    colorHex: '#059669',
    accentHex: '#34D399',
    textHex: '#FFFFFF',
    subTextHex: '#D1FAE5',
    lightBanner: false,
    titleColorOnLight: '#059669',
    emblemKind: 'welfare',
  },
  {
    key: 'TA',
    num: '06',
    labelTH: 'TA',
    headerTH: 'ฝ่าย TA',
    titleFont: 'display',
    titleText: 'TA',
    subEN: 'TEACHING ASSISTANT',
    subShortEN: 'TEACHING ASSISTANT',
    spineText: 'TA • MENTOR',
    colorHex: '#7C3AED',
    accentHex: '#A78BFA',
    textHex: '#FFFFFF',
    subTextHex: '#EDE9FE',
    lightBanner: false,
    titleColorOnLight: '#7C3AED',
    emblemKind: 'ta',
  },
  {
    key: 'สถานที่',
    num: '07',
    labelTH: 'สถานที่',
    headerTH: 'ฝ่ายสถานที่',
    titleFont: 'thai',
    titleText: 'สถานที่',
    subEN: 'VENUE & LOGISTICS',
    subShortEN: 'VENUE & LOGISTICS',
    spineText: 'สถานที่',
    colorHex: '#EA580C',
    accentHex: '#FB923C',
    textHex: '#FFFFFF',
    subTextHex: '#FFEDD5',
    lightBanner: false,
    titleColorOnLight: '#EA580C',
    emblemKind: 'venue',
  },
]

export function getRoleMeta(role: string): RoleMeta {
  return ROLES.find((r) => r.key === role) ?? ROLES[0]
}
