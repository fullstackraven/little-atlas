import type { Destination } from './destinations'
import { Landscape } from './Art'

function Trees({ jungle }: { jungle: boolean }) {
  return (
    <>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(450) scale(-1 1)' : ''}>
          {Array.from({ length: 15 }, (_, i) => {
            const x = i * 9,
              y = 206 - ((i * 31) % 32)
            return (
              <g
                key={i}
                transform={
                  'translate(' +
                  x +
                  ' ' +
                  y +
                  ') scale(' +
                  (1.45 - i * 0.074) +
                  ')'
                }
                fill={['#173e40', '#256054', '#398066', '#1c5250'][i % 4]}
              >
                {jungle ? (
                  <>
                    <path d="M-5 23L-1 -67H4L6 23Z" />
                    <circle cy="-61" r="27" />
                    <circle cx="18" cy="-57" r="18" />
                    <circle cx="-17" cy="-60" r="20" />
                  </>
                ) : (
                  <path d="M0 -91L-12 -56H-7L-20 -31H-11L-25 -4H-3V11H3V-4H25L11 -31H20L7 -56H12Z" />
                )}
              </g>
            )
          })}
          <path d="M0 157Q65 201 158 220H0Z" fill="#183e3e" />
          {jungle &&
            Array.from({ length: 8 }, (_, i) => (
              <ellipse
                key={i}
                transform={
                  'translate(' +
                  i * 16 +
                  ' 212) rotate(' +
                  (((i * 35) % 95) - 32) +
                  ')'
                }
                ry={48 - i * 3}
                rx="10"
                fill={i % 2 ? '#59a36b' : '#91bc63'}
              />
            ))}
        </g>
      ))}
    </>
  )
}
export function Postcard({
  place,
  featured = false,
}: {
  place: Destination
  featured?: boolean
}) {
  if (place.postcard || featured)
    return (
      <div className="art postcard">
        {place.postcard ? (
          <img
            loading="lazy"
            src={'./' + place.postcard}
            alt={'Illustration of ' + place.name}
          />
        ) : (
          <Scene place={place} featured />
        )}
        <img loading="lazy" src={'./locators/' + place.id + '.webp'} alt="" />
      </div>
    )
  return <Scene place={place} />
}

function Scene({
  place,
  featured = false,
}: {
  place: Destination
  featured?: boolean
}) {
  const { id, category } = place
  const seed = [...id].reduce((n, c) => n + c.charCodeAt(0), 0)
  const dry = category === 'Deserts' || id === 'nile' || id === 'canyon'
  const cold = ['antarctica', 'greenland', 'baikal', 'iceland'].includes(id)
  const forest = category === 'Forests'
  const mountain = category === 'Mountains'
  const sea = ['reef', 'trench'].includes(id)
  const trees =
    forest ||
    [
      'rockies',
      'alps',
      'baikal',
      'great-lakes',
      'yangtze',
      'amazon',
      'mississippi',
    ].includes(id)
  const ground = dry
    ? '#cf8051'
    : cold
      ? '#a0cede'
      : forest
        ? '#4b956e'
        : '#769d83'
  const x = (seed % 270) + 81
  return (
    <svg
      className="art"
      viewBox="0 0 450 220"
      preserveAspectRatio={featured ? 'xMidYMid slice' : undefined}
      role="img"
      aria-label={'Illustration of ' + place.name}
    >
      <rect
        width="450"
        height="220"
        fill={
          dry ? '#f6d09a' : cold ? '#94cedc' : mountain ? '#84c2d7' : '#b4ded4'
        }
      />
      <circle cx={x} cy="59" r="36" fill="#ffedba" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          transform={
            'translate(' + ((seed + i * 121) % 360) + ' ' + (30 + i * 19) + ')'
          }
          fill="#fff7df"
          opacity=".86"
          d="M0 9Q9 -1 29 1Q44 -18 61 -1Q80 -2 86 9Z"
        />
      ))}
      {mountain ? (
        <>
          <Landscape seed={seed} type="mountain" />
          {id === 'everest' || id === 'andes' ? (
            <>
              <path
                fill="#c6e3ec"
                d="M0 220L119 136 213 190 340 113 450 178V220Z"
              />
              <path fill="#62859c" d="M0 220L119 136 86 209 243 166 328 219Z" />
              <path fill="#284865" d="M235 220L450 144V220Z" />
            </>
          ) : null}
        </>
      ) : (
        <>
          <path
            fill={cold ? '#6891b1' : dry ? '#cf8858' : '#6e9d92'}
            d={`M0 113L76 72 133 105 ${x} 66 298 98 374 66 450 114V220H0Z`}
          />
          {cold && (
            <path
              fill="#fffdf2"
              d={`M0 113L76 72 133 105 ${x} 66 298 98 374 66 450 114 382 90 343 102 320 94 260 113 125 116 76 91Z`}
            />
          )}
          <path fill={ground} d="M0 115Q115 89 191 120Q305 144 450 85V220H0Z" />
          {category === 'Deserts' ? (
            <>
              <path
                fill={id === 'gobi' ? '#dbb984' : '#f3b652'}
                d={`M0 116Q95 168 ${x} 80Q304 151 450 107V220H0Z`}
              />
              <path
                fill="#c47744"
                d={`M${x} 80Q223 132 44 179L0 116Q95 168 ${x} 80`}
              />
              <path
                fill={id === 'atacama' ? '#cc6841' : '#e79946'}
                d="M0 194Q139 196 338 119Q366 158 450 155V220H0Z"
              />
              <path
                fill="#a8573e"
                d="M338 119Q321 167 450 181V155Q366 158 338 119"
              />
              <path fill="#ffe2a4" d="M0 169Q102 160 307 220H0Z" />
              {id !== 'sahara' &&
                Array.from({ length: 22 }, (_, i) => (
                  <path
                    key={i}
                    transform={
                      'translate(' + i * 23 + ' ' + (179 + ((i * i) % 40)) + ')'
                    }
                    fill="#94553e"
                    d="M0 0l4 -5 8 1 4 4Z"
                  />
                ))}
              {id === 'atacama' && (
                <path fill="#fff6df" d="M93 152L311 148 268 156 165 159Z" />
              )}
            </>
          ) : category === 'Rivers' || forest || id === 'canyon' ? (
            <>
              <path
                fill={dry ? '#e9b166' : '#93b971'}
                d="M0 156Q164 103 269 131T450 129V220H0Z"
              />
              <path
                fill={dry ? '#98ad5c' : '#518e68'}
                d={`M${x} 117Q433 126 228 153T355 220H45Q-12 179 178 146T${x} 117`}
              />
              <path
                fill={forest ? '#56a798' : '#3b94af'}
                d={`M${x} 117Q405 126 218 153T295 220H93Q28 178 186 149T${x} 117`}
              />
              <path
                fill="none"
                stroke="#e3f5dc"
                strokeWidth="2"
                d={`M${x} 117Q414 126 211 153T254 220`}
              />
              {['canyon', 'yangtze'].includes(id) &&
                [0, 1].map((i) => (
                  <g
                    key={i}
                    transform={
                      i ? 'translate(450 0) scale(-1 1) translate(-40 16)' : ''
                    }
                  >
                    <path
                      fill={dry ? '#ae5340' : '#345f5b'}
                      d="M0 42H98L109 96H152L154 121L192 137L158 148H120L87 175L0 191Z"
                    />
                    <path
                      fill={dry ? '#e08855' : '#628978'}
                      d="M0 42H73L80 91L54 124L0 116ZM0 132L132 112L157 138L0 157Z"
                    />
                    <path
                      fill={dry ? '#6f3d39' : '#254749'}
                      d="M0 151H59L86 186L120 206V220H0Z"
                    />
                  </g>
                ))}
            </>
          ) : (
            <>
              <rect
                y="130"
                width="450"
                height="90"
                fill={cold ? '#3f7fa7' : '#3d9cb1'}
              />
              {['galapagos', 'iceland'].includes(id) && (
                <>
                  <path fill="#354e59" d="M22 147L169 60H221L351 147Z" />
                  <path
                    fill={cold ? '#e6f4ee' : '#86a361'}
                    d="M102 99L169 60H221L277 98L207 74L173 80Z"
                  />
                  {cold && (
                    <path
                      fill="#f48445"
                      d="M162 63L195 67 176 91 189 113 125 147H157L202 114 185 91 215 63Z"
                    />
                  )}
                </>
              )}
              {cold && id !== 'iceland' && (
                <>
                  <path
                    fill="#b9e7ef"
                    d={`M${x - 65} 158l38 -65 58 -17 28 53 49 31Z`}
                  />
                  <path
                    fill="#f6fff9"
                    d={`M${x - 65} 158l38 -65 58 -17 -45 36 -16 46Z`}
                  />
                </>
              )}
              {Array.from({ length: 24 }, (_, i) => (
                <rect
                  key={i}
                  x={(i * 61 + seed) % 450}
                  y={145 + ((i * 17) % 75)}
                  width={9 + (i % 4) * 6}
                  height="2"
                  fill="#def5ec"
                  opacity=".55"
                />
              ))}
              {id === 'falls' && (
                <>
                  <rect y="102" width="450" height="118" fill="#376651" />
                  <path fill="#d7f6f5" d="M28 102H415L380 220H49Z" />
                  {Array.from({ length: 15 }, (_, i) => (
                    <path
                      key={i}
                      d={`M${38 + i * 24} 103l15 111 5 -111`}
                      fill="#8fcfd8"
                    />
                  ))}
                  {Array.from({ length: 16 }, (_, i) => (
                    <circle
                      key={i}
                      cx={i * 29}
                      cy={220 - ((i * i) % 21)}
                      r="36"
                      fill="white"
                      opacity=".65"
                    />
                  ))}
                </>
              )}
            </>
          )}
        </>
      )}
      {trees && <Trees jungle={forest || id === 'amazon'} />}
      {sea && (
        <>
          <rect width="450" height="220" fill="#236d90" />
          <path fill="#38b3b3" d="M0 0H450V35Q326 70 176 38T0 45Z" />
          <path
            d="M82 0L8 220H122L129 0ZM200 0L169 220H212Z"
            fill="#daeecb"
            opacity=".18"
          />
          {id === 'trench' ? (
            <>
              <path
                d="M0 56L85 76L207 206L341 86L450 68V220H0Z"
                fill="#113453"
              />
              <path
                d="M0 112L109 147L186 220H0ZM450 124L322 154L261 220H450Z"
                fill="#09253c"
              />
            </>
          ) : (
            Array.from({ length: 14 }, (_, i) => (
              <path
                key={i}
                transform={
                  'translate(' +
                  i * 36 +
                  ' 230) scale(' +
                  (1 + ((i * i) % 7) * 0.11) +
                  ')'
                }
                fill="none"
                stroke={['#ef8870', '#efba61', '#9f5873'][i % 3]}
                strokeWidth="9"
                strokeLinecap="round"
                d="M0 0V-57M0 -26L-17 -37V-66M0 -46L18 -59V-76"
              />
            ))
          )}
          {[0, 1, 2].map((i) => (
            <g
              key={i}
              transform={
                'translate(' + (190 + i * 50) + ' ' + (63 + i * i * 12) + ')'
              }
            >
              <path fill="#ffcf69" d="M0 0Q19 -20 40 0Q19 20 0 0L-12 10V-10Z" />
              <circle cx="30" cy="-2" r="2" fill="#143449" />
            </g>
          ))}
        </>
      )}
      {!sea && (
        <path
          d="M55 46q8 -3 14 4q4 -8 13 -9M84 50q6 -1 10 4q5 -7 10 -6"
          stroke="#2e5060"
          strokeWidth="2"
          fill="none"
        />
      )}
      {id === 'rockies' && (
        <path fill="#60bec7" d="M108 181L287 172 348 195 181 201Z" />
      )}
      {id === 'alps' && (
        <g transform="translate(271 170)">
          <path fill="#fbdda8" d="M0 0L18 -18 36 0V22H0Z" />
          <path fill="#ab533c" d="M-6 1L18 -23 42 1H35L18 -15 2 1Z" />
          <rect x="14" y="7" width="8" height="15" fill="#784431" />
        </g>
      )}
      {id === 'andes' && (
        <path fill="#af7550" d="M0 172L90 149 165 201 271 163 450 189V220H0Z" />
      )}
      {id === 'mississippi' && (
        <path
          fill="none"
          stroke="#923e32"
          strokeWidth="6"
          d="M111 196L111 154Q153 206 206 154V195M86 183H242"
        />
      )}
      {id === 'great-lakes' && (
        <g transform="translate(228 158)">
          <path fill="#fff8eb" d="M0 0V-60L-41 0ZM6 0V-39L28 0Z" />
          <path fill="#cb6248" d="M-47 6H37L20 18H-32Z" />
        </g>
      )}
      {id === 'congo' && (
        <path fill="#5d9160" d="M0 154C129 140 253 217 450 136V220H0Z" />
      )}
      {!featured && (
        <g>
          <circle cx="398" cy="52" r="41" fill="#fff9ed" />
          <image
            href={'./locators/' + id + '.webp'}
            x="360"
            y="14"
            width="76"
            height="76"
          />
          <circle
            cx="398"
            cy="52"
            r="5.8"
            fill="#c84032"
            stroke="white"
            strokeWidth="2.4"
          />
        </g>
      )}
    </svg>
  )
}
