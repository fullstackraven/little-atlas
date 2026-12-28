// Run with the unpacked metadata sources and build tools described in README.
const fs = require('node:fs')
const { Resvg } = require('@resvg/resvg-js')
const countries = require('../src/globe/countries.json')
const world = require('/tmp/meta/world/package/countries.json')
const match = { SDS: 'SSD', SAH: 'ESH', KOS: 'UNK', PSX: 'PSE', ALD: 'ALA' }
const territories = {
  SOL: ['Eastern Africa', 'Hargeisa'],
  CYN: ['Western Asia', 'North Nicosia'],
  ESB: ['Cyprus', 'Dhekelia', 'gb'],
  WSB: ['Cyprus', 'Akrotiri', 'gb'],
  IOA: ['Indian Ocean', '', 'au'],
  CLP: ['Pacific Ocean', '', 'fr'],
  ATC: ['Indian Ocean', '', 'au'],
  CSI: ['Pacific Ocean', '', 'au'],
}
const capital = {
  BOL: 'Sucre and La Paz',
  SWZ: 'Mbabane and Lobamba',
  LKA: 'Sri Jayawardenepura Kotte and Colombo',
  MSR: 'Brades',
  GNQ: 'Ciudad de la Paz',
  HKG: '',
  MNG: 'Ulaanbaatar',
  IOT: '',
  MAC: '',
  SAH: '',
  PSX: 'Ramallah',
  ATF: '',
}
const region = {
  ATF: 'Indian Ocean',
  SGS: 'South Atlantic',
  HMD: 'Indian Ocean',
  RUS: 'Europe and Asia',
  TUR: 'Asia and Europe',
  EGY: 'Africa and Asia',
  KAZ: 'Asia and Europe',
  UMI: 'Pacific and Caribbean',
}
const result = {}
let index = 0
for (const { code } of countries) {
  const item = world.find((w) => w.cca3 === (match[code] || code))
  const [area, city, flag] = item
    ? [item.subregion, item.capital.join(', '), item.cca2.toLowerCase()]
    : territories[code]
  const data = {
    region: region[code] || area,
    capital: capital[code] ?? city,
    flag: -1,
  }
  if (flag) {
    const svg = fs.readFileSync(
      '/tmp/meta/flags/package/flags/4x3/' + flag + '.svg',
    )
    data.flag = index++
    fs.writeFileSync(
      '/tmp/meta/' + data.flag + '.png',
      new Resvg(svg, { fitTo: { mode: 'width', value: 112 } }).render().asPng(),
    )
  }
  result[code] = data
}
fs.writeFileSync(
  'src/atlas/metadata.json',
  JSON.stringify(result, null, 1) + '\n',
)
