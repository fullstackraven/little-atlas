import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Earth,
  History,
  Moon,
  Orbit,
  RotateCw,
  Ruler,
  Sun,
} from 'lucide-react'
import { chapters, challenge, facts } from './homePlanet'
import { topics } from './topics'
import { Art } from './Art'
import { Listen } from './Reading'
import { Text } from './Measure'
import photos from './photos.json'
import './earthLesson.css'

const icons = [Sun, Ruler, Clock3, CalendarDays, Moon, History]
const base = import.meta.env.BASE_URL
const globe = base + 'styles/basic-preview.webp'
function Album({ places }: { places: (keyof typeof photos)[] }) {
  return (
    <div className="earth-album">
      {places.map((place) => {
        const p = photos[place][0]
        return (
          <figure key={place}>
            <img src={base + p.file} alt={p.alt} loading="lazy" />
            <figcaption>{p.caption}</figcaption>
          </figure>
        )
      })}
      <details>
        <summary>Photo credits</summary>
        {places.map((k) => {
          const p = photos[k][0]
          return (
            <p key={k}>
              <a href={p.source}>{p.title}</a> · {p.credit} ·{' '}
              <a href={p.licenseUrl}>{p.license}</a>
            </p>
          )
        })}
      </details>
    </div>
  )
}
function Diagram({ id }: { id: string }) {
  switch (id) {
    case 'space':
      return (
        <figure className="earth-sky">
          <svg
            viewBox="0 0 360 95"
            role="img"
            aria-label="Earth is third, after Mercury and Venus"
          >
            <circle cx="-9" cy="42" r="40" fill="#ffc962" />
            {[
              ['mercury', 51, 6],
              ['venus', 76, 10],
              ['basic', 108, 12],
              ['mars', 139, 8],
              ['jupiter', 181, 24],
              ['saturn', 239, 20],
              ['uranus', 286, 14],
              ['neptune', 330, 14],
            ].map(([key, x, r]) => (
              <g key={key} transform={'translate(' + x + ' 42)'}>
                {key === 'basic' ? (
                  <>
                    <image
                      href={globe}
                      x="-12"
                      y="-12"
                      width="24"
                      height="24"
                    />
                    <circle
                      r="16"
                      fill="none"
                      stroke="#ffdb76"
                      strokeWidth="2"
                    />
                    <text
                      y="39"
                      textAnchor="middle"
                      fill="#ffdc85"
                      fontWeight="900"
                      fontSize="15"
                    >
                      Earth
                    </text>
                  </>
                ) : (
                  <circle
                    r={r}
                    fill={
                      (
                        {
                          mercury: '#baa292',
                          venus: '#fbd28f',
                          mars: '#de744d',
                          jupiter: '#e3b189',
                          saturn: '#eccb8e',
                          uranus: '#73c8d2',
                          neptune: '#689beb',
                        } as Record<string, string>
                      )[key]
                    }
                  />
                )}
                {key === 'saturn' && (
                  <ellipse
                    rx="30"
                    ry="6"
                    stroke="#ffdf9e"
                    strokeWidth="3"
                    fill="none"
                    transform="rotate(-22)"
                  />
                )}
              </g>
            ))}
          </svg>
          <figcaption>From Mercury to Neptune · Not to scale</figcaption>
        </figure>
      )
    case 'size':
      return (
        <svg
          className="earth-sky"
          viewBox="0 0 340 180"
          role="img"
          aria-label="Diameter crosses the center. The equatorial circumference runs around Earth’s middle."
        >
          <image href={globe} x="20" y="20" width="140" height="140" />
          <g fill="none" strokeWidth="2">
            <path stroke="white" d="M90 20V160M83 20H97M83 160H97M90 46H180" />
            <ellipse
              cx="90"
              cy="90"
              rx="70"
              ry="18"
              stroke="#ffda83"
              strokeDasharray="4 3"
            />
            <path d="M20 90A70 18 0 0 0 160 90H180" stroke="#ffda83" />
          </g>
          <g fontSize="15" fontWeight="850">
            <text x="188" y="51" fill="white">
              Diameter
            </text>
            <text x="188" y="94" fill="#ffda83">
              Equator
            </text>
            <text x="188" y="116" fill="#ffda83">
              Circumference
            </text>
          </g>
        </svg>
      )
    case 'water':
      return (
        <>
          <div className="earth-ratio">
            <span>71% water</span>
            <span>29% land</span>
          </div>
          <Album places={['reef', 'everest']} />
        </>
      )
    case 'air':
      return (
        <figure>
          <img
            loading="lazy"
            width="1280"
            height="853"
            alt="A tiny shuttle silhouette against the glowing layers of Earth’s atmosphere."
            src={base + 'earth-limb.jpg'}
          />
          <figcaption>
            Endeavour above Earth’s horizon · NASA, Expedition 22
          </figcaption>
        </figure>
      )
    case 'movement':
      return (
        <div className="earth-facts">
          <div>
            <RotateCw />
            One rotation<b>About 24 hours</b>
          </div>
          <div>
            <Orbit />
            One revolution<b>About 365¼ days</b>
          </div>
        </div>
      )
    case 'moon':
      return (
        <figure className="earth-sky">
          <svg
            viewBox="0 0 340 145"
            role="img"
            aria-label="The Moon is about one quarter as wide as Earth"
          >
            <image href={globe} x="38" y="12" width="120" height="120" />
            <circle cx="263" cy="72" r="16" fill="#d9d8ce" />
            <circle cx="257" cy="67" r="5" fill="#bcbcb8" />
            <circle cx="269" cy="78" r="3" fill="#bcbcb8" />
          </svg>
          <figcaption>
            About one quarter as wide as Earth · Distance not to scale
          </figcaption>
        </figure>
      )
    case 'layers':
      return (
        <>
          <Art id="inside" />
          <div className="earth-key">
            {['Crust', 'Mantle', 'Outer core', 'Inner core'].map((s, i) => (
              <span key={s}>
                <i
                  style={{
                    background: ['#976345', '#ec6931', '#ffb12a', '#ffde62'][i],
                  }}
                />
                {s}
              </span>
            ))}
          </div>
          <small>The crust is drawn thicker so you can see it.</small>
        </>
      )
    case 'change':
      return <Album places={['iceland', 'everest', 'canyon']} />
    case 'shield':
      return <Art id="field" />
    case 'life':
      return (
        <Album
          places={['amazon-forest', 'reef', 'kilimanjaro', 'antarctica']}
        />
      )
    case 'time':
      return (
        <div className="earth-day">
          <strong>If Earth’s entire history were one day…</strong>
          <div>
            <span>
              00:00
              <br />
              Earth forms
            </span>
            <span>
              23:59:54
              <br />
              Modern humans
            </span>
          </div>
          <p>
            We’d arrive in roughly the last six seconds! That tiny slice
            represents about 300,000 years.
          </p>
        </div>
      )
    case 'home':
      return (
        <figure>
          <img
            loading="lazy"
            width="1280"
            height="1280"
            alt="The blue Earth in space with Africa, Antarctica and swirling clouds."
            src={base + 'blue-marble.jpg'}
          />
          <figcaption>The Blue Marble · NASA, Apollo 17 crew, 1972</figcaption>
        </figure>
      )
  }
}
function Heading({ id, title }: { id: string; title: string }) {
  return (
    <div className="earth-heading">
      <h2>{title}</h2>
      <Listen id={'planet.' + id} section={title} />
    </div>
  )
}
export function HomePlanet({
  open,
  explore,
}: {
  open: (id: string) => void
  explore: () => void
}) {
  return (
    <div className="living-earth">
      <Heading id="facts" title="Meet your home planet" />
      <div className="earth-facts">
        {facts.map(([label, value], i) => {
          const Icon = icons[i]
          return (
            <div key={label}>
              <Icon />
              {label}
              <b>
                <Text>{value}</Text>
              </b>
            </div>
          )
        })}
      </div>
      {chapters.map((c) => (
        <section key={c.id} className={'earth-part earth-' + c.id}>
          <Heading id={c.id} title={c.title} />
          {c.text.split('\n').map((line) => (
            <p key={line}>
              <Text>{line}</Text>
            </p>
          ))}
          <Diagram id={c.id} />
          {c.id === 'water' && (
            <p className="earth-note">
              <b>Did you know?</b> {c.aside}
            </p>
          )}
          {c.links && (
            <div className="earth-links">
              {c.links.map((id) => (
                <button key={id} onClick={() => open(id)}>
                  {id === 'inside'
                    ? 'Discover what’s inside Earth'
                    : (id === 'motion' ? 'Discover ' : '') +
                      topics.find((t) => t.id === id)!.title}
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          )}
        </section>
      ))}
      <section className="earth-part earth-challenge">
        <Heading id="challenge" title="Little Atlas challenge" />
        <p>{challenge}</p>
        <button className="visit" onClick={explore}>
          <Earth size={19} />
          Try it on Earth
        </button>
      </section>
    </div>
  )
}
