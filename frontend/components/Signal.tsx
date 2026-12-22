import { useId } from 'react'
export function Signal() {
  const id = useId().replaceAll(':', '')
  return (
    <svg className="signal" viewBox="0 0 1440 560" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id}>
          <stop stopColor="var(--accent)" stopOpacity="0" />
          <stop offset=".34" stopColor="var(--accent)" stopOpacity=".1" />
          <stop offset=".53" stopColor="#ea711a" />
          <stop offset=".68" stopColor="var(--accent-soft)" />
          <stop offset=".8" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-light)" />
        </linearGradient>
      </defs>
      {[0, 1].map((dir) => (
        <g key={dir} stroke={'url(#' + id + ')'} fill="none">
          {Array.from({ length: 34 }, (_, i) => {
            const j = i - 17
            return (
              <path
                key={i}
                strokeWidth={i === 17 ? 1.8 : 0.8}
                strokeDasharray={dir ? '1 6' : undefined}
                opacity={dir ? 0.6 : i === 17 ? 0.84 : 0.3}
                d={
                  dir
                    ? 'M0 320 Q290 ' +
                      (140 + j * 5) +
                      ' 530 360 C 760 ' +
                      (556 + j * 7) +
                      ' 850 ' +
                      (58 - j * 8) +
                      ' 1100 256 S 1380 ' +
                      (70 + j * 9) +
                      ' 1560 300'
                    : 'M0 300 Q340 ' +
                      (340 - j * 4) +
                      ' 540 300 C 760 ' +
                      (240 + j * 10) +
                      ' 790 ' +
                      (550 - j * 6) +
                      ' 1050 285 S 1350 ' +
                      (320 + j * 16) +
                      ' 1580 210'
                }
              />
            )
          })}
        </g>
      ))}
    </svg>
  )
}
