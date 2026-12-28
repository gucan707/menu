import { useId } from 'react'

const ink = '#5c3424'
export function Bear({ wink = false }: { wink?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 116"
      aria-hidden="true"
      fill="#cf834a"
      stroke={ink}
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="20" cy="46" r="16" />
      <circle cx="100" cy="46" r="16" />
      <circle cx="20" cy="46" r="8" fill="#e79a70" strokeWidth="2" />
      <circle cx="100" cy="46" r="8" fill="#e79a70" strokeWidth="2" />
      <path
        d="M10 69C10 41 32 24 60 24S110 41 110 69Q119 109 60 110Q1 109 10 69Z"
        fill="#e5a467"
      />
      <g stroke="none">
        <ellipse fill="#ff8b68" cx="29" cy="81" rx="9" ry="5" />
        <ellipse fill="#ff8b68" cx="91" cy="81" rx="9" ry="5" />
        <ellipse cx="60" cy="83" rx="20" ry="16" fill="#fff0d6" />
        <ellipse cx="39" cy="68" rx="4" ry="5.5" fill={ink} />
        {wink ? (
          <path d="m77 64 7 5-8 2" stroke={ink} fill="none" />
        ) : (
          <ellipse cx="81" cy="68" rx="4" ry="5.5" fill={ink} />
        )}
        <ellipse cx="60" cy="77" rx="7" ry="4.6" fill={ink} />
      </g>
      <path d="M60 80v3q-4 7-10 2m10-2q4 7 10 2" strokeWidth="3" fill="none" />
      <g transform="rotate(-8 60 31)">
        <path
          d="M34 46V32C12 29 20 3 39 11Q57-6 76 10C100 5 105 31 85 33V46Z"
          fill="#fffdf4"
        />
        <path
          d="M35 36H84M48 35l-2-11m25 11 2-11"
          fill="none"
          strokeWidth="2.4"
        />
      </g>
    </svg>
  )
}

function Star({
  x,
  y,
  s = 1,
  c = '#f3a032',
}: {
  x: number
  y: number
  s?: number
  c?: string
}) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={c}
      stroke="none"
      d="M0-13 Q2-2 10 0 Q2 2 0 13 Q-2 2-10 0 Q-2-2 0-13"
    />
  )
}
export function Kitchen() {
  const uid = useId().replace(/:/g, '')
  return (
    <svg
      className="kitchen"
      viewBox="0 0 410 222"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id={uid} width="25" height="25" patternUnits="userSpaceOnUse">
          <rect width="25" height="25" fill="#ffedc9" />
          <path
            d="M6 0v25M0 6h25"
            stroke="#ee7043"
            strokeWidth="12"
            opacity=".37"
          />
        </pattern>
      </defs>
      <circle cx="231" cy="168" r="145" fill="#ffd68d" />
      <circle
        cx="231"
        cy="168"
        r="130"
        stroke="#fff4ca"
        strokeWidth="2"
        strokeDasharray="5 8"
      />
      <Star x={77} y={50} />
      <Star x={114} y={84} s={0.65} />
      <Star x={340} y={42} s={0.9} />
      <Star x={369} y={127} s={0.7} />
      <g
        stroke={ink}
        strokeWidth={3.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <g transform="rotate(24 300 118)">
          <path
            d="M293 158l-2-78c-25-13-13-49 5-49s30 36 6 49l3 78z"
            fill="#c8824b"
          />
          <ellipse
            cx="296"
            cy="57"
            rx="11"
            ry="16"
            fill="#a65f35"
            stroke="none"
          />
        </g>
        <path d="M128 198q0-80 83-80t86 80" fill="#e19c5f" />
        <path d="M151 187l15-57h16l-2 25h60l-3-25h15l21 59" fill="#fa6b3e" />
        <svg
          x="121"
          y="3"
          width="179"
          height="169"
          transform="rotate(-6 210 92)"
          strokeWidth={0}
        >
          <Bear wink />
        </svg>
        <ellipse
          cx="299"
          cy="142"
          rx="22"
          ry="24"
          fill="#eeae71"
          transform="rotate(25 299 142)"
        />
        <ellipse cx="137" cy="169" rx="24" ry="18" fill="#eeae71" />
        <path d="M25 183h400v52H25Z" fill={`url(#${uid})`} stroke="none" />
        <path d="M38 183h381" stroke="#b07238" strokeWidth={2} />
        <g transform="translate(7 2)">
          <path
            d="M34 147Q11 150 23 168H45M136 147Q166 143 154 165h-25"
            fill="#ee6b3b"
          />
          <path
            d="M32 141h110l-6 41q-3 14-20 14H56q-18 0-20-14z"
            fill="#ed6539"
          />
          <path
            d="M36 178q2 19 21 18h59q16 0 19-12l1-8q-47 13-100 2"
            fill="#ce4727"
            stroke="none"
          />
          <path
            d="M24 144q0-8 10-8h107q8 0 8 8t-8 7H34q-10 0-10-7"
            fill="#ff9959"
          />
          <path
            d="M48 159l1 10M79 121q10-8 0-16t1-15m21 31q11-7 4-14"
            stroke="#fffdf2"
            strokeWidth="6"
          />
          <path
            d="M79 166q3-7 9-1 7-6 10 1 2 6-10 13-11-8-9-13"
            stroke="none"
            fill="#ffefca"
          />
        </g>
        <g transform="translate(316 117)">
          <path
            d="M30 49Q-4 44 0 24q5-13 21 10Q11-7 26-4q9 1 8 30Q50-9 60 7q6 6-9 20 32-17 25 3Q73 46 30 49"
            fill="#91ac60"
          />
          <path d="M4 44h74q-5 40-37 40T4 44" fill="#fff9dd" />
          <path d="M12 59q31 9 58 0" stroke="#749994" strokeWidth="5" />
        </g>
      </g>
      <g stroke="#ee622f" strokeWidth="4" strokeLinecap="round">
        <path d="m122 40-13-11m21 0-4-12M112 51l-14-1" />
      </g>
    </svg>
  )
}

const colors = [
  '#f9e5c8',
  '#ffe6cc',
  '#ffedb8',
  '#f6dec6',
  '#ffdfc5',
  '#e4eecb',
  '#faebc5',
  '#e3edda',
  '#ffedce',
  '#fbe0cf',
  '#e1efd0',
  '#f7ebd8',
  '#ffe5b3',
]
const pieces = [
  [-50, 8, -24],
  [-35, -16, 9],
  [-8, -24, -9],
  [26, -21, 17],
  [53, 0, -15],
  [27, 15, 7],
  [-6, 18, -15],
  [-28, 7, 20],
  [-1, -4, 16],
  [24, -4, -22],
  [-11, -11, -14],
]
function Topping({ art, i }: { art: number; i: number }) {
  const spice = ['#bd4e21', '#e35d29', '#ef7d39']
  if (art === 5 || art === 7 || art === 10)
    return (
      <g>
        <path
          d="M-24 5l30-16q16-2 17 10L-8 14Z"
          fill={art === 7 && i % 2 ? '#d88754' : '#86ba4f'}
        />
        <path d="M-22 5l29-16q-6 11-16 22" fill="#d6ed8e" strokeWidth={1.3} />
        <path d="M-8 14l31-15" stroke="#548747" strokeWidth="4" />
      </g>
    )
  if (art === 4 || art === 11 || art === 12)
    return (
      <g>
        <path
          d="M-15-6L3-13l13 7v14l-17 7-14-8Z"
          fill={art === 12 ? '#ffb731' : '#ffcd8a'}
        />
        <path
          d="M-15-6L3-13l13 7-16 7Z"
          fill={art === 12 ? '#ffdc57' : '#fff0c4'}
        />
        <path d="M0 1v12" strokeWidth="1.5" />
      </g>
    )
  if (art === 2)
    return i % 2 === 0 ? (
      <g>
        <path d="M-22-5q25 31 44 0Q-6-21-22-5" fill="#ff7041" />
        <path d="M-21-5q15 43 43 0-22 20-43 0" fill="#e54923" />
        <path d="M-6-5l7 9 5-9" stroke="#ffce68" strokeWidth="4" />
      </g>
    ) : (
      <path
        d="M-15-10Q-5-18 4-8Q21-16 23 0Q28 12 8 10Q-9 18-20 6Q-28-5-15-10"
        fill="#ffd34c"
      />
    )
  if (art === 6 && i % 3 === 0)
    return (
      <g>
        <ellipse rx="17" ry="14" fill="#956035" />
        <path d="M-8-6 8 6m-1-13L-6 7" stroke="#ffe3a7" strokeWidth="3" />
      </g>
    )
  if (art === 8 || art === 0)
    return (
      <path
        d="M-22 6Q-23-9-14-8Q-4-21 8-10Q24-12 25 5Q5 15-22 6"
        fill="#ffdb79"
        strokeWidth="1"
      />
    )
  if (art === 3)
    return (
      <g>
        <path
          d="M-27 0Q-24-16 7-13Q26-14 28-1Q25 13 0 14Q-26 14-27 0"
          fill="#d3752d"
        />
        <path d="M-12-7q16-7 26-2" stroke="#ffbf60" strokeWidth="4" />
        <path d="M-16 5l7 7M-6 4l7 9M5 4l9 6" stroke="#ac4e21" />
      </g>
    )
  return (
    <g>
      <path d="M-18-8l10-6 20 3 7 12-6 12-25-2-8-9z" fill={spice[i % 3]} />
      <path d="M-17 4q16 9 34-5l-5 12-23 1Z" fill="#9f381b" stroke="none" />
      <path d="m-9-7 13 1" stroke="#ffb35d" strokeWidth="4" />
    </g>
  )
}

export function Art({
  art = 0,
  url = '',
  name = '',
}: {
  art?: number
  url?: string
  name?: string
}) {
  if (url) return <img className="photo" src={url} alt={name} loading="lazy" />
  const bowl = [4, 6, 8, 11, 12, 0].includes(art)
  const plate = [
    '#f7f4e2',
    '#fff5e0',
    '#fff7dc',
    '#e7ede2',
    '#fff5de',
    '#f8f7df',
  ][art % 6]
  return (
    <div className="art" style={{ background: colors[art] }}>
      <svg
        viewBox="0 0 300 178"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <path d="m-20 125 73-40 100 110H-20" fill="#fff" opacity=".46" />
        {Array.from({ length: 5 }, (_, i) => (
          <path
            key={i}
            d={`M${-65 + i * 19} 89l101 114`}
            stroke="#e39d64"
            strokeWidth={5}
            opacity=".27"
          />
        ))}
        <Star x={49} y={44} s={0.86} c="#fff" />
        <Star x={251} y={115} s={0.64} c="#fff" />
        <Star x={67} y={34} s={0.42} c="#ea9c46" />
        <g
          stroke="#76442b"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g transform="translate(234 71) rotate(38)">
            <path d="M0-72l1 120M13-72 9 48" strokeWidth="7" />
            <path
              d="M0-72l1 120M13-72 9 48"
              strokeWidth="3.2"
              stroke="#d39861"
            />
            <path d="M0-68v16m13-16v16" stroke="#cd4e2d" strokeWidth="5" />
          </g>
          <ellipse
            cx="153"
            cy="136"
            rx="96"
            ry="17"
            stroke="none"
            fill="#946233"
            opacity=".18"
          />
          <g transform={bowl ? 'translate(146 77)' : 'translate(146 93)'}>
            {bowl ? (
              <>
                <ellipse cy={61} rx={44} ry={11} fill={plate} />
                <path d="M-91 0Q-73 68 0 65Q73 68 91 0" fill={plate} />
                <path
                  d="M-79 25Q0 75 79 25M-75 33Q0 81 75 33"
                  stroke="#67979a"
                  fill="none"
                />
              </>
            ) : (
              <ellipse cy={9} rx={100} ry={48} fill="#ddb995" />
            )}
            <ellipse rx={bowl ? 91 : 102} ry={bowl ? 45 : 51} fill={plate} />
            <ellipse
              rx={bowl ? 80 : 85}
              ry="39"
              stroke="#bb875e"
              strokeWidth="1.6"
              fill={art === 12 ? '#ffc451' : bowl ? '#f5af55' : '#ffc37a'}
            />
            <g stroke="#8b471e" strokeWidth="2">
              {pieces.map(([x, y, r], i) => (
                <g transform={`translate(${x} ${y - 6}) rotate(${r})`} key={i}>
                  <Topping art={art} i={i} />
                </g>
              ))}
            </g>
            {Array.from({ length: art === 8 ? 63 : 27 }, (_, i) => {
              const x =
                Math.cos(i * 2.4) * Math.sqrt(i + 1) * (art === 8 ? 8.2 : 12)
              const y =
                Math.sin(i * 2.4) * Math.sqrt(i + 1) * (art === 8 ? 4 : 6) - 9
              return (
                <rect
                  key={i}
                  transform={`translate(${x} ${y}) rotate(${i * 37})`}
                  width={i % 3 ? 5 : 9}
                  height={i % 3 ? 3 : 5}
                  rx="2"
                  fill={
                    i % 3
                      ? '#fff3be'
                      : [5, 7, 9, 10, 11, 12].includes(art)
                        ? '#ee4927'
                        : '#538e37'
                  }
                  stroke="none"
                />
              )
            })}
            {art !== 12 && (
              <g
                transform="translate(0 -31)"
                stroke="#527737"
                strokeWidth="1.8"
              >
                <path
                  d="M0 0Q-22 0-24-14Q-5-16 0 0M0 1Q5-19 20-19Q21-3 0 1"
                  fill="#7db748"
                />
                <path d="m-12-9 12 10 11-12" fill="none" />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  )
}
