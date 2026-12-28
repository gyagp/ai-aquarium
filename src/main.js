import { bottomSite } from './benthic-data.js'
import { familyOf, families } from './reef-families.js'
import { tr, isChinese, setLanguage } from './i18n.js'
import { guideZh, infoHeading } from './guide-zh.js'
import { pilot } from './pilot.js'
import { jellyIds } from './jelly-data.js'
import { lens } from './lens.js'
import { chart, zones, areaFor, coordinates } from './chart.js'
import { lamp, instruments, logbook, record, centerOf, findSubject } from './diver.js'
import { torch, aim } from './ocean.js'
import * as T from 'three/webgpu'
import { createWorld } from './world.js'
import {
  createElement,
  Map as MapIcon,
  VolumeX,
  Volume2,
  SlidersHorizontal,
  Maximize,
  Minimize,
  RectangleGoggles,
  Flashlight,
  BookOpen,
  Compass,
  Gamepad2,
  ScanLine,
  Camera,
  EyeOff,
  CircleQuestionMark,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide'
import { light, clarity } from './ocean.js'
import { species } from './animals.js'
import { toggleAudio } from './audio.js'
import { createXR } from './xr.js'

const $ = (id) => document.getElementById(id),
  dialog = document.querySelector('dialog')
const icons = {
  sound: VolumeX,
  settings: SlidersHorizontal,
  full: Maximize,
  vr: RectangleGoggles,
  lamp: Flashlight,
  log: BookOpen,
  leaveGroup: X,
  map: MapIcon,
  swim: Compass,
  steer: Gamepad2,
  inspect: ScanLine,
  photo: Camera,
  clean: EyeOff,
  help: CircleQuestionMark,
  prev: ChevronLeft,
  next: ChevronRight,
}
for (const [id, icon] of Object.entries(icons)) {
  const btn = $(id)
  btn.setAttribute('aria-label', btn.title || btn.innerText || 'Enter VR')
  btn.prepend(createElement(icon))
}
let timer
function toast(text) {
  $('toast').innerText = tr(text)
  $('toast').classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => $('toast').classList.remove('show'), 2450)
}
function modal(id) {
  for (const name of ['guide', 'xrHelp', 'shot', 'journal', 'atlas']) $(name).hidden = id !== name
  controls.stop()
  keys.clear()
  tapped.clear()
  dialog.showModal()
  dialog.scrollTop = 0
}
function closePanels() {
  stopFollowing()
  selected = null
  $('info').hidden = $('options').hidden = true
}
for (const button of document.querySelectorAll('.close')) {
  button.appendChild(createElement(X))
  button.onclick = () => {
    if (button.closest('#options')) {
      $('options').hidden = true
      $('info').hidden = !selected
      return
    }
    if (button.closest('#info') && (group || bottomSite(zone)) && following) reset()
    if (button.closest('dialog')) {
      dialog.close()
      return
    }
    closePanels()
  }
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
$('help').onclick = () => modal('guide')
$('sound').onclick = async () => {
  const on = await toggleAudio(),
    btn = $('sound')
  btn.replaceChildren(createElement(on ? Volume2 : VolumeX))
  btn.setAttribute('aria-label', (btn.title = tr(on ? 'Mute sound' : 'Enable sound')))
  btn.classList.toggle('on', on)
}
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Full screen is unavailable in this browser.')
  }
}
document.onfullscreenchange = () => {
  const on = !!document.fullscreenElement,
    btn = $('full')
  btn.replaceChildren(createElement(on ? Minimize : Maximize))
  btn.setAttribute('aria-label', (btn.title = tr(on ? 'Exit full screen' : 'Full screen')))
}

const view = $('viewport')
const params = new URLSearchParams(location.search)
const storageKey = 'aquarium.renderer'
let savedBackend, resume
try {
  savedBackend = localStorage.getItem(storageKey)
  $('showFps').checked = localStorage.getItem('aquarium.fps') === 'on'
  resume = JSON.parse(sessionStorage.getItem('aquarium.restart'))
  sessionStorage.removeItem('aquarium.restart')
} catch {}
const forceWebGL = params.has('webgl') || (!params.has('webgpu') && savedBackend === 'webgl')
const renderer = new T.WebGPURenderer({
  antialias: true,
  forceWebGL,
})
renderer.xr.enabled = !!globalThis.XRGPUBinding
view.appendChild(renderer.domElement)
await renderer.init()
$('backend').innerText = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'
$('renderer').value = renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl'
$('fallback').hidden = forceWebGL || !!renderer.backend.isWebGPUBackend
$('fps').hidden = !$('showFps').checked
$('showFps').onchange = () => {
  $('fps').hidden = !$('showFps').checked
  try {
    localStorage.setItem('aquarium.fps', $('showFps').checked ? 'on' : 'off')
  } catch {}
}
const camera = new T.PerspectiveCamera(55, 1, 0.04, 150)
camera.position.z = 10
const world = createWorld()
const composite = renderer.backend.isWebGPUBackend ? lens(renderer, world.scene, camera) : null
const draw = () =>
  composite && +$('quality').value >= 1 ? composite() : renderer.render(world.scene, camera)
const showChart = chart((i) => {
  dialog.close()
  change(i)
})
$('map').onclick = () => {
  showChart(zone)
  modal('atlas')
}
let group,
  zone = 0,
  mode = 'swim',
  yaw = 0,
  pitch = 0,
  zoom = 1,
  previousSpeed = 100
const clamp = T.MathUtils.clamp
function resize() {
  if (renderer.xr.isPresenting) return
  const scale = Number($('quality').value)
  const budget = scale > 1 ? 12500000 : scale < 1 ? 2100000 : 8400000
  renderer.setPixelRatio(
    Math.min(
      2.5,
      Math.max(devicePixelRatio, scale < 1 ? 1 : 1.25) * scale,
      Math.sqrt(budget / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.fov = clamp(55 / Math.pow(camera.aspect / 1.3, 0.56), 55, 84)
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
renderer.xr.addEventListener('sessionend', () => requestAnimationFrame(resize))
const keys = new Set(),
  tapped = new Set(),
  destination = camera.position.clone(),
  swimming = new T.Vector3()
const swimMin = new T.Vector3(-3.4, -3.05, 1),
  swimMax = new T.Vector3(3.2, zones[0][2] + 0.42, 15)
let selected,
  following = false,
  orbitYaw = 0,
  orbitPitch = 0,
  orbitHeading = 0,
  orbitElevation = 0,
  enteringOrbit = false
const focus = new T.Vector3(),
  velocity = new T.Vector3(),
  drift = new T.Vector3(),
  locationTarget = camera.position.clone()
let hold = false,
  holdTimer
$('lamp').onclick = () => lamp(!torch.value)
$('mask').onchange = () => ($('visor').hidden = !$('mask').checked)
const controls = pilot(toast, () => {
  closePanels()
  if (mode !== 'swim') {
    $(mode).classList.remove('active')
    mode = 'swim'
    $('swim').classList.add('active')
    view.classList.remove('target')
  }
})
const refreshJournal = logbook(
  (area, coords, heading, tilt) => {
    dialog.close()
    change(area)
    destination.fromArray(coords)
    yaw = heading
    pitch = tilt
  },
  locate,
  (group) => {
    dialog.close()
    change(group.zone, group)
  },
)
$('leaveGroup').onclick = () => change(zone)
$('groupName').onclick = () => $('log').click()
$('groupFollow').onclick = () => locate((group ?? bottomSite(zone)).ids[0])
function cycleFor(id) {
  if (bottomSite(zone)?.ids.includes(id)) return bottomSite(zone).ids
  if (id >= 84) return [84, 85, 86, 87]
  if (group?.ids.includes(id)) return group.ids
  if (zone === 3 && [39, 40, 41, 0].includes(id)) return [39, 40, 41, 0]
  if (zone === 4 && id >= 42 && id <= 45) return [42, 43, 44, 45]
  return familyOf(id)?.ids
}
$('nextSpecies').onclick = () => {
  const id = selected.object.userData.species
  const ids = cycleFor(id)
  locate(ids[(ids.indexOf(id) + 1) % ids.length])
}
function locate(id) {
  dialog.close()
  const area = areaFor(id, zone)
  const family = familyOf(id)
  if (area !== zone || family !== group) {
    change(area, family)
    world.update(t, 0, camera, $('density').value / 100)
  }
  world.scene.updateMatrixWorld(true)
  select(findSubject(world.targets, id, camera))
  beginFollow()
}
$('nextJelly').onclick = () =>
  locate(jellyIds[(jellyIds.indexOf(selected.object.userData.species) + 1) % jellyIds.length])
$('log').onclick = () => {
  refreshJournal()
  modal('journal')
}
function stopFollowing() {
  if (!following) return
  following = false
  $('follow').textContent = tr(selected?.object.userData.fixed ? 'Look closer' : 'Follow')
  zoom = 1
}
function reset() {
  controls.stop()
  stopFollowing()
  yaw = pitch = 0
  zoom = 1
  if (bottomSite(zone)) {
    destination.set(0, -2.28, 8.6)
    pitch = -0.56
  } else destination.set(0, 0, 10)
  velocity.setScalar(0)
}
$('follow').onclick = () => {
  if (following) return reset()
  beginFollow()
}
function beginFollow() {
  controls.stop()
  controls.show(false)
  following = true
  orbitYaw = orbitPitch = 0
  $('follow').textContent = tr('Stop following')
  const id = selected.object.userData.species
  if (id === 6) orbitYaw = selected.object.rotation.y + Math.PI / 2
  if (selected.object.userData.cruise) {
    enteringOrbit = true
    zoom = 1.08
    return
  }
  zoom =
    id === 38
      ? 1.46
      : id === 0
        ? 1.35
        : id === 34 || id === 36
          ? 1.33
          : selected.object.userData.fixed
            ? 1.83
            : 2.36
  if (!centerOf(selected, focus)) return
  if (id === 0) destination.set(0, 0, 10)
  else {
    const z = focus.z > 9 ? -1 : 1
    const offset = id === 38 ? 4.4 : id >= 26 && id < 38 && id !== 34 ? 1.97 : 3.63
    locationTarget.copy(focus)
    locationTarget.x *= selected.object.userData.fixed ? 0.48 : 0.79
    locationTarget.y += selected.object.userData.fixed ? 1.14 : 0.28
    locationTarget.z += offset * z
    if (id >= 17 && id <= 25 && selected.instanceId === selected.object.userData.showcase) {
      locationTarget.set(0, -2.84, focus.z + 0.93)
      zoom = 2.12
    }
    if (id === 34) locationTarget.set(0.76, -1.68, 10.73)
    if (id === 33) locationTarget.set(-0.19, -2.21, 9.62)
    if (id === 36) locationTarget.set(0.38, -0.4, 9.54)
    if (id === 32) locationTarget.set(-0.32, -2.44, 7.21)
    destination.copy(locationTarget).clamp(swimMin, swimMax)
  }
}
function orbitTilt({ bottom, jelly, species }) {
  if (species === 6) return 1.24
  if (bottom) return species === 83 ? 0.79 : species === 81 ? 0.42 : 0.59
  return jelly ? jelly.tilt : species === 40 ? 0.49 : 0.045
}
function track(dt) {
  if (!centerOf(selected, focus)) {
    closePanels()
    return reset()
  }
  if (selected.object.userData.species === 33) focus.set(-0.56, -3.41, 13.48)
  const cruise = selected.object.userData.cruise
  if (cruise) {
    const jelly = selected.object.userData.jelly
    const viewHeight = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const portraitBottom = selected.object.userData.bottom && camera.aspect < 0.82
    const manta = selected.object.userData.species === 6
    const usableWidth = innerWidth > 600 && !$('info').hidden ? Math.max(0.45, 1 - 390 / innerWidth) : 1
    const range = manta
      ? (cruise * selected.object.scale.x * Math.max(1.09, 1.25 / (camera.aspect * usableWidth))) / viewHeight
      : jelly
        ? (cruise * Math.max(1.27, 1.57 / camera.aspect)) / viewHeight
        : cruise * Math.max(0.72, (portraitBottom ? 1.06 : 1.54) / (camera.aspect * viewHeight))
    if (jelly) focus.y -= jelly.center
    if (manta)
      focus.addScaledVector(
        locationTarget.set(1, 0, 0).applyQuaternion(selected.object.quaternion),
        0.55 * selected.object.scale.x,
      )
    const angle = orbitPitch + orbitTilt(selected.object.userData)
    const blend = 1 - Math.exp(-dt * 11)
    if (enteringOrbit) {
      orbitHeading = orbitYaw
      orbitElevation = angle
      enteringOrbit = false
    }
    // Smooth the orbit angles before computing position. Keeping their signs
    // through the poles avoids the azimuth flip of a look-at camera.
    orbitHeading += (orbitYaw - orbitHeading) * blend
    orbitElevation += (angle - orbitElevation) * blend
    const radial = range * Math.cos(orbitElevation)
    const height = range * Math.sin(orbitElevation)
    const y = manta ? clamp(height, -6.6 - focus.y, swimMax.y - focus.y - 0.6) : height
    locationTarget.set(Math.sin(orbitHeading) * radial, y, Math.cos(orbitHeading) * radial).add(focus)
    destination.copy(locationTarget)
    yaw = orbitHeading
    pitch = y === height ? -orbitElevation : -Math.atan2(y, radial)
    return
  } else if (!selected.object.userData.fixed && selected.object.userData.species !== 0) {
    const id = selected.object.userData.species
    const offset = id === 38 ? 4.6 : id === 5 ? 4.1 : 3.35
    const sign = focus.z >= 10 ? -1 : 1
    locationTarget.set(focus.x * 0.74, focus.y + 0.28, focus.z + offset * sign).clamp(swimMin, swimMax)
    destination.lerp(locationTarget, 1 - Math.exp(-4 * dt))
  }
  focus.sub(camera.position)
  const angle = Math.atan2(-focus.x, -focus.z) - yaw
  yaw += Math.atan2(Math.sin(angle), Math.cos(angle))
  pitch = Math.atan2(focus.y, Math.hypot(focus.x, focus.z))
}
function change(i, family) {
  group = family
  zone = (i + zones.length) % zones.length
  if (group || bottomSite(zone)) controls.show(false)
  world.change(zone, group)
  const openWater = [2, 3, 4, 7].includes(zone)
  swimMin.set(...(openWater ? [-16, -5, -16] : [-3.4, -3.05, 1]))
  swimMax.set(...(openWater ? [16, 6, 19] : [3.2, 4, 15]))
  swimMax.y = zones[zone][2] + 0.42
  reset()
  closePanels()
  regionTitle()
  view.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 680, easing: 'ease-out' })
}
$('next').onclick = () => change(zone + 1)
$('prev').onclick = () => change(zone - 1)
$('vr').onclick = createXR(
  renderer,
  world,
  render,
  change,
  () => zone,
  controls,
  (text) => {
    $('xrHelp').querySelector('p').textContent = tr(text)
    modal('xrHelp')
  },
)
$('settings').onclick = () => {
  controls.show(false)
  controls.stop()
  $('options').hidden = !$('options').hidden
  $('info').hidden = !$('options').hidden || !selected
}
const ranges = document.querySelectorAll('#options input[type=range]:not(#swimSpeed)')
for (const range of ranges) {
  range.oninput = () => {
    range.parentElement.querySelector('output').value = range.value + '%'
    light.value = $('exposure').value / 100
    clarity.value = $('visibility').value / 100
  }
  range.oninput()
}
$('quality').onchange = resize
// Recreate the GPU context in a fresh document so both backends never
// compete for memory. Restore this tab's dive once after the switch.
$('renderer').onchange = () => {
  const api = $('renderer').value
  const url = new URL(location.href)
  url.searchParams.delete('webgl')
  url.searchParams.delete('webgpu')
  try {
    localStorage.setItem(storageKey, api)
    sessionStorage.setItem(
      'aquarium.restart',
      JSON.stringify({
        zone,
        family: group?.name,
        yaw,
        pitch,
        zoom,
        t,
        pos: camera.position.toArray(),
        settings: Object.fromEntries(
          [...ranges, $('swimSpeed'), $('quality')].map((el) => [el.id, el.value]),
        ),
        mask: $('mask').checked,
        bob: $('bob').checked,
        lamp: !!torch.value,
      }),
    )
  } catch {
    url.searchParams.set(api, '1')
  }
  location.replace(url)
}
$('defaults').onclick = () => {
  for (const range of ranges) {
    range.value = range.defaultValue
    range.oninput()
  }
  $('swimSpeed').value = $('swimSpeed').defaultValue
  $('swimSpeed').oninput()
  $('quality').value = '1'
  $('mask').checked = false
  $('mask').onchange()
  $('bob').checked = true
  $('showFps').checked = false
  $('showFps').onchange()
  lamp(false)
  resize()
  reset()
}
function toggleUI() {
  closePanels()
  document.body.classList.toggle('bare')
  if (document.body.classList.contains('bare')) toast('Tap or press H to restore controls')
}
$('clean').onclick = toggleUI
for (const id of ['swim', 'inspect']) {
  $(id).onclick = () => {
    $(mode).classList.remove('active')
    mode = id
    controls.stop()
    if (id === 'inspect') controls.show(false)
    $(mode).classList.add('active')
    closePanels()
    view.classList.toggle('target', mode !== 'swim')
    toast(
      {
        swim: 'Hold to swim · Drag to look around',
        inspect: 'Select a creature, coral or seafloor feature',
      }[mode],
    )
  }
}
const ray = new T.Raycaster()
function click(x, y) {
  if (document.body.classList.contains('bare')) return toggleUI()
  if (!$('options').hidden) {
    closePanels()
    return
  }
  ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera)
  if (mode === 'swim') {
    const fish = ray.intersectObjects(
      world.targets.filter((o) => o.visible && !o.userData.fixed),
      false,
    )[0]
    world.splash(fish?.point ?? ray.ray.at(8, new T.Vector3()))
    return
  }
  const hits = ray.intersectObjects(
    world.targets.filter((o) => o.visible),
    false,
  )
  if (!hits.length) {
    closePanels()
    toast('Select a creature, coral or seafloor feature')
    return
  }
  select(hits[0])
}
function select(hit) {
  closePanels()
  selected = hit
  record(hit.object.userData.species)
  controls.stop()
  controls.show(false)
  $('toast').classList.remove('show')
  renderInfo()
  $('info').hidden = false
}
function renderInfo() {
  if (!selected) return
  const id = selected.object.userData.species
  const guest =
    (group ?? bottomSite(zone))?.guests.includes(id) ||
    (zone === 2 && [47, 48, 51, 52].includes(id)) ||
    (zone === 3 && [0, 39].includes(id)) ||
    (zone === 0 && id === 19)
  $('guest').hidden = !guest
  $('guest').textContent = tr('Guest species')
  const [name, latin, text] = species[id]
  const [title, notes] = isChinese() ? guideZh[id] : [name, text]
  $('latin').textContent = latin
  const heading = $('info').querySelector('h2')
  if (isChinese()) infoHeading(heading, title)
  else heading.textContent = title
  $('info').querySelector('p').textContent = notes
  $('follow').textContent = tr(
    following ? 'Stop following' : selected.object.userData.fixed ? 'Look closer' : 'Follow',
  )
  $('nextSpecies').hidden = !cycleFor(id)
  $('nextJelly').hidden = !jellyIds.includes(id)
}
function regionTitle() {
  const collection = group ?? bottomSite(zone)
  $('groupBar').hidden = !collection
  $('leaveGroup').hidden = !group
  $('groupFollow').textContent = tr(group ? 'Follow' : 'Look closer')
  if (collection)
    $('groupName').textContent = tr(collection.name) + ' · ' + tr(collection.ids.length + ' species')
  const [name, region] = zones[zone]
  $('zone').querySelector('small').textContent = tr(region)
  $('zone').querySelector('h1').textContent = tr(name)
  $('coordinates').textContent = coordinates(zones[zone])
  $('highlight').textContent = group ? $('groupName').textContent : tr(zones[zone][5])
}
function localize() {
  regionTitle()
  renderInfo()
  controls.refresh()
  refreshJournal()
  showChart(zone)
  $('toast').classList.remove('show')
  document.querySelector('#guide a').href = isChinese()
    ? './public/credits.html?lang=zh-CN'
    : './public/credits.html'
  $('sound').title = tr($('sound').classList.contains('on') ? 'Mute sound' : 'Enable sound')
  $('full').title = tr(document.fullscreenElement ? 'Exit full screen' : 'Full screen')
  for (const b of document.querySelectorAll('button[title]:not([data-area])'))
    b.setAttribute('aria-label', b.title)
  for (const id of ['swim', 'inspect', 'photo', 'vr'])
    $(id).setAttribute('aria-label', $(id).textContent.trim())
}
$('language').onchange = () => {
  setLanguage($('language').value)
  localize()
  $('language').blur()
}
function turn(horizontal, vertical) {
  if (following && selected.object.userData.cruise) {
    orbitYaw += horizontal
    orbitPitch += vertical
    if (selected.object.userData.bottom) {
      const tilt = orbitTilt(selected.object.userData)
      orbitPitch = clamp(orbitPitch, 0.23 - tilt, Math.PI / 2 - tilt)
    }
    return
  }
  stopFollowing()
  yaw += horizontal / zoom
  pitch += vertical / zoom
}
// Reset and tracking should take the short path even after multiple full turns.
function approachAngle(current, target, k) {
  const delta = target - current
  return target - Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - k)
}
let moved = false
const pointers = new Map(),
  distance = () => [...pointers.values()][0].distanceTo([...pointers.values()][1])
view.onpointerdown = (e) => {
  if (e.button !== 0) return
  view.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
  moved = pointers.size > 1
  clearTimeout(holdTimer)
  hold = false
  if (!moved && mode === 'swim' && !following)
    holdTimer = setTimeout(() => {
      if (pointers.size === 1 && !moved) {
        hold = true
        moved = true
        stopFollowing()
      }
    }, 360)
}
view.onpointermove = (e) => {
  const p = pointers.get(e.pointerId)
  if (!p) return
  if (pointers.size === 2) {
    const before = distance()
    p.set(e.clientX, e.clientY)
    zoom = clamp((zoom * distance()) / Math.max(1, before), 0.7, 3.7)
    return
  }
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y
  if (!moved && Math.hypot(dx, dy) < 4) return
  moved = true
  clearTimeout(holdTimer)
  if (following && selected.object.userData.cruise) turn(-dx * 0.005, dy * 0.004)
  else turn(dx * 0.003, dy * 0.003)
  p.set(e.clientX, e.clientY)
}
view.onpointerup = (e) => {
  clearTimeout(holdTimer)
  hold = false
  if (pointers.delete(e.pointerId) && !moved) click(e.clientX, e.clientY)
}
view.onlostpointercapture = view.onpointercancel = (e) => {
  clearTimeout(holdTimer)
  hold = false
  pointers.delete(e.pointerId)
}
view.onwheel = (e) => {
  zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.7, 3.7)
}
view.ondblclick = () => {
  if (mode === 'swim' && !moved) reset()
}
function pause() {
  const s = $('speed')
  if (+s.value) {
    previousSpeed = +s.value
    s.value = 0
    toast('Paused')
  } else {
    s.value = previousSpeed
    toast('Resumed')
  }
  s.oninput()
}
document.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => {
  keys.clear()
  tapped.clear()
  hold = false
  clearTimeout(holdTimer)
  pointers.clear()
}
document.onkeydown = (e) => {
  if (dialog.open || e.target.tagName === 'SELECT' || e.altKey || e.ctrlKey || e.metaKey) return
  if (
    e.target.tagName === 'INPUT' &&
    [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'PageUp',
      'PageDown',
      'Space',
      'Home',
      'End',
    ].includes(e.code)
  )
    return
  if (e.code.startsWith('Arrow')) {
    e.preventDefault()
    if (!e.repeat) {
      keys.add(e.code)
      // A quick tap can begin and end between two animation frames.
      tapped.add(e.code)
    }
    return
  }
  if (e.repeat && ['PageUp', 'PageDown', 'KeyJ', 'KeyH', 'KeyF', 'Space', 'KeyC', 'KeyV'].includes(e.code))
    return
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code))
    keys.add(e.code)
  const fn = {
    PageDown: $('next').onclick,
    PageUp: $('prev').onclick,
    KeyR: reset,
    KeyC: $('cruise').onclick,
    KeyV: $('steer').onclick,
    Equal: () => controls.adjust(1),
    Minus: () => controls.adjust(-1),
    NumpadAdd: () => controls.adjust(1),
    NumpadSubtract: () => controls.adjust(-1),
    KeyF: $('lamp').onclick,
    KeyM: $('map').onclick,
    KeyJ: $('log').onclick,
    KeyH: toggleUI,
    Escape: () => {
      controls.stop()
      controls.show(false)
      closePanels()
    },
    Space: pause,
  }[e.code]
  if (fn) {
    e.preventDefault()
    fn()
  }
}
$('photo').onclick = () => {
  if (renderer.xr.isPresenting) return
  const s = 3840 / Math.max(innerWidth, innerHeight)
  try {
    renderer.setPixelRatio(1)
    renderer.setSize(Math.round(innerWidth * s), Math.round(innerHeight * s), false)
    draw()
    const url = renderer.domElement.toDataURL('image/png')
    $('shot').querySelector('img').src = url
    $('shot').querySelector('a').href = url
    modal('shot')
  } finally {
    resize()
    draw()
  }
}
let t = 0,
  prev = 0,
  frames = 0,
  lastFps = 0
function render(ms, engine = renderer, eye = camera) {
  if (!Number.isFinite(ms)) return
  if (!prev || ms - prev > 900) {
    lastFps = ms
    frames = 0
  }
  const dt = clamp((ms - prev) / 1000, 0, 0.06)
  prev = ms
  const step = dt * (eye === camera ? $('speed').value / 100 : 1)
  t += step
  if (eye === camera) {
    swimming.setScalar(0)
    const input = !dialog.open && controls.read(keys, hold, tapped)
    tapped.clear()
    if (input.moving) {
      if (following) stopFollowing()
      yaw -= input.steer * dt * 1.55
      controls.swim(swimming, input, camera)
    }
    if (input.pan || input.tilt) {
      const stepAngle = dt * 1.65
      turn(input.pan * stepAngle, input.tilt * stepAngle)
    }
    const damping = Math.max(12, velocity.length() * 1.6, swimming.length() * 1.6)
    velocity.lerp(swimming, 1 - Math.exp(-dt * damping))
    if (!following) {
      destination.addScaledVector(velocity, dt)
      if (
        controls.cruising &&
        (destination.x < swimMin.x ||
          destination.x > swimMax.x ||
          destination.y < swimMin.y ||
          destination.y > swimMax.y ||
          destination.z < swimMin.z ||
          destination.z > swimMax.z)
      ) {
        controls.stop()
        velocity.setScalar(0)
        toast('Dive boundary reached · Turn to continue')
      }
      destination.clamp(swimMin, swimMax)
    }
    const orbiting = following && selected.object.userData.cruise
    if (orbiting) track(dt)
    drift.copy(destination)
    if ($('bob').checked) {
      drift.y += 0.046 * Math.sin(((t + 1.45) * Math.PI * 2) / 6.35)
      drift.x += 0.022 * Math.sin(0.7 * t)
    }
    const response = orbiting
      ? 13
      : !following && (input.moving || velocity.lengthSq() > 0.001)
        ? Math.max(10, damping * 0.8)
        : 2.35
    camera.position.lerp(drift, 1 - Math.exp(-dt * response))
    if (following && !orbiting) track(dt)
    const k = 1 - Math.exp(-dt * (following && !orbiting ? 5 : 13))
    camera.rotation.set(
      approachAngle(camera.rotation.x, pitch, k),
      approachAngle(camera.rotation.y, yaw, k),
      0,
      'YXZ',
    )
    camera.zoom = T.MathUtils.lerp(camera.zoom, zoom, following ? 1 - Math.exp(-dt * 3) : k)
    // Frame a close-up above the detail card on portrait phones.
    const liftSubject =
      following &&
      (selected.object.userData.bottom || selected.object.userData.species === 6) &&
      camera.aspect < 0.82 &&
      !$('info').hidden
    const besideCard =
      following && selected.object.userData.species === 6 && innerWidth > 600 && !$('info').hidden
    if (besideCard)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        Math.min(innerWidth * 0.27, 190),
        0,
        innerWidth,
        innerHeight,
      )
    else if (liftSubject)
      camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.2, innerWidth, innerHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
    else camera.updateProjectionMatrix()
  }
  if (eye === camera) instruments(camera, zone, selected)
  else eye.getWorldDirection(aim.value)
  world.update(t, step, eye, $('density').value / 100)
  if (eye === camera && !engine.xr.isPresenting) draw()
  else engine.render(world.scene, eye)
  if (!document.body.dataset.ready) {
    document.body.dataset.ready = 'true'
    world.loadDetails().catch((err) => console.warn('Detailed scan unavailable', err))
    $('loading').style.opacity = 0
    setTimeout(() => $('loading').remove(), 650)
  }
  frames++
  if (frames === 1 && !$('stats').innerText) $('stats').innerText = $('backend').innerText
  if (ms - lastFps >= 1000) {
    $('fps').value = Math.round((frames * 1000) / (ms - lastFps)) + ' FPS'
    $('stats').innerText = $('backend').innerText + ' · ' + $('fps').value
    frames = 0
    lastFps = ms
  }
}
if (resume && zones[resume.zone]) {
  change(
    resume.zone,
    families.find((f) => f.name === resume.family),
  )
  yaw = resume.yaw
  pitch = resume.pitch
  zoom = resume.zoom
  t = resume.t
  destination.fromArray(resume.pos)
  camera.position.copy(destination)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  camera.zoom = zoom
  for (const el of [...ranges, $('swimSpeed'), $('quality')]) {
    el.value = resume.settings[el.id]
    el.oninput?.()
  }
  $('mask').checked = resume.mask
  $('mask').onchange()
  $('bob').checked = resume.bob
  lamp(resume.lamp)
  resize()
  $('options').hidden = false
}
localize()
renderer.setAnimationLoop(render)
