import { bottomArea } from './benthic-data.js'
import { familyOf } from './reef-families.js'
import { tr } from './i18n.js'
import { jellyIds } from './jelly-data.js'
// Representative offshore coordinates in degrees, not navigation waypoints.
// The Natural Earth raster uses a plate carrée projection with Greenwich at its center.
// Site, country or region, simulated entry depth, longitude, latitude, featured encounter.
export const zones = [
  ['Ningaloo Reef', 'Western Australia', 8, 113.84, -22.27, 'Whale sharks and coral gardens'],
  ['Socorro Island', 'Mexico', 18, -111.04, 18.78, 'Giant mantas and rocky cliffs'],
  ['Monterey Bay', 'California, USA', 16, -121.96, 36.79, 'Kelp forests and eight jellyfish species'],
  ['Bimini', 'The Bahamas', 12, -79.32, 25.72, 'Hammerheads and tiger sharks'],
  ['Kaikōura', 'New Zealand', 24, 173.79, -42.47, 'Sperm whales, humpbacks and orcas'],
  ['Mākena', 'Maui, Hawaiʻi', 7, -156.45, 20.65, 'Green turtles over the reef'],
  ['Ras Mohammed', 'Egypt', 9, 34.26, 27.73, 'Butterflyfish and angelfish'],
  ['Sipadan', 'Malaysia', 21, 118.63, 4.11, 'Swirling schools of bigeye trevally'],
  ['La Digue', 'Seychelles', 5, 55.83, -4.36, 'Seashells, stars and sea cucumbers'],
  ['Suruga Bay', 'Japan', 11, 138.66, 34.91, 'Spider crabs and reef crabs'],
  ['Andaman Islands', 'India', 8, 92.92, 11.79, 'Cleaner shrimp and spiny lobsters'],
]
export function projectSite([, , , lon, lat]) {
  return [(lon + 180) / 360, (90 - lat) / 180]
}
export function coordinates([, , , lon, lat]) {
  return (
    Math.abs(lat).toFixed(2) +
    '° ' +
    (lat < 0 ? 'S' : 'N') +
    ' · ' +
    Math.abs(lon).toFixed(2) +
    '° ' +
    (lon < 0 ? 'W' : 'E')
  )
}
export function areaFor(id, current) {
  if (id >= 72) return bottomArea(id, current)
  if (jellyIds.includes(id)) return 2
  const group = familyOf(id)
  if (group) return group.zone
  if (id >= 42 && id <= 45) return 4
  if (id >= 39 || id === 0) return 3
  if (id === 38) return current === 0 ? 0 : 5
  if (id === 5) return 7
  if (id === 6) return 1
  return 0
}
export const paths = [
  'M9 31V21L3 17V8H6V15L10 17V6H14V12L19 9V3H22V11L14 17V21L24 16V10H27V18L14 25V31Z',
  'M1 9Q9 7 14 10L13 5L16 8L19 5L18 10Q23 7 31 9Q23 12 19 18L17 19L16 31L15 19L13 18Q9 12 1 9',
  'M5 15A11 11 0 0 1 27 15Q16 19 5 15M9 16Q6 20 10 24T8 30Q14 28 11 23T12 16M15 16Q12 20 16 24T14 31Q20 28 17 23T18 16M21 16Q18 20 22 24T20 30Q26 28 23 23T24 16',
  'M1 17Q4 12 12 12L16 6L17 12L25 15L31 8L29 16L31 22L25 18L16 20L19 26L11 20L4 19Z',
  'M1 14Q2 7 13 12Q22 18 26 12L24 6L28 9L32 6L30 13Q26 21 17 21L21 26L13 21Q1 22 1 14',
  'M8 15Q3 16 2 13Q3 10 8 12Q12 8 15 9Q12 4 18 2L20 9Q23 9 26 13L30 10L28 16L30 22L26 19Q23 23 20 23L18 30Q12 28 15 22Q12 22 8 15',
  'M2 17Q9 11 12 4Q21 3 24 14L30 10L29 23L24 19Q18 29 12 27Q9 21 2 17',
  'M1 9Q8 4 14 8L18 5L17 13L14 10Q8 14 1 9M12 17Q19 12 26 16L31 13L30 21L26 18Q19 22 12 17M3 24Q10 20 16 23L20 20L19 28L16 25Q10 29 3 24',
  'M3 15Q1 3 16 3Q31 3 29 15L20 28H12ZM15 25L9 7L13 23L16 6L17 23L24 7L19 25Z',
  'M5 14L1 10L3 3L6 9L11 5L10 12L7 14L11 16Q16 12 21 16L25 14L22 11L21 4L26 9L30 3L31 11L25 17L27 20L31 18L27 23L31 27L24 24Q16 31 8 24L1 27L6 22L1 17L7 20Z',
  'M1 7Q26 0 29 13Q32 26 16 26L11 30L6 23L14 22Q26 20 20 16L16 22L16 16L11 20L12 15L6 16Z',
]
export function chart(enter) {
  const map = document.getElementById('waters')
  const list = document.getElementById('destinations')
  const hint = document.getElementById('mapHint')
  let current = 0
  const points = zones.map((site, i) => {
    const depth = site[2]
    const [x, y] = projectSite(site)
    const pin = document.createElement('button')
    const row = document.createElement('button')
    const number = String(i + 1).padStart(2, '0')
    pin.style.left = x * 100 + '%'
    pin.style.top = y * 100 + '%'
    pin.dataset.area = i
    pin.textContent = number
    row.innerHTML =
      '<span>' +
      number +
      '</span><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="' +
      paths[i] +
      '"/></svg><strong></strong><b>' +
      depth +
      ' m</b>'
    for (const el of [pin, row]) {
      el.onclick = () => enter(i)
      el.onpointerenter = el.onfocus = () => preview(i)
      el.onpointerleave = el.onblur = () => preview(current)
    }
    map.append(pin)
    list.append(row)
    return [pin, row]
  })
  function preview(i) {
    const site = zones[i]
    hint.innerHTML =
      '<strong>' + tr(site[0]) + '</strong><span>' + tr(site[5]) + '</span><em>' + coordinates(site) + '</em>'
    points.forEach((pair, j) => pair.forEach((el) => el.classList.toggle('preview', i === j)))
  }
  return (zone) => {
    current = zone
    points.forEach(([pin, row], i) => {
      const site = zones[i]
      const name = tr(site[0]),
        region = tr(site[1])
      pin.title = name + ' · ' + coordinates(site)
      pin.setAttribute('aria-label', [name, region, tr(site[5])].join(', '))
      row.querySelector('strong').innerHTML =
        name +
        '<em>' +
        region +
        '<span class="coordinates">' +
        coordinates(site) +
        '</span></em><span class="feature">' +
        tr(site[5]) +
        '</span>'
    })
    points.forEach((pair, i) => pair.forEach((el) => el.setAttribute('aria-current', String(i === zone))))
    preview(zone)
  }
}
