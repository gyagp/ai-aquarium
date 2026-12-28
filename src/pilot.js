import { tr } from './i18n.js'
import { createElement, ChevronUp, ChevronDown } from 'lucide'
const $ = (id) => document.getElementById(id)
const limit = (n) => Math.max(-1, Math.min(1, n))
const axis = (n = 0) => Math.sign(n) * Math.max(0, (Math.abs(n) - 0.13) / 0.87)
function motion(throttle, lift, strafe, steer) {
  if (throttle) return throttle > 0 ? 'Forward' : 'Reverse'
  if (lift) return lift > 0 ? 'Ascend' : 'Descend'
  if (strafe) return 'Sideways'
  return steer ? 'Turning' : 'Idle'
}
export function pilot(notify, manual) {
  let canPoll = !!navigator.getGamepads
  const stick = $('stick'),
    panel = $('piloting'),
    cruise = $('cruise')
  let pointer = null,
    x = 0,
    z = 0,
    auto = false
  const held = new Set()
  function release() {
    pointer = null
    x = z = 0
    stick.firstElementChild.style.transform = ''
    held.clear()
    for (const id of ['dive', 'rise']) $(id).classList.remove('on')
  }
  const move = (e) => {
    if (e.pointerId !== pointer) return
    const box = stick.getBoundingClientRect()
    const r = box.width * 0.33
    x = (e.clientX - box.left - box.width / 2) / r
    z = (e.clientY - box.top - box.height / 2) / r
    const length = Math.max(1, Math.hypot(x, z))
    x /= length
    z /= length
    stick.firstElementChild.style.transform = 'translate(' + x * r + 'px,' + z * r + 'px)'
  }
  stick.onpointerdown = (e) => {
    if (pointer !== null || e.button !== 0) return
    manual()
    pointer = e.pointerId
    stick.setPointerCapture(pointer)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture = stick.onpointercancel = (e) => {
    if (e.pointerId !== pointer) return
    pointer = null
    x = z = 0
    stick.firstElementChild.style.transform = ''
  }
  for (const [id, icon] of [
    ['rise', ChevronUp],
    ['dive', ChevronDown],
  ]) {
    const btn = $(id)
    btn.prepend(createElement(icon))
    btn.onpointerdown = (e) => {
      manual()
      btn.setPointerCapture(e.pointerId)
      held.add(id)
      btn.classList.add('on')
    }
    btn.onlostpointercapture = btn.onpointercancel = () => {
      held.delete(id)
      btn.classList.remove('on')
    }
    btn.onkeydown = (e) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        e.stopPropagation()
        manual()
        held.add(id)
      }
    }
    btn.onkeyup = btn.onblur = () => held.delete(id)
  }
  function format(n) {
    return n.toFixed(n > 0 && (n < 0.1 || Math.round(n * 20) % 2) ? 2 : 1) + ' m/s'
  }
  function adjust(direction) {
    const n = Number($('pace').value)
    const band = direction > 0 ? n : n - 0.025
    const step = band < 0.2 ? 0.05 : band < 1 ? 0.1 : band < 4 ? 0.2 : band < 10 ? 1 : band < 30 ? 2 : 5
    speed(n + direction * step)
    if (panel.hidden) notify(tr('Swim speed') + ' · ' + $('paceValue').value)
    return $('paceValue').value
  }
  $('slower').onclick = () => adjust(-1)
  $('faster').onclick = () => adjust(1)
  function speed(n) {
    $('swimSpeed').value = n
    $('pace').value = $('swimSpeed').value
    $('speedValue').value = $('paceValue').value = format(Number($('pace').value))
  }
  for (const id of ['swimSpeed', 'pace']) $(id).oninput = () => speed($(id).value)
  speed($('pace').defaultValue)
  function setCruise(value) {
    auto = value
    cruise.setAttribute('aria-pressed', String(auto))
    cruise.textContent = tr(auto ? 'Stop cruise' : 'Cruise')
    $('steer').classList.toggle('on', auto)
  }
  cruise.onclick = () => {
    if (!auto) manual()
    setCruise(!auto)
    notify(auto ? 'Cruise on' : 'Cruise off')
  }
  function show(visible) {
    panel.hidden = !visible
    $('steer').setAttribute('aria-expanded', String(visible))
    if (!visible) release()
  }
  $('steer').onclick = () => {
    if (panel.hidden) manual()
    show(panel.hidden)
  }
  function stop() {
    release()
    setCruise(false)
  }
  window.addEventListener('blur', stop)
  return {
    show,
    stop,
    refresh: () => setCruise(auto),
    adjust,
    get cruising() {
      return auto
    },
    read(keys, hold, tapped) {
      // Standard gamepad axes, analog triggers and the on-screen remote share a neutral zone.
      let pad
      if (canPoll && document.hasFocus()) {
        try {
          pad = Array.from(navigator.getGamepads()).find(
            (device) => device?.connected && device.mapping === 'standard',
          )
        } catch (error) {
          // Embedding pages can disable Gamepad access through Permissions Policy.
          if (error.name !== 'SecurityError') throw error
          canPoll = false
        }
      }
      const pressed = (code) => Number(keys.has(code) || tapped.has(code))
      const key = (a, b) => pressed(a) - pressed(b)
      const pan = key('ArrowLeft', 'ArrowRight')
      const tilt = key('ArrowUp', 'ArrowDown')
      const trigger = (i) => pad?.buttons[i]?.value ?? 0
      const steer = limit(axis(x) + axis(pad?.axes[0]))
      const drive = limit(-axis(z) - axis(pad?.axes[1]) + trigger(7) - trigger(6) + key('KeyW', 'KeyS'))
      if (auto && (hold || drive)) setCruise(false)
      const throttle = drive || Number(hold || auto)
      const lift = limit(
        key('KeyE', 'KeyQ') + Number(held.has('rise')) - Number(held.has('dive')) - axis(pad?.axes[3]),
      )
      const strafe = key('KeyD', 'KeyA')
      const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
      const top = Math.min(+$('pace').max, Number($('pace').value) * (sprint ? 1.65 : 1))
      const strength = Math.min(1, Math.hypot(strafe, lift, throttle))
      if (!panel.hidden) {
        const state = motion(throttle, lift, strafe, steer || pan || tilt)
        const speed = format(top * strength)
        if ($('motion').textContent !== tr(state)) $('motion').textContent = tr(state)
        if ($('throttle').textContent !== speed) $('throttle').textContent = speed
        if (pointer === null)
          stick.firstElementChild.style.transform =
            steer || throttle ? 'translate(' + steer * 85 + '%,' + -throttle * 85 + '%)' : ''
      }
      return { steer, pan, tilt, throttle, lift, strafe, top, moving: !!(steer || strength) }
    },
    swim(vector, input, camera) {
      vector.set(input.strafe, 0, -input.throttle).applyQuaternion(camera.quaternion)
      vector.y += input.lift
      vector.clampLength(0, 1).multiplyScalar(input.top)
    },
  }
}
