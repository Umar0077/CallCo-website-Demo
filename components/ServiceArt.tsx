import { useId } from 'react'
import styles from './ServiceArt.module.css'

const ice = ['#246ffe', '#26d9ff', '#e6faff', '#43dbff', '#235cda']
const mint = ['#267ac8', '#40d1c5', '#e2fff7', '#65e4cd', '#2378bb']
const periwinkle = ['#436de6', '#9baaff', '#f2edff', '#bfb6ff', '#547ce4']

// Each line is a slice of the same signal at a different depth.
function SignalSlices({ shape }: { shape: string }) {
  if (shape === 'headphones') {
    return (
      <g className={styles.wave}>
        {Array.from({ length: 30 }, (_, i) => (
          <path
            key={i}
            opacity={0.35 + i / 47}
            strokeWidth={i === 29 ? 2 : 1}
            d={`M-10 ${124 - i * 0.66} C52 ${124 - i * 1.15} 64 ${34 + i * 6} 125 ${102 + i * 2}
              S184 ${198 - i * 8} 231 ${85 + i * 1.9} S304 ${125 - i * 0.9} 370 ${86 + i * 1.2}`}
          />
        ))}
        <g className={styles.pulse} stroke="none" opacity="0">
          <circle r="12" fill="#83eaff" opacity=".2" />
          <circle r="4" fill="#f3fdff" />
        </g>
      </g>
    )
  }
  if (shape === 'phone') {
    return (
      <g transform="translate(-12 33) rotate(-24 180 110)">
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
        <circle cx="72" cy="110" r="5" fill="#d2fff5" />
        <path d="M72 110h270" stroke="#aaffef" strokeDasharray="2 5" />
        <ellipse
          className={styles.ripple}
          cx="95"
          cy="110"
          rx="12"
          ry="18"
          opacity="0"
          stroke="#edfff9"
          strokeWidth="2.4"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    )
  }
  return (
    <g transform="translate(180 110) rotate(-7) scale(.91)">
      {[-40, 0, 40].map((layer, n) => (
        <g key={layer} transform={`translate(0 ${layer})`} className={styles.layer}>
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              opacity={0.97 - 0.055 * i}
              transform={`translate(0 ${i * 1.5})`}
              fill={i === 0 ? '#283c856b' : undefined}
              strokeWidth={i === 0 ? 2 : 0.85}
              d="M-111 -13 -14 -56 Q0 -62 14 -56 L111 -13 Q125 -6 111 1 L14 44 Q0 50 -14 44 L-111 1 Q-125 -6 -111 -13Z"
            />
          ))}
          <circle cx={n === 1 ? -80 : 80} cy="15" r="3.5" fill="white" />
        </g>
      ))}
    </g>
  )
}

export function ServiceArt({ shape }: { shape: string }) {
  const id = useId().replaceAll(':', '')
  const colors = shape === 'headphones' ? ice : shape === 'phone' ? mint : periwinkle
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
      <g stroke={`url(#${id})`} className={styles.slices}>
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
          <stop offset=".14" stopColor="#d9f9ff" />
          <stop offset=".38" stopColor="#00dfff" stopOpacity=".62" />
          <stop offset="1" stopColor="#006eff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + 'arc'}>
          <stop stopColor="#2382ff" stopOpacity=".25" />
          <stop offset=".25" stopColor="#05c8f7" />
          <stop offset=".42" stopColor="#fff" />
          <stop offset=".69" stopColor="#397fff" />
          <stop offset="1" stopColor="#1ccfff" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <g transform="translate(270 170)" fill="none" stroke={`url(#${id}arc)`}>
        {[-38, -12, 14, 39].map((rotation, i) => (
          <g key={rotation} transform={`rotate(${rotation})`}>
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
            <g fill={`url(#${id})`} stroke="none">
              <circle cx={i % 2 ? 181 : -181} cy="36" r="25" />
              <circle cx={i % 2 ? -218 : 218} cy="-17" r="17" />
            </g>
          </g>
        ))}
        <circle r="60" fill={`url(#${id})`} stroke="none" className="campaign-pulse" />
      </g>
    </svg>
  )
}
