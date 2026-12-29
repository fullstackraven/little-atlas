export type Units = 'us' | 'metric'
const measures = {
  km: [1 / 1.609344, 0, 'miles', 'kilometers'],
  m: [1 / 0.3048, 0, 'feet', 'meters'],
  C: [1.8, 32, 'degrees Fahrenheit', 'degrees Celsius'],
  rate: [1 / 2.54, 0, 'inches a year', 'centimeters a year'],
  area: [1 / 1.609344 ** 2, 0, 'square miles', 'square kilometers'],
  speed: [1 / 1.609344, 0, 'miles per hour', 'kilometers per hour'],
} as const
type Kind = keyof typeof measures
// Only explicit markers are expanded. Plain numbers, dates and angles stay untouched.
export function measure(kind: Kind, value: number, end?: number) {
  return (
    '[[' + [kind, value, end].filter((x) => x !== undefined).join(':') + ']]'
  )
}
// Broad estimates can request a coarser rounding step after conversion.
export function estimate(kind: 'm' | 'km', value: number, roundUS: number) {
  return '[[' + kind + ':' + value + '~' + roundUS + ']]'
}
export function formatText(text: string, units: Units) {
  return text.replace(
    /\[\[(\w+):(-?[\d.]+)(?::(-?[\d.]+))?(?:~(\d+))?\]\]/g,
    (_, kind: Kind, a: string, b?: string, roundUS?: string) => {
      const [factor, offset, us, metric] = measures[kind]
      const number = (v: string) => {
        const n = units === 'us' ? Number(v) * factor + offset : Number(v)
        const step = units === 'us' && roundUS ? Number(roundUS) : 1
        return (step === 1 ? n : Math.round(n / step) * step).toLocaleString(
          'en-US',
          {
            maximumFractionDigits:
              kind === 'rate' ? (Math.abs(n) < 1 ? 2 : 1) : 0,
          },
        )
      }
      const value = number(a).replace(/^-0$/, '0')
      const label = units === 'us' ? us : metric
      if (!b && value === '1')
        return (
          value +
          ' ' +
          label
            .replace('inches', 'inch')
            .replace('feet', 'foot')
            .replace(/s( |$)/, '$1')
        )
      return value + (b ? ' to ' + number(b) : '') + ' ' + label
    },
  )
}
