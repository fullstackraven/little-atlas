import { maintain, returning } from './offline'
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import { Listen, voice } from './atlas/Reading'
import { knownReader, read, save } from './preferences'
import { useViewport } from './viewport'
import './welcome.css'

type Phase = 'check' | 'welcome' | 'preparing' | 'open'
function Earth() {
  return (
    <div className="atlas-orbit" aria-hidden="true">
      <div className="atlas-earth">
        <div />
      </div>
      <svg viewBox="0 0 360 200">
        <defs>
          <path
            id="north-star"
            d="M0 -14Q1 -1 13 0Q1 1 0 14Q-1 1 -13 0Q-1 -1 0 -14"
            fill="#ffdc85"
          />
        </defs>
        <use href="#north-star" x="57" y="48" />
        <use href="#north-star" x="308" y="152" />
        <g
          fill="none"
          stroke="#ffdc85"
          strokeWidth="1.6"
          transform="rotate(-22 180 100)"
        >
          <path d="M30 100A150 32 0 0 0 330 100" />
          <path
            d="M30 100Q30 80 107 72M253 72Q330 80 330 100"
            strokeDasharray="4 6"
            opacity=".7"
          />
        </g>
        <circle cx="292" cy="31" r="16" fill="#edb970" />
        <circle cx="289" cy="28" r="13" fill="#ffe2a2" />
      </svg>
    </div>
  )
}

const experiences = [
  [
    'Explore',
    'Spin the world.',
    <image href="./mark.svg" width="64" height="64" />,
  ],
  [
    'Learn',
    'Discover how Earth works.',
    <g>
      <circle cx="32" cy="32" r="26" fill="#60ac94" />
      <circle cx="32" cy="32" r="21" fill="#da7656" />
      <circle cx="32" cy="32" r="14" fill="#f3af5d" />
      <circle cx="32" cy="32" r="7" fill="#ffe2a2" />
      <path d="M32 6A26 26 0 0 1 58 32H32Z" fill="#347660" />
    </g>,
  ],
  [
    'Discover',
    'Visit extraordinary places.',
    <g>
      <circle cx="32" cy="32" r="26" fill="#95d3dd" />
      <circle cx="19" cy="22" r="7" fill="#ffe09b" />
      <path d="M5 44L24 22L42 48Z" fill="#80b18e" />
      <path d="M12 49L38 12L61 49Z" fill="#377684" />
      <path d="M26 29L38 12L49 30L38 25Z" fill="#fffcf1" />
      <path d="M6 48Q22 42 57 49Q34 64 6 48" fill="#60a784" />
    </g>,
  ],
  [
    'Create',
    'Build your own planet.',
    <g transform="rotate(-22 32 32)">
      <circle cx="32" cy="32" r="21" fill="#9577bb" />
      <path d="M14 22Q29 34 50 22L53 32Q34 45 11 32Z" fill="#ef9d86" />
      <path
        d="M12 27C-21 55 87 41 52 27"
        fill="none"
        stroke="#dfa449"
        strokeWidth="3"
      />
      <use href="#north-star" transform="translate(58 18) scale(.62)" />
    </g>,
  ],
] as const

export function Launch({ children }: { children: ReactNode }) {
  const [phase, set] = useState<Phase>(() => (knownReader() ? 'open' : 'check'))
  const [progress, show] = useState<number>()
  const [later, defer] = useState(false)
  const [skip, allow] = useState(false)
  const started = phase === 'preparing' || phase === 'open'
  useEffect(() => {
    if (phase !== 'check') return
    let active = true
    const done = (known = false) => {
      if (active) set(known ? 'open' : 'welcome')
    }
    const timeout = setTimeout(() => done(), 1500)
    returning().then(done, () => done())
    return () => {
      active = false
      clearTimeout(timeout)
    }
  }, [phase])
  const onProgress = useEffectEvent(
    (value: number | undefined, ready: boolean) => {
      if (phase !== 'preparing') return
      if (ready) set('open')
      else {
        defer(value === undefined)
        show(value)
      }
    },
  )
  useEffect(() => {
    if (started) return maintain(onProgress)
  }, [started])
  useEffect(() => {
    if (phase !== 'preparing') return
    const timer = setTimeout(() => allow(true), 16000)
    return () => clearTimeout(timer)
  }, [phase])
  if (phase === 'open') return children
  if (phase === 'check') return null
  return (
    <Introduction
      preparing={started}
      progress={progress}
      later={later}
      skip={skip}
      enter={() => set('open')}
      begin={() => {
        voice.stop()
        save(read())
        void navigator.storage?.persist?.().catch(() => false)
        set('preparing')
      }}
    />
  )
}

function Introduction({
  preparing,
  progress,
  later,
  skip,
  begin,
  enter,
}: {
  preparing: boolean
  progress?: number
  later: boolean
  skip: boolean
  begin: () => void
  enter: () => void
}) {
  useViewport(true, 'welcome')
  useEffect(() => {
    const stop = () => voice.stop('atlas.welcome')
    const animation = document.querySelector<HTMLElement>('.atlas-earth div')
    const hide = () => {
      if (document.hidden) stop()
      if (animation)
        animation.style.animationPlayState = document.hidden
          ? 'paused'
          : 'running'
    }
    hide()
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
    }
  }, [])
  return (
    <section className="atlas-intro" aria-labelledby="intro-title">
      <div className={preparing ? 'atlas-preparing' : 'atlas-invitation'}>
        {preparing && <strong>Little Atlas</strong>}
        <Earth />
        {preparing ? (
          <div role="status">
            <h1 id="intro-title">
              {later ? 'Your adventure awaits!' : 'Getting your world ready…'}
            </h1>
            <p>
              {later
                ? 'We’ll finish getting your world ready when we can.'
                : 'Wonderful discoveries await.'}
            </p>
            {!later && (
              <progress
                aria-label="Preparing your world"
                max="1"
                value={progress}
              />
            )}
            {(later || skip) && (
              <button onClick={enter}>Start exploring</button>
            )}
          </div>
        ) : (
          <div className="atlas-page">
            <svg
              aria-hidden="true"
              viewBox="0 0 360 16"
              preserveAspectRatio="none"
            >
              <path d="M0 7C105 -7 231 24 360 7V16H0Z" fill="var(--paper)" />
            </svg>
            <strong>Your adventure begins here</strong>
            <h1 id="intro-title">Welcome to Little Atlas!</h1>
            <p>
              Our world is full of wonderful things. Let’s discover them
              together.
            </p>
            <div className="atlas-activities">
              {experiences.map(([name, description, art]) => (
                <div key={name}>
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    {art}
                  </svg>
                  <b>{name}</b>
                  {description}
                </div>
              ))}
            </div>
            <Listen id="atlas.welcome" label="Read Aloud" />
            <button onClick={begin}>
              <Sparkles size={20} />
              Let’s explore!
            </button>
            <small>About 80 MB for offline exploration.</small>
          </div>
        )}
      </div>
    </section>
  )
}
