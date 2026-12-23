'use client'

import { useId } from 'react'
import Image from 'next/image'
import { useSite } from '@/frontend/components/SiteContext'
import { coverPhoto } from '@/shared/blog'
import s from './art.module.css'

export function Cover({ slug, cover, priority = false }: { slug: string; cover?: string; priority?: boolean }) {
  const { gallery } = useSite()
  const photo = coverPhoto({ slug, cover }, gallery)
  const alt = gallery.find(image => image.src === photo)?.alt ?? ''
  return (
    <span className={s.cover} aria-hidden={!alt} data-cover={slug}>
      {photo ? (
        <Image src={photo} alt={alt} fill preload={priority} unoptimized={photo.startsWith('/media/')}
          sizes={priority ? '(max-width: 767px) 95vw, (max-width: 1440px) 45vw, 560px' : '(max-width: 767px) 95vw, (max-width: 980px) 45vw, (max-width: 1440px) 30vw, 400px'} />
      ) : (
        <svg viewBox="0 0 760 540" fill="none" className={s.art}>
          <Tracks />
          {slug === 'better-call-handovers' ? <Conversation /> : <GuideArt slug={slug} />}
        </svg>
      )}
    </span>
  )
}

// Each cover can appear more than once on the same page.
function Tracks() {
  const id = useId()
  return (
    <g transform="rotate(-18 380 270)">
      <defs>
        <linearGradient id={id} x2="1" y2=".12">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset=".25" stopColor="currentColor" />
          <stop offset=".68" stopColor="#fff" />
          <stop offset="1" stopColor="var(--accent-light)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[136, 156, 184, 222].map((ry, i) => (
        <ellipse key={ry} cx="380" cy="270" rx={330 + i * 18} ry={ry}
          stroke={`url(#${id})`} strokeOpacity={0.45 - i * 0.08}
          strokeDasharray={i === 1 ? '2 8' : undefined} />
      ))}
      <g className={s.orbit} stroke={`url(#${id})`} strokeWidth="3" strokeLinecap="round">
        <ellipse cx="380" cy="270" rx="330" ry="136" pathLength="100" strokeDasharray="3 47" />
        <ellipse cx="380" cy="270" rx="366" ry="184" pathLength="100" strokeDasharray=".15 24.85" />
      </g>
    </g>
  )
}

const bubble = 'M68 0H277Q338 0 338 64V145Q338 209 277 209H151L79 258Q67 266 70 250L81 209H68Q0 209 0 145V64Q0 0 68 0Z'

function Glass({ speaking = false }: { speaking?: boolean }) {
  const id = useId()
  const [glint, light, mid, dark, shadow] = speaking
    ? ['#ffffff', '#d8d9de', '#888c96', '#383a41', '#111216']
    : ['#fff7df', '#ffd296', '#ff9005', '#eb5900', '#8c2900']
  const paint = (name: string) => `url(#${id}-${name})`
  return (
    <g>
      <defs>
        <linearGradient id={id + '-side'} x1="0" y1=".45" x2="1" y2=".6">
          {[light, dark, shadow, mid, light, dark, mid, dark, shadow, mid, glint].map((color, i) =>
            <stop key={i} offset={i / 10} stopColor={color} />)}
        </linearGradient>
        <linearGradient id={id + '-edge'} x1=".2" y1="0" x2=".76" y2="1">
          {[glint, light, mid, dark, light, glint, mid].map((color, i) =>
            <stop key={i} offset={i / 6} stopColor={color} />)}
        </linearGradient>
        <linearGradient id={id + '-face'} x1=".85" y1="1" x2=".3" y2="0">
          <stop stopColor={mid} />
          <stop offset=".37" stopColor={speaking ? '#494b54' : '#ff7800'} />
          <stop offset=".66" stopColor={dark} />
          <stop offset="1" stopColor={shadow} />
        </linearGradient>
        <radialGradient id={id + '-glow'} r=".78" cx=".23" cy=".1">
          <stop stopColor={light} stopOpacity=".84" />
          <stop offset=".65" stopColor={mid} stopOpacity=".09" />
          <stop offset="1" stopColor={shadow} stopOpacity=".35" />
        </radialGradient>
        <radialGradient id={id + '-pearl'} cx=".35" cy=".26" r=".77">
          <stop stopColor="white" />
          <stop offset=".5" stopColor="#fffdfa" />
          <stop offset=".84" stopColor="#ffe7c4" />
          <stop offset="1" stopColor="#ffb568" />
        </radialGradient>
        <linearGradient id={id + '-reflection'} x1=".16" y1="0" x2=".32" y2="1">
          <stop stopColor={glint} stopOpacity=".43" />
          <stop offset=".55" stopColor={glint} stopOpacity=".09" />
          <stop offset="1" stopColor={glint} stopOpacity=".21" />
        </linearGradient>
        <linearGradient id={id + '-bars'} x1="0" y1="0" x2="1" y2=".04">
          <stop stopColor="#d8d9df" />
          <stop offset=".29" stopColor="white" />
          <stop offset=".76" stopColor="#faf9f7" />
          <stop offset="1" stopColor="#c6c6cb" />
        </linearGradient>
        <clipPath id={id + '-clip'}><path d={bubble} /></clipPath>
      </defs>
      <g strokeLinejoin="round">
        <path d={bubble} transform="translate(-11 10)" fill={paint('side')} stroke={dark} strokeWidth="9" />
        <path d={bubble} transform="translate(-10 9)" fill={paint('side')} stroke={paint('edge')} strokeWidth="2" />
        <path d={bubble} transform="translate(-5 4)" fill={paint('side')} stroke={paint('side')} strokeWidth="6" />
        <path d={bubble} fill={paint('face')} stroke={paint('edge')} strokeWidth="9" />
        <path d={bubble} fill={paint('glow')} stroke={glint} strokeWidth="1.6" />
        <g clipPath={paint('clip')}>
          <path d="M-5 118Q47 84 147 80T370 -12H-10Z" fill={paint('reflection')} />
          <path d="M139 228Q291 195 360 72V230Z" fill={light} opacity=".21" />
          <path d={bubble} fill="none" stroke={light} opacity=".3" strokeWidth="14" />
          <path d={bubble} fill="none" stroke="white" opacity=".6" strokeWidth="4" />
          <path d="M328 105V144Q328 199 275 199H217" stroke={glint} strokeWidth="2.2" strokeLinecap="round" opacity=".68" />
        </g>
      </g>
      <path d="M7 95V62Q7 7 66 7H190" stroke={glint} strokeWidth="2.8" strokeLinecap="round" opacity=".86" />
      {!speaking ? [97, 169, 241].map((x, i) => (
        <g key={x} className={s.dot} style={{ animationDelay: i * 0.19 + 's' }}>
          <circle cx={x - 3} cy="112" r="23" fill={shadow} opacity=".36" />
          <circle cx={x} cy="104" r="23" fill={paint('pearl')} stroke={glint} strokeWidth="2" />
        </g>
      )) : [20, 46, 87, 54, 124, 76, 106, 47, 21].map((h, i) => (
        <rect className={s.bar} key={i} x={65 + i * 24} y={104 - h / 2} width="16" height={h}
          rx="8" style={{ animationDelay: -i * 0.22 + 's' }} fill={paint('bars')} />
      ))}
    </g>
  )
}

function Conversation() {
  return (
    <>
      <g className={s.listen}>
        <g transform="matrix(1.12 -.21 0 1.17 101 131)">
          <Glass />
        </g>
      </g>
      <g className={s.reply}>
        <g transform="matrix(-.9 -.16 0 .94 650 294)">
          <Glass speaking />
        </g>
      </g>
      <g className={s.sparks}>
        <path d="M531 57q2 17 17 19-15 2-17 19-2-17-17-19 15-2 17-19M96 356q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11" fill="white" />
        <path d="M307 414q2 16 16 18-14 2-16 18-2-16-16-18 14-2 16-18" fill="var(--accent-light)" />
        <circle cx="586" cy="146" r="7" stroke="var(--accent)" strokeWidth="2.5" />
        <circle cx="238" cy="461" r="4" fill="#d6d6dc" />
        <circle cx="652" cy="219" r="4" fill="white" />
      </g>
    </>
  )
}

function GuideArt({ slug }: { slug: string }) {
  const id = useId()
  const surface = 'url(#' + id + ')'
  return (
    <>
      <defs>
        <linearGradient id={id} x1=".18" y1="0" x2=".72" y2="1">
          <stop stopColor="white" />
          <stop offset=".13" stopColor={slug === 'campaign-brief' ? '#82858c' : 'currentColor'} />
          <stop offset=".63" stopColor="var(--tone)" />
          <stop offset="1" stopColor="#16171b" />
        </linearGradient>
      </defs>
      {slug === 'campaign-brief' ? (
        <g transform="translate(208 106) skewY(-9)">
          {[0, 1, 2].map(n => (
            <rect key={n} className={s.sheet} x={n * 34} y={n * 20} width="260" height="342" rx="32"
              fill={surface} stroke="#ececef" strokeWidth="3" opacity={.45 + n * .26} />
          ))}
          <path d="M110 102h99" stroke="white" strokeWidth="15" strokeLinecap="round" />
          {[171, 237, 303].map(y => (
            <g key={y} transform={`translate(110 ${y})`} strokeLinecap="round">
              <path d="M0 0l10 10 21-25" stroke="var(--accent-light)" strokeWidth="10" strokeLinejoin="round" />
              <path d="M60 -4H166" stroke="#f3f3f4" strokeWidth="10" />
            </g>
          ))}
        </g>
      ) : slug === 'closing-a-call' ? (
        <g transform="rotate(14 380 270)">
          <circle cx="363" cy="280" r="171" fill={surface} stroke="currentColor" strokeWidth="3" />
          <circle cx="380" cy="270" r="171" fill={surface} stroke="#fffaf3" strokeWidth="4" />
          <circle cx="380" cy="270" r="154" fill="#222328" stroke="currentColor" strokeWidth="2" />
          <path d="M380 131a139 139 0 0 1 139 139" stroke="var(--accent)" strokeWidth="11" strokeLinecap="round" />
          {Array.from({length: 12}, (_, n) => (
            <path key={n} transform={`rotate(${n * 30} 380 270)`} d="M380 154v9" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          ))}
          <path d="M380 191V270L461 304" stroke="white" strokeWidth="15" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M380 270v105" stroke="var(--accent)" strokeWidth="5" className={s.hand} />
          <circle cx="380" cy="270" r="13" fill="var(--accent)" />
        </g>
      ) : (
        <g transform="skewY(-9) translate(0 54)">
          {[62, 104, 95, 158, 113, 206, 276, 172, 294, 225, 143, 162, 116, 57, 86].map((h, i) => (
            <rect key={i} className={s.bar} style={{animationDelay: -i * .23 + 's'}}
              x={120 + i * 36} y={270 - h / 2} width="21" height={h} rx="10" fill={surface} stroke="currentColor" strokeWidth="1" />
          ))}
          <rect x="313" y="86" width="164" height="364" rx="16" fill="var(--halo)" stroke="var(--accent-soft)" strokeWidth="3" />
          <path d="M395 108V428" stroke="var(--accent)" strokeWidth="4" />
          <path d="M380 76H410V98L395 113L380 98Z" fill="var(--accent)" />
        </g>
      )}
    </>
  )
}
