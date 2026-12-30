import { Sparkles, X } from 'lucide-react'
import { Listen, voice } from '../atlas/Reading'

function LittleWorld() {
  return (
    <svg className="little-world" viewBox="0 0 360 194" aria-hidden="true">
      <defs>
        <radialGradient id="ocean" cx=".32" cy=".18" r=".85">
          <stop stopColor="#9bd9e4" />
          <stop offset="1" stopColor="#397ab7" />
        </radialGradient>
        <linearGradient id="meadow" x2=".6" y2="1">
          <stop stopColor="#c3df96" />
          <stop offset="1" stopColor="#369688" />
        </linearGradient>
        <linearGradient id="summit" x2=".24" y2="1">
          <stop stopColor="#fff0aa" />
          <stop offset="1" stopColor="#db955b" />
        </linearGradient>
        <clipPath id="round-world">
          <circle cx="180" cy="91" r="76" />
        </clipPath>
        <path
          id="glint"
          d="M0 -13Q1 -1 12 0Q1 1 0 13Q-1 1 -12 0Q-1 -1 0 -13"
          fill="#ffda7c"
        />
      </defs>
      <g fill="#aaceda">
        {[
          [25, 99],
          [82, 68],
          [111, 18],
          [205, 6],
          [312, 93],
          [227, 166],
          [302, 147],
          [77, 153],
          [151, 173],
          [340, 51],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={x % 3 === 0 ? 1.6 : 1} />
        ))}
      </g>
      <use href="#glint" x="65" y="40" />
      <use href="#glint" x="286" y="124" />
      <g
        transform="rotate(-22 180 91)"
        fill="none"
        stroke="#edce87"
        strokeWidth="1.4"
      >
        <ellipse
          cx="180"
          cy="91"
          rx="144"
          ry="32"
          strokeDasharray="3 6"
          opacity=".72"
        />
      </g>
      <circle cx="180" cy="91" r="81" fill="#97dfdc" opacity=".1" />
      <g clipPath="url(#round-world)">
        <circle cx="180" cy="91" r="76" fill="url(#ocean)" />
        <path
          fill="url(#meadow)"
          d="M95 14H162Q211 42 175 64T170 102Q190 110 162 126T154 174L91 146ZM237 16Q203 34 219 56Q227 70 205 88Q182 101 204 125Q210 135 187 172L262 169V13Z"
        />
        <path
          fill="#317f74"
          d="M98 76L121 45L146 78L163 59L187 83Q145 98 98 76Z"
        />
        <path
          fill="url(#summit)"
          d="M115 75L140 35L155 55L164 45L183 80Q152 91 115 75ZM200 137L226 99L240 120L248 109L267 142Z"
        />
        <path
          fill="#fff9df"
          d="M130 51L140 35L151 50L141 46L137 53ZM216 114L226 99L236 114L226 110L222 116Z"
        />
        <path
          fill="#42917a"
          d="M93 63Q135 91 185 79Q166 102 93 90ZM202 136L238 128L264 139L206 151Z"
        />
        <path
          d="M179 122l7 -3m-4 14l8 -4m0 -72l8 -4"
          stroke="#b8e3ed"
          strokeLinecap="round"
          strokeWidth="2"
        />
      </g>
      <path
        d="M36 91a144 32 0 0 0 288 0"
        transform="rotate(-22 180 91)"
        fill="none"
        stroke="#f4d17a"
        strokeWidth="1.7"
      />
      <circle cx="276" cy="25" r="15" fill="#d59e60" />
      <circle cx="274" cy="23" r="14" fill="#f6da98" />
    </svg>
  )
}

const steps = [
  [
    'Build it',
    'Layer by layer.',
    <g>
      <circle cx="36" cy="31" r="27" fill="#57a291" />
      <circle cx="36" cy="31" r="21" fill="#e2845a" />
      <circle cx="36" cy="31" r="15" fill="#f0b966" />
      <circle cx="36" cy="31" r="8" fill="#ffeaa9" />
      <path fill="#398073" d="M36 4A27 27 0 0 1 63 31H36Z" />
    </g>,
  ],
  [
    'Shape it',
    'Make mountains and seas.',
    <g>
      <circle cx="36" cy="31" r="27" fill="#89c9df" />
      <path
        fill="#609578"
        d="M10 37L24 19L38 36L46 26L62 38A27 27 0 0 1 10 37"
      />
      <path fill="#efbf72" d="M27 35L44 10L60 35L44 28Z" />
      <path fill="white" d="M37 20L44 10L51 20L44 17Z" />
      <path fill="#4594bb" d="M13 44Q24 39 36 44T60 44A27 27 0 0 1 13 44" />
    </g>,
  ],
  [
    'Make it yours',
    'Name your world.',
    <g>
      <circle cx="36" cy="31" r="24" fill="#6bb7d5" />
      <path
        fill="#68a98a"
        d="M13 26Q23 0 44 10Q26 25 32 33T24 51Q27 31 13 26M56 18Q67 41 47 50Q53 36 45 32T56 18"
      />
      <ellipse
        cx="36"
        cy="31"
        rx="34"
        ry="9"
        transform="rotate(-27 36 31)"
        stroke="#daa750"
        strokeWidth="2"
        fill="none"
      />
      <path fill="#d59e40" d="M61 0L63 8L71 10L63 12L61 20L59 12L51 10L59 8Z" />
    </g>,
  ],
] as const

export function Welcome({
  hiddenNextTime,
  toggle,
  begin,
}: {
  hiddenNextTime: boolean
  toggle: () => void
  begin: () => void
}) {
  return (
    <section className="craft craft-welcome" aria-labelledby="welcome-title">
      <div className="craft-top">
        <button aria-label="Close Planetcraft" onClick={() => history.back()}>
          <X />
        </button>
        Little Atlas
      </div>
      <div className="welcome-book">
        <LittleWorld />
        <div className="welcome-page">
          <svg
            className="page-edge"
            viewBox="0 0 360 16"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 7C105 -7 231 24 360 7V16H0Z" fill="var(--paper)" />
          </svg>
          <small>A little world of your own</small>
          <h1 id="welcome-title">Welcome to Planetcraft!</h1>
          <p>Every great world begins with a little imagination.</p>
          <div className="welcome-steps">
            {steps.map(([title, text, art]) => (
              <div key={title}>
                <svg viewBox="0 0 72 62" aria-hidden="true">
                  {art}
                </svg>
                <b>{title}</b>
                {text}
              </div>
            ))}
          </div>
          <Listen id="planetcraft.welcome" label="Read Aloud" />
          <button
            className="build-world"
            onClick={() => {
              voice.stop('planetcraft.welcome')
              begin()
            }}
          >
            <Sparkles size={20} />
            Let’s build a planet!
          </button>
          <label>
            <input type="checkbox" checked={hiddenNextTime} onChange={toggle} />
            Don’t show this again
          </label>
        </div>
      </div>
      <p>Imagine it. Shape it. Make it yours.</p>
    </section>
  )
}
