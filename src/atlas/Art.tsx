import { ScienceArt } from './ScienceArt'
import { useState, type Ref } from 'react'

const directions = ['N', 'E', 'S', 'W']

export function Art({ id, rose }: { id: string; rose?: Ref<SVGGElement> }) {
  const globe = (style = 'basic', x = 225, y = 110, r = 86) => (
    <image
      href={'./styles/' + style + '-preview.webp'}
      x={x - r}
      y={y - r}
      width={r * 2}
      height={r * 2}
    />
  )
  const space =
    id === 'solar' ||
    id === 'field' ||
    id === 'inside' ||
    id === 'motion' ||
    id === 'planet'
  return (
    <svg
      className="art"
      viewBox="0 0 450 220"
      role="img"
      aria-label={
        (
          {
            volcano:
              'A cutaway volcano with red magma rising through layers of rock to the crater',
            plates: 'An ocean plate sinking beneath a continental plate',
            field: 'Magnetic loops around Earth',
            solar: 'The Sun and eight planets in order',
            inside:
              'Earth cut open to show a thin crust, thick mantle and two parts of the core',
            planet: 'Earth in space',
            continents: 'World map showing land and oceans',
            oceans: 'Waves and a sailboat',
            countries: 'A political globe and flags',
            directions: 'Compass rose',
            poles: 'Icebergs in polar waters',
            halves: 'A globe divided at the Equator',
            land: 'A river flowing down to the plains',
            motion:
              'Orbit around the Sun and tilted spin axis beside a perpendicular guide, sizes and distances exaggerated',
            maps: 'Flat world map and globe with river, mountain and town symbols',
          } as Record<string, string>
        )[id]
      }
    >
      <rect
        width="450"
        height="220"
        fill={
          space
            ? '#163452'
            : id === 'poles'
              ? '#b3dce8'
              : id === 'directions'
                ? '#f5d89e'
                : '#bce1dc'
        }
      />
      {space ? (
        Array.from({ length: 38 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 137) % 447}
            cy={(i * i * 73) % 218}
            r={i % 5 === 0 ? 2 : 1}
            fill="#ffedbd"
          />
        ))
      ) : (
        <>
          <circle cx={345} cy={49} r={30} fill="#ffe394" />
          {[30, 267, 369].map((x, i) => (
            <path
              key={x}
              transform={'translate(' + x + ' ' + (36 + i * 19) + ')'}
              d="M0 10Q2 -1 14 0Q28 -22 42 1Q60 -1 61 10Z"
              fill="#fff8e8"
              opacity=".84"
            />
          ))}
        </>
      )}
      <ScienceArt id={id} />
      {id === 'inside' && (
        <>
          {globe('basic', 225, 110, 97)}
          <g transform="translate(225 110)">
            {[
              ['#976345', 96],
              ['#ec6931', 91],
              ['#ffb12a', 52],
            ].map(([fill, r]) => (
              <path
                key={fill}
                fill={String(fill)}
                d={`M0 -${r} A${r} ${r} 0 0 1 0 ${r} A${Number(r) * 0.25} ${r} 0 0 1 0 -${r}`}
              />
            ))}
            <path
              d="M0 -96V96A24 96 0 0 1 0 -96"
              fill="#632713"
              opacity=".42"
            />
            <circle r="19" fill="#ffde62" />
            <circle cx="-4" cy="-4" r="14" fill="#fff09d" />
          </g>
        </>
      )}
      {id === 'planet' && (
        <>
          <circle cx="225" cy="110" r="100" fill="#326281" />
          {globe('basic', 225, 110, 96)}
          <path
            d="M136 127C-50 229 560 52 316 83"
            stroke="#c4eeff"
            fill="none"
            strokeWidth="2"
            strokeDasharray="5 6"
          />
          <circle cx="107" cy="150" r="7" fill="#f5b972" />
        </>
      )}
      {id === 'motion' && (
        <g fill="#fff5dd" fontWeight="850" fontSize="13">
          <ellipse
            cx="112"
            cy="102"
            rx="93"
            ry="68"
            stroke="#e4edf3"
            strokeDasharray="5 4"
            fill="none"
          />
          <circle cx="112" cy="102" r="36" fill="#ffbc59" />
          {globe('basic', 190, 66, 19)}
          <text x="112" y="107" textAnchor="middle" fill="#633a20">
            Sun
          </text>
          <text x="111" y="204" textAnchor="middle">
            One year
          </text>
          <path d="M337 13V188" stroke="#fff" strokeDasharray="4 4" />
          <g transform="rotate(23.4 337 101)">
            {globe('basic', 337, 101, 58)}
            <path d="M337 8V191" stroke="#f9cd73" strokeWidth="3" />
          </g>
          <path d="M337 45A56 56 0 0 1 359 50" stroke="white" fill="none" />
          <text x="375" y="42">
            23.4°
          </text>
          <text x="337" y="207" textAnchor="middle">
            Tilt of the axis
          </text>
        </g>
      )}
      {id === 'directions' && (
        <g transform="translate(225 110)">
          <CompassRose rose={rose} />
        </g>
      )}
      {id === 'halves' && (
        <>
          {globe('basic', 225, 110, 101)}
          <path
            d="M128 109 Q225 149 322 109"
            fill="none"
            stroke="#fff4aa"
            strokeWidth="4"
          />
          <text x="326" y="114" fill="#14283f" fontWeight="900">
            Equator
          </text>
        </>
      )}
      {id === 'countries' && (
        <>
          {globe('countries', 225, 110, 103)}
          <path d="M55 158V61M351 158V61" stroke="#244155" strokeWidth="4" />
          <path d="M57 63h47v31H57Z" fill="white" />
          <circle cx="80" cy="78" r="9" fill="#ba2343" />
          <path d="M353 63h48v32h-48Z" fill="#c44439" />
          <path d="M353 63h48v16h-48Z" fill="white" />
        </>
      )}
      {id === 'continents' && (
        <image href="./flat.webp" x="19" y="7" width="412" height="206" />
      )}
      {id === 'maps' && (
        <>
          <image href="./flat.webp" x="22" y="37" width="240" height="120" />
          {globe('basic', 356, 95, 75)}
          <g fill="#183952" fontWeight="900">
            <path
              d="M52 192q12-14 24 0t24 0"
              fill="none"
              stroke="#388cb6"
              strokeWidth="4"
            />
            <text x="108" y="197">
              River
            </text>
            <path d="M183 198l10 -18 10 18" />
            <text x="210" y="197">
              Mountain
            </text>
            <circle cx="329" cy="192" r="6" />
            <text x="344" y="197">
              Town
            </text>
          </g>
        </>
      )}
      {id === 'poles' && (
        <>
          <path
            fill="#5988ad"
            d="M0 146L97 38 190 124 240 86 340 137 406 67 450 120V220H0Z"
          />
          <path fill="#fff" d="M0 140L97 38 184 119 110 86 97 112 81 81Z" />
          <path fill="#37789a" d="M0 145H450V220H0Z" />
          <path
            fill="#91cee3"
            d="M112 165L151 82 207 55 253 75 269 123 320 140 349 166Z"
          />
          <path
            fill="#fffdf0"
            d="M112 165L151 82 207 55 253 75 181 101 145 165Z"
          />
          <path
            fill="#d4f1f4"
            d="M69 178H171L162 186H47ZM323 194H411L387 199H294Z"
          />
        </>
      )}
      {id === 'oceans' && (
        <>
          <path fill="#f7f4dd" d="M233 28V132H145Z" />
          <path fill="#e6754d" d="M239 54L297 132H239Z" />
          <path fill="#794834" d="M130 140H310L282 163H161Z" />
          {['#4586a5', '#52b6c6', '#31749b', '#224e73'].map((color, i) => (
            <path
              key={color}
              transform={'translate(' + -i * 24 + ' ' + (147 + i * 19) + ')'}
              fill={color}
              d="M0 0q33 -17 66 0t66 0t66 0t66 0t66 0t66 0t66 0t66 0V100H0Z"
            />
          ))}
        </>
      )}
      {id === 'land' && <Landscape type="mountain" seed={0} />}
    </svg>
  )
}

export function CompassRose({
  rose,
  overlay = false,
}: {
  rose?: Ref<SVGGElement>
  overlay?: boolean
}) {
  return (
    <>
      <circle
        fillOpacity={overlay ? 0.84 : 1}
        r="100"
        fill="#fff8df"
        stroke="#c48b4e"
        strokeWidth="5"
      />
      <circle
        r="70"
        fill="none"
        stroke="#97bab0"
        strokeWidth="2"
        strokeDasharray="2 5"
      />
      <g ref={rose}>
        {directions.map((d, i) => (
          <g key={d} transform={'rotate(' + i * 90 + ')'}>
            <path
              d="M-15 -15L0 -67L15 -15L0 0Z"
              fill={i ? '#326067' : '#cf5d43'}
            />
            <path d="M0 -65L14 -15L0 0" fill={i ? '#81aca4' : '#ffa881'} />
            <text
              y="-76"
              transform={'rotate(' + -i * 90 + ' 0 -83)'}
              fontSize="20"
              fontWeight="950"
              textAnchor="middle"
              fill="#183654"
            >
              {d}
            </text>
          </g>
        ))}
      </g>
      <circle r="8" fill="#edb450" />

      {rose && (
        <path
          d="M-7 -109H7L0 -98Z"
          fill={overlay ? 'white' : '#183654'}
          stroke="#183654"
          strokeWidth={overlay ? 1 : 0}
        />
      )}
    </>
  )
}
export function Landscape({ type, seed }: { type: string; seed: number }) {
  const x = 130 + (seed % 5) * 30
  return (
    <g>
      <path
        fill={'#abcdb1'}
        d="M0 138L67 66 123 115 211 92 299 125 373 71 450 136V220H0Z"
      />
      <path
        fill="#537b87"
        d={`M0 164L${x} 22 325 157 382 104 450 151V220H0Z`}
      />
      <path fill="#355267" d={`M${x} 22L325 157H${x + 37}L${x - 12} 101Z`} />
      <path
        fill="#fff9e9"
        d={`M${x - 65} ${22 + 9230 / x}L${x} 22L${x + (325 - x) * 0.42} 79L${x + 28} 66L${x + 15} 93L${x - 10} 67Z`}
      />
      <path fill="#789e61" d="M0 119Q170 187 310 140T450 130V220H0Z" />
      <path fill="#b4c97a" d="M0 208Q149 138 295 159T450 151V220H0Z" />
      <path
        fill="#5aaec7"
        d="M216 149Q359 165 220 179T294 220H105Q25 190 184 173T216 149"
      />
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          transform={
            'translate(' +
            (i % 2 ? i * 6 : 445 - i * 7) +
            ' ' +
            (165 + ((i * i) % 66)) +
            ') scale(' +
            (i * 0.043 + 0.25) +
            ')'
          }
          fill={i % 3 ? '#214e48' : '#33715b'}
          d="M0 -63L-17 -26H-10L-23 0H23L10 -26H17Z"
        />
      ))}
      {type === 'mountain' && (
        <path d="M0 197Q40 183 94 220H0Z" fill="#214a43" />
      )}
    </g>
  )
}

export function Sunlight() {
  const [hour, set] = useState(0)
  const angle = (hour * Math.PI) / 2
  const stage = ['Noon', 'Sunset', 'Midnight', 'Sunrise'][hour]
  return (
    <div className="sunlight">
      <svg
        viewBox="0 0 400 172"
        className="art"
        role="img"
        aria-label="Looking down from above the North Pole. Light comes from the left. The red dot moves counterclockwise with Earth."
      >
        <rect width="400" height="172" fill="#163452" />
        <circle cx="45" cy="86" r="36" fill="#ffd06d" />
        {[58, 86, 114].map((y) => (
          <path
            key={y}
            fill="none"
            stroke="#ffd06d"
            strokeWidth="3"
            d={'M95 ' + y + 'h64m-8 -6l8 6 -8 6'}
          />
        ))}
        <circle cx="250" cy="86" r="72" fill="#74c0d6" />
        <path d="M250 14a72 72 0 0 1 0 144Z" fill="#0b2141" />
        <circle
          cx="250"
          cy="86"
          r="54"
          stroke="white"
          opacity=".7"
          fill="none"
          strokeDasharray="4 5"
        />
        <circle
          cx={250 - 54 * Math.cos(angle)}
          cy={86 + 54 * Math.sin(angle)}
          r="9"
          fill="#d35335"
          stroke="white"
          strokeWidth="3"
        />
        <text x="250" y="91" textAnchor="middle" fill="white" fontWeight="900">
          N
        </text>
      </svg>
      <p>
        Imagine looking down from above the North Pole. The dot is home. Watch
        it turn into the dark and back into the light.
      </p>
      <div className="actions">
        <b aria-live="polite">{stage}</b>
        <button className="listen" onClick={() => set((hour + 1) % 4)}>
          Turn a quarter
        </button>
      </div>
    </div>
  )
}
