import { bottomSites, bottomSite } from './benthic-data.js'
import { families, reefFish, firstReefId } from './reef-families.js'
import { tr, isChinese } from './i18n.js'
import { guideZh } from './guide-zh.js'
import { jellyIds } from './jelly-data.js'
import { zones, coordinates } from './chart.js'
import * as T from 'three/webgpu'
import { torch, aim } from './ocean.js'
import { species } from './animals.js'
const $ = (id) => document.getElementById(id)
const sites = [
  ['Whale Shark Run', 0, [0, 0, 10], 0, 0],
  ['Shell Bank', 0, [0, -2.15, 4.83], 0, -0.56],
  ['Coral Garden', 0, [0, -2.37, 7.52], 0.94, -0.65],
  ['Amphora Ruins', 0, [0.26, -2.26, 6.38], 2.81, -0.41],
  ['Shipwreck Cove', 0, [-0.3, -1.76, 8.42], 3.09, -0.31],
  ['The Cliffs', 1, [0.45, -0.17, 8.7], -0.27, 0.17],
  ['Jellyfish Drift', 2, [0, 0, 9.5], 0, 0.035],
  ...zones
    .slice(3)
    .map(([name], i) =>
      bottomSite(i + 3) ? [name, i + 3, [0, -2.28, 8.6], 0, -0.56] : [name, i + 3, [0, 0, 10], 0, 0],
    ),
]
const storageKey = 'aquarium.visits.v1'
const seen = new Set()
try {
  for (const id of JSON.parse(localStorage.getItem(storageKey) || '[]')) seen.add(id)
} catch {}
export function record(id) {
  seen.add(id)
  try {
    localStorage.setItem(storageKey, JSON.stringify([...seen]))
  } catch {}
}
export function logbook(go, locate, enter) {
  for (const group of families) {
    const btn = document.createElement('button')
    btn.dataset.family = group.name
    const label = document.createElement('strong')
    label.dataset.label = group.name
    const count = document.createElement('span')
    count.dataset.label = group.ids.length + ' species'
    const img = new Image()
    img.alt = ''
    img.src = './public/fish/' + reefFish[group.ids[0] - firstReefId][0] + '-thumb.webp'
    btn.append(label, count, img)
    btn.onclick = () => enter(group)
    $('families').append(btn)
  }
  for (const [name, ...site] of sites) {
    const btn = document.createElement('button')
    const title = document.createElement('span')
    title.dataset.label = name
    const position = document.createElement('span')
    position.className = 'coordinates'
    position.textContent = coordinates(zones[site[0]])
    btn.append(title, position)
    btn.onclick = () => go(...site)
    $('sites').append(btn)
  }
  const sections = [
    ...families.map((group) => [group.name, group.ids]),
    ...bottomSites.map(({ name, ids }) => [name, ids]),
    ['Sea stars and cucumbers', [84, 85, 86, 87]],
    ['Sharks', [39, 40, 41, 0]],
    ['Whales', [42, 43, 44, 45]],
    ['Jellyfish', jellyIds],
    ['Turtles and rays', [38, 6]],
    ['Jacks and reef fish', [5, 1, 2, 11, 13, 14, 15, 16]],
    ['Coral collection', [17, 18, 19, 20, 21, 22, 23, 24, 25]],
    ['Seafloor life and shells', [27, 28, 29, 30, 37, 26, 31]],
    ['Artifacts and geology', [32, 33, 34, 35, 36]],
  ]
  for (const [name, ids] of sections) {
    const heading = document.createElement('h3')
    heading.dataset.label = name
    $('list').append(heading)
    for (const id of ids) {
      const btn = document.createElement('button')
      btn.dataset.species = id
      btn.onclick = () => locate(id)
      $('list').append(btn)
    }
  }
  return () => {
    $('count').textContent =
      tr('Observed') +
      ' ' +
      seen.size +
      ' / ' +
      species.length +
      '  ·  ' +
      tr('Select a site or follow a subject.')
    for (const el of $('journal').querySelectorAll('[data-label]')) el.textContent = tr(el.dataset.label)
    for (const btn of $('list').querySelectorAll('button')) {
      btn.textContent = (isChinese() ? guideZh : species)[+btn.dataset.species][0]
      btn.classList.toggle('seen', seen.has(+btn.dataset.species))
    }
  }
}
const m = new T.Matrix4(),
  pt = new T.Vector3()
export function centerOf(hit, output) {
  const { object: o, instanceId: i } = hit
  if (o.isInstancedMesh) {
    if (i >= o.count) return false
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    if (o.userData.subjectCenter) output.copy(o.userData.subjectCenter)
    else o.geometry.boundingBox.getCenter(output)
    o.getMatrixAt(i, m)
    output.applyMatrix4(m)
    o.localToWorld(output)
  } else o.getWorldPosition(output)
  return true
}
export function findSubject(items, id, camera) {
  const o =
    items.find((m) => m.visible && m.userData.species === id) ?? items.find((m) => m.userData.species === id)
  const hit = { object: o }
  if (o.userData.showcase !== undefined) return { ...hit, instanceId: o.userData.showcase }
  if (o.isInstancedMesh) {
    let best = Infinity
    for (let i = 0; i < o.count; i++) {
      centerOf({ object: o, instanceId: i }, pt)
      const score = o.userData.fixed
        ? Math.abs(pt.z - 3) * 0.63 + Math.abs(pt.x)
        : Math.abs(pt.x) * 0.69 + Math.abs(pt.z - 1.7) + pt.distanceTo(camera.position) * 0.25
      if (score < best) {
        best = score
        hit.instanceId = i
      }
    }
  }
  return hit
}
export function lamp(on) {
  torch.value = Number(on)
  $('lamp').classList.toggle('on', on)
  $('lamp').setAttribute('aria-pressed', String(on))
}
export function instruments(camera, zone, hit) {
  camera.getWorldDirection(aim.value)
  const deg = (360 + Math.round((Math.atan2(aim.value.x, -aim.value.z) * 180) / Math.PI)) % 360
  const h = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]
  const depth = Math.max(0, zones[zone][2] - camera.position.y).toFixed(1) + ' m'
  const heading = h + ' ' + String(deg).padStart(3, '0') + '°'
  if ($('depth').textContent !== depth) $('depth').textContent = depth
  if ($('heading').textContent !== heading) $('heading').textContent = heading
  const pin = $('pin')
  if (!hit || !centerOf(hit, pt)) {
    pin.hidden = true
    return
  }
  const distance = camera.position.distanceTo(pt)
  pt.project(camera)
  pin.hidden = pt.z >= 1 || pt.z < -1 || Math.abs(pt.x) > 0.95 || Math.abs(pt.y) > 0.94
  pin.style.transform =
    'translate(' + ((pt.x + 1) * innerWidth) / 2 + 'px,' + ((1 - pt.y) * innerHeight) / 2 + 'px)'
  const text = distance.toFixed(1) + ' m'
  if (pin.firstElementChild.textContent !== text) pin.firstElementChild.textContent = text
}
