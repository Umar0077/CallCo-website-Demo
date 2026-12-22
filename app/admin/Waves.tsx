import { useId } from 'react'

// A pair of twisted wire ribbons with light traces, drawn once and moved as groups.
export function Waves() {
  const id = useId()
  return <svg className="a-waves" aria-hidden="true" viewBox="0 0 900 530" fill="none" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={id} x1="0" y1=".46" x2="1" y2=".55">
        <stop stopColor="#ff6704" stopOpacity=".08"/>
        <stop offset=".25" stopColor="#f55806"/>
        <stop offset=".41" stopColor="#ffc870"/>
        <stop offset=".55" stopColor="#fff6d7"/>
        <stop offset=".74" stopColor="#ff7800"/>
        <stop offset="1" stopColor="#ff5300" stopOpacity=".08"/>
      </linearGradient>
    </defs>
    {[0,1].map(layer => <g key={layer} stroke={'url(#' + id + ')'} opacity={layer ? .56 : 1} className={'a-ribbon a-ribbon-' + layer}>
      {Array.from({ length: 46 }, (_, index) => {
        const t = index / 45
        const d = layer
          ? `M-90 ${370-t*60} C160 ${120+t*280} 235 ${520-t*220} 461 270 S715 ${170+t*425} 1000 160`
          : `M-80 ${175+t*90} C150 ${570-t*325} 280 ${20+t*165} 480 275 S735 ${-98+t*435} 990 ${265+t*125}`
        return <path key={index} d={d} opacity={.44+.49*t} strokeWidth={index % 9 ? 1 : 1.5} />
      })}
      <path d="M-80 225 C150 411 280 102 480 275 S735 119 990 330" strokeWidth="3" strokeDasharray="7 240" strokeLinecap="round" className="a-light" />
    </g>)}
  </svg>
}

export function Pulse() {
  return <span aria-hidden="true" className="a-pulse">
    {[13,27,46,29,57,38,21,11].map((size,i) =>
      <i key={i} style={{height:size,animationDelay: (-i * .18) + 's'}}/>)}
  </span>
}
