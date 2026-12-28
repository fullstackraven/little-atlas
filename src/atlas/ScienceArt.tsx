export function ScienceArt({ id }: { id: string }) {
  if (id === 'volcano')
    return (
      <>
        <rect width="450" height="220" fill="#abd6dd" />
        <circle cx="81" cy="48" r="29" fill="#ffe5a0" />
        <path d="M0 105L82 65 148 109 364 68 450 96V165H0" fill="#759fa1" />
        <path d="M0 115Q80 86 165 134L364 95 450 120V168H0" fill="#527f71" />
        <path
          d="M0 142Q134 145 210 59L239 60Q336 146 450 139V220H0"
          fill="#65443d"
        />
        <path
          d="M0 167Q95 178 184 159T450 169V198Q290 184 200 199T0 196"
          fill="#975940"
        />
        <path
          d="M0 146Q115 151 221 74 321 152 450 142V157Q337 163 220 95 112 164 0 160"
          fill="#d98c52"
        />
        <path
          d="M75 153Q170 143 222 110 316 150 370 153L220 131Z"
          fill="#bd734b"
        />
        <path
          d="M0 135Q120 144 210 56L225 59Q119 154 0 151M235 64L240 56Q345 143 450 131V150Q315 148 235 64"
          fill="#809653"
        />
        <path
          d="M219 180Q232 146 220 117L225 58 203 66 177 84 151 92M222 123L274 101 291 101"
          fill="none"
          stroke="#ff692d"
          strokeWidth="12"
          strokeLinejoin="round"
        />
        <path
          d="M221 177Q233 146 220 117L225 59"
          fill="none"
          stroke="#ffca52"
          strokeWidth="5"
        />
        <path
          d="M174 181Q167 164 214 164T276 182Q257 213 220 198T174 181"
          fill="#fc682b"
        />
        <ellipse cx="221" cy="179" rx="32" ry="9" fill="#ffbd4b" />
        <path
          d="M217 48Q191 28 216 23Q204 3 236 8Q268 -8 287 13Q308 8 315 29Q293 40 272 31Q249 43 239 36L233 50"
          fill="#f4eee2"
        />
        <path
          d="M222 48Q199 37 221 28Q245 15 249 31Q230 32 228 49"
          fill="#b6afa4"
        />
      </>
    )
  if (id === 'plates')
    return (
      <>
        <path fill="#d8a26b" d="M0 98H450V220H0Z" />
        <path fill="#e87541" d="M0 167Q80 146 178 170T450 153V220H0Z" />
        <path fill="#377caa" d="M0 72Q60 85 151 74L197 115H0Z" />
        <path
          fill="#255266"
          d="M0 102H142Q198 105 252 220H210Q166 124 132 124H0Z"
        />
        <path fill="#875741" d="M152 98L236 70L450 78V117L258 114L197 141Z" />
        <path
          fill="#82a662"
          d="M152 98L203 77L233 41L255 59L291 10L333 60L362 46L395 74L450 64V91L222 99Z"
        />
        <path
          fill="#486849"
          d="M291 10L282 68L247 95L333 60Z M362 46L345 88L395 74Z"
        />
        <path fill="#fffbea" d="M261 51L291 10L319 43L295 34L284 44L278 38Z" />
        <path
          stroke="#fff7cc"
          strokeWidth="6"
          fill="none"
          d="M48 141H136M119 129L136 141L119 153M395 132H307M324 120L307 132L324 144"
        />
      </>
    )
  if (id === 'field')
    return (
      <g transform="rotate(-11 225 110)">
        {[61, 96, 137, 177].map((r) => (
          <ellipse
            key={r}
            cx="225"
            cy="110"
            rx={r}
            ry={66 + r * 0.16}
            fill="none"
            stroke="#76d6dc"
            strokeWidth="2"
          />
        ))}
        <image
          href="./styles/basic-preview.webp"
          x="165"
          y="50"
          width="120"
          height="120"
        />
        <path
          stroke="#ffce75"
          strokeDasharray="4 4"
          strokeWidth="3"
          d="M225 12V52M225 168V208"
        />
      </g>
    )
  if (id === 'solar')
    return (
      <>
        {[60, 105, 152, 192, 228, 278, 325, 376].map((r) => (
          <ellipse
            key={r}
            cx="48"
            cy="110"
            rx={r}
            ry={r * 0.42}
            fill="none"
            stroke="#bbdaed"
            opacity=".32"
          />
        ))}
        {[
          '#ffbf43',
          '#caa590',
          '#ecd488',
          '#459fd2',
          '#dc7647',
          '#e5b58f',
          '#f7dc9c',
          '#9fe3e0',
          '#669bd8',
        ].map((c, i) => (
          <g
            key={c}
            transform={`translate(${[48, 108, 153, 200, 240, 276, 326, 373, 424][i]} ${110 + 12 * Math.sin(i * 2)})`}
          >
            <circle r={[42, 6, 11, 12, 8, 23, 18, 13, 12][i]} fill={c} />
            {i === 3 && (
              <image
                href="./styles/basic-preview.webp"
                x="-12"
                y="-12"
                width="24"
                height="24"
              />
            )}
            {i === 5 && (
              <path
                d="M-21 -8Q0 0 21 -8M-21 6Q0 14 21 6"
                stroke="#ac6c48"
                strokeWidth="5"
                fill="none"
              />
            )}
            {i === 6 && (
              <ellipse
                transform="rotate(-26)"
                rx="28"
                ry="6"
                fill="none"
                stroke="#dac28c"
                strokeWidth="5"
              />
            )}
          </g>
        ))}
      </>
    )
  return null
}
