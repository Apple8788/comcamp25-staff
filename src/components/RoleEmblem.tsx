import type { RoleMeta } from '../data/roles'

interface Props {
  kind: RoleMeta['emblemKind']
  size: number
  color: string
  className?: string
}

/** Pure crisp SVG geometric role emblems (zero stray stars/blobs). */
export function RoleEmblem({ kind, size, color, className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {kind === 'studio' && (
        <>
          <path d="M14 40V14H40M80 14H106V40M106 80V106H80M40 106H14V80" stroke={color} strokeWidth="9" strokeLinecap="square" />
          <circle cx="60" cy="60" r="24" stroke={color} strokeWidth="9" />
          <circle cx="60" cy="60" r="10" fill={color} />
        </>
      )}
      {kind === 'coord' && (
        <>
          <path d="M36 44C42.5 34.5 50.8 30 60 30C69.2 30 77.5 34.5 84 44" stroke={color} strokeWidth="8.5" strokeLinecap="round" />
          <path d="M23 33C33 19 45.8 13 60 13C74.2 13 87 19 97 33" stroke={color} strokeWidth="8.5" strokeLinecap="round" />
          <path d="M36 76C42.5 85.5 50.8 90 60 90C69.2 90 77.5 85.5 84 76" stroke={color} strokeWidth="8.5" strokeLinecap="round" />
          <path d="M23 87C33 101 45.8 107 60 107C74.2 107 87 101 97 87" stroke={color} strokeWidth="8.5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="11" fill={color} />
        </>
      )}
      {kind === 'regis' && (
        <>
          <rect x="12" y="26" width="96" height="68" rx="11" stroke={color} strokeWidth="9" />
          <path d="M36 62L52 77L84 43" stroke={color} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'rec' && (
        <>
          {[28, 56, 80, 48, 68, 34].map((h, i) => (
            <rect
              key={i}
              x={16 + i * 16}
              y={(120 - h) / 2}
              width="10"
              height={h}
              rx="5"
              fill={color}
            />
          ))}
        </>
      )}
      {kind === 'welfare' && (
        <>
          <rect x="46" y="16" width="28" height="88" rx="9" fill={color} />
          <rect x="16" y="46" width="88" height="28" rx="9" fill={color} />
        </>
      )}
      {kind === 'ta' && (
        <>
          <path d="M40 30L14 60L40 90" stroke={color} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M80 30L106 60L80 90" stroke={color} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 24L52 96" stroke={color} strokeWidth="9" strokeLinecap="round" />
        </>
      )}
      {kind === 'venue' && (
        <>
          <polygon points="60,14 100,37 100,83 60,106 20,83 20,37" stroke={color} strokeWidth="8.5" strokeLinejoin="round" />
          <path d="M60 60V106M60 60L100 37M60 60L20 37" stroke={color} strokeWidth="8.5" strokeLinejoin="round" />
        </>
      )}
    </svg>
  )
}
