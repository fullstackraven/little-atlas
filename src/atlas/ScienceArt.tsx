export function ScienceArt({ id }: { id: string }) {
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
