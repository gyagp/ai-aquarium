// A low, filtered wash and individually pitched bubbles, synthesized locally.
let ctx,
  master,
  breathGain,
  filter,
  surfaced = false
export function air(value) {
  if (surfaced === value) return
  surfaced = value
  if (ctx) filter.frequency.setTargetAtTime(surfaced ? 1650 : 335, ctx.currentTime, 0.14)
}
function init() {
  ctx = new AudioContext()
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate)
  const channel = buffer.getChannelData(0)
  for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = surfaced ? 1650 : 335
  noise.buffer = buffer
  noise.loop = true
  noise.connect(filter).connect(master)
  noise.start()
  const regulator = ctx.createBiquadFilter()
  regulator.type = 'bandpass'
  regulator.frequency.value = 1120
  regulator.Q.value = 0.64
  breathGain = ctx.createGain()
  breathGain.gain.value = 0
  noise.connect(regulator).connect(breathGain).connect(master)
  for (const freq of [55, 82.41, 110.14, 164.82, 219.87]) {
    const o = ctx.createOscillator(),
      amp = ctx.createGain(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain()
    o.frequency.value = freq
    amp.gain.value = 0.024
    depth.gain.value = 0.019
    lfo.frequency.value = 0.03 + Math.random() * 0.1
    lfo.connect(depth).connect(amp.gain)
    o.connect(amp).connect(master)
    o.start()
    lfo.start()
  }
  setInterval(() => {
    if (ctx.state === 'running' && Math.random() < 0.26) bubbles()
  }, 950)
}
export function bubbles() {
  if (surfaced || !ctx || ctx.state !== 'running') return
  for (let i = 0; i < 4; i++) {
    const o = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + Math.random() * 0.46
    const hz = 220 + Math.random() * 680
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * 1.47, t + 0.08)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.019, t + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.157)
    o.connect(gain).connect(master)
    o.start(t)
    o.stop(t + 0.16)
  }
}
export async function toggleAudio() {
  if (!ctx) init()
  else if (ctx.state === 'running') {
    await ctx.suspend()
    return false
  }
  await ctx.resume()
  master.gain.setTargetAtTime(0.72, ctx.currentTime, 0.5)
  bubbles()
  return true
}
export function regulator(phase) {
  if (!breathGain || ctx.state !== 'running') return
  const level =
    phase < 2.85
      ? 0.032 * Math.sin((Math.PI * phase) / 2.85)
      : 0.088 * Math.sin((Math.PI * (phase - 2.85)) / 3.5) ** 2
  breathGain.gain.setTargetAtTime(surfaced ? 0 : level, ctx.currentTime, 0.06)
}
