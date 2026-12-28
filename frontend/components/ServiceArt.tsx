import { useId } from 'react'
import { Headphones, Network, PhoneOutgoing, type LucideIcon } from 'lucide-react'
import styles from './ServiceArt.module.css'

const icons: Record<string, LucideIcon> = { headphones: Headphones, phone: PhoneOutgoing, network: Network }

export function ServiceMarker({ shape, index }: { shape: string; index: number }) {
  const Icon = icons[shape] ?? Network
  return (
    <span className={styles.marker} aria-hidden="true">
      <Icon size={21} strokeWidth={1.7} />
      {String(index + 1).padStart(2, '0')}
    </span>
  )
}

const orange = 'var(--accent)'
const amber = ['#f17818', 'var(--accent-light)', '#fff7df', '#ffc96f', orange]
const silver = ['#ffa038', '#ffdbab', '#fffefa', '#dfd9d1', '#acb2c4']
const apricot = ['#f98949', '#ffbd93', '#fffaef', 'var(--accent-soft)', '#e99a62']
const plate = 'M-111 -13 -14 -56 Q0 -62 14 -56 L111 -13 Q125 -6 111 1 L14 44 Q0 50 -14 44 L-111 1 Q-125 -6 -111 -13Z'

// The light and the ink use the exact same curve in viewBox units.
function strand(i: number) {
  return `M-10 ${124 - i * 0.66} C52 ${124 - i * 1.15} 64 ${34 + i * 6} 125 ${102 + i * 2} ` +
    `S184 ${198 - i * 8} 231 ${85 + i * 1.9} S304 ${125 - i * 0.9} 370 ${86 + i * 1.2}`
}

function Beacon({ color = orange }: { color?: string }) {
  return (
    <g stroke="none" fill={color}>
      <circle r="13" opacity=".1" />
      <circle r="7.5" opacity=".25" />
      <circle r="4.5" />
      <circle r="1.9" fill="white" />
    </g>
  )
}

// Each line is a slice of the same signal at a different depth.
function SignalSlices({ shape }: { shape: string }) {
  if (shape === 'headphones') {
    return (
      <g transform="scale(1 .9)">
        <g className={styles.wave}>
          {[0, 10, 20].map((depth) => (
            <g key={depth} className={styles.band}>
              <g className={styles.swell}>
                {Array.from({ length: 10 }, (_, j) => {
                  const i = depth + j
                  return <path key={i} opacity={0.4 + i / 50} strokeWidth={i === 29 ? 2 : 1} d={strand(i)} />
                })}
                {depth !== 10 && (
                  <g className={styles.packet} style={{ offsetPath: `path("${strand(depth + 5)}")` }}>
                    <Beacon color={depth === 0 ? orange : '#ffe1ae'} />
                  </g>
                )}
              </g>
            </g>
          ))}
        </g>
      </g>
    )
  }
  if (shape === 'phone') {
    return (
      <g transform="translate(2 36) scale(.92) rotate(-24 180 110)">
        <g className={styles.cone}>
          {Array.from({ length: 26 }, (_, i) => (
            <ellipse
              key={i}
              cx={95 + i * 6.9}
              cy={110}
              rx={12 + i * 1.68}
              ry={18 + i * 2.95}
              strokeWidth={i === 25 ? 2 : 1.1}
              opacity={0.96 - i * 0.02}
            />
          ))}
          <path d="M52 110h305" stroke="#f3eadf" strokeDasharray="2 5" opacity=".7" />
          {['var(--accent-light)', '#fffaf2', '#ffd19a'].map((stroke) => (
            <ellipse
              key={stroke}
              className={styles.ripple}
              cx="95"
              cy="110"
              rx="12"
              ry="18"
              opacity="0"
              stroke={stroke}
              strokeWidth="2.2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <g transform="translate(52 110)">
            <g className={styles.beam}>
              <path d="M-36 0H0" stroke={orange} strokeWidth="2" strokeLinecap="round" />
              <Beacon color="#ffca82" />
            </g>
            <Beacon />
          </g>
        </g>
      </g>
    )
  }
  return (
    <g transform="translate(180 108) rotate(-7) scale(.87)">
      {[-40, 0, 40].map((layer, n) => (
        <g key={layer} transform={`translate(0 ${layer})`} className={styles.deck}>
          <g className={styles.layer}>
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                opacity={0.97 - 0.055 * i}
                transform={`translate(0 ${i * 1.5})`}
                fill={i === 0 ? '#ac693442' : undefined}
                strokeWidth={i === 0 ? 2 : 0.85}
                d={plate}
              />
            ))}
            <path
              className={styles.trace}
              d={plate}
              stroke={n === 1 ? orange : '#fffdf7'}
              strokeWidth="2.5"
              strokeLinecap="round"
              pathLength="100"
              strokeDasharray="7 93"
            />
            <g className={styles.spark} style={{ offsetPath: `path("${plate}")` }}>
              <Beacon color={n === 1 ? orange : '#fff4e9'} />
            </g>
          </g>
        </g>
      ))}
    </g>
  )
}

export function ServiceArt({ shape }: { shape: string }) {
  const id = useId().replaceAll(':', '')
  const colors = shape === 'headphones' ? amber : shape === 'phone' ? silver : apricot
  return (
    <svg viewBox="0 0 360 220" fill="none" className="service-art" aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientTransform="rotate(17 .5 .5)">
          <stop stopColor={colors[0]} />
          <stop offset=".25" stopColor={colors[1]} />
          <stop offset=".46" stopColor={colors[2]} />
          <stop offset=".63" stopColor={colors[3]} />
          <stop offset="1" stopColor={colors[4]} />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`}>
        <SignalSlices shape={shape} />
      </g>
    </svg>
  )
}

export function CampaignArt() {
  const id = useId().replaceAll(':', '')
  return (
    <svg viewBox="0 0 540 340" aria-hidden="true" className="campaign-art">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#fff" />
          <stop offset=".14" stopColor="#fff0da" />
          <stop offset=".38" stopColor={orange} stopOpacity=".62" />
          <stop offset="1" stopColor={orange} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + 'arc'}>
          <stop stopColor="#b6b5bc" stopOpacity=".25" />
          <stop offset=".25" stopColor="#e7e1da" />
          <stop offset=".42" stopColor="#fff" />
          <stop offset=".69" stopColor="var(--accent-light)" />
          <stop offset="1" stopColor={orange} stopOpacity=".35" />
        </linearGradient>
      </defs>
      <g transform="translate(270 170)" fill="none" stroke={`url(#${id}arc)`}>
        {[-38, -12, 14, 39].map((rotation, i) => (
          <g key={rotation} className="campaign-orbit" transform={`rotate(${rotation})`}>
            {[-12, -6, 0, 6, 12].map((offset) => (
              <ellipse
                key={offset}
                rx={227 + offset}
                ry={60 + offset * 1.75}
                opacity={offset === 0 ? 0.89 : 0.25}
                strokeWidth={offset === 0 ? 1.6 : 0.9}
                strokeDasharray={Math.abs(offset) === 12 ? '1 4' : undefined}
              />
            ))}
            {/* Mirror alternate orbits so signals pass each other at the crossings. */}
            <g transform={i % 2 ? 'scale(-1 1)' : undefined} fill={`url(#${id})`} stroke="none">
              <ellipse
                className="campaign-trail"
                rx="227" ry="60" pathLength="100"
                fill="none" stroke="#ffbd68" strokeWidth="2.2" strokeLinecap="round"
                strokeDasharray=".2 1 .5 .8 1 .6 3.9 92"
              />
              <g className="campaign-signal" transform="translate(-181 36)">
                <circle r="25" />
              </g>
              <g transform="rotate(180)">
                <g className="campaign-signal" transform="translate(-218 17)">
                  <circle r="17" />
                </g>
              </g>
            </g>
          </g>
        ))}
        <circle r="60" fill={`url(#${id})`} stroke="none" className="campaign-pulse" />
        <circle r="40" className="campaign-echo" stroke="#ffbc66" />
        <circle r="40" className="campaign-echo" stroke="#ffddac" />
      </g>
    </svg>
  )
}
