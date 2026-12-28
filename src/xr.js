import { bottomSite } from './benthic-data.js'
import { zones } from './chart.js'
import { tr } from './i18n.js'
import { xrChart } from './xr-chart.js'
import * as T from 'three/webgpu'
import { lamp } from './diver.js'
import { torch } from './ocean.js'

// Older headsets expose XRWebGLBinding only. Keep the desktop WebGPU canvas
// intact while the XR session uses a separate Three.js backend.
export function createXR(renderer, world, render, change, current, controls, explain) {
  let fallback, active
  const rig = new T.Group(),
    head = new T.PerspectiveCamera(70, 1, 0.05, 150)
  rig.position.set(0, 0, 10)
  rig.add(head)
  world.scene.add(rig)
  // A short-lived readout for the headset, where DOM controls are hidden.
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 96
  const speedMap = new T.CanvasTexture(canvas)
  speedMap.colorSpace = T.SRGBColorSpace
  const speedPanel = new T.Mesh(
    new T.PlaneGeometry(0.53, 0.1325),
    new T.MeshBasicMaterial({ map: speedMap, transparent: true, depthWrite: false, depthTest: false }),
  )
  speedPanel.visible = false
  speedPanel.renderOrder = 890
  world.scene.add(speedPanel)
  let speedUntil = 0
  function showSpeed(label, ms) {
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, 384, 96)
    ctx.fillStyle = '#03192bdf'
    ctx.beginPath()
    ctx.roundRect(0, 0, 384, 96, 48)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#86f6e4'
    ctx.font = 'bold 54px sans-serif'
    ctx.fillText(label, 192, 68)
    speedMap.needsUpdate = true
    speedUntil = ms + 1600
  }
  function positionRig() {
    if (bottomSite(current())) rig.position.set(0, -2.28, 8.6)
    else rig.position.set(0, 0, 10)
  }
  function enterSite(index) {
    change(index)
    positionRig()
  }
  const atlas = xrChart(world.scene, head, enterSite, current)
  async function start() {
    if (active) return
    if (!window.isSecureContext)
      return explain('WebXR requires a secure connection. Open this page over HTTPS in your headset browser.')
    if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-vr').catch(() => false)))
      return explain(
        'No VR headset detected. Connect a WebXR headset or open this page over HTTPS in its browser.',
      )
    let session
    let restoreBuffers
    const controllers = []
    let previous,
      speedLatch = false
    const drive = new T.Vector3(),
      min = new T.Vector3(-3, -2.7, 3),
      max = new T.Vector3(3, 2, 14)
    const deadzone = (n) => Math.sign(n) * Math.max(0, (Math.abs(n) - 0.17) / 0.83)
    const frame = (ms) => {
      if (!active || !Number.isFinite(ms)) return
      const step = Math.min(0.05, (ms - (previous ?? ms)) / 1000)
      previous = ms
      const speed = Number(document.getElementById('swimSpeed').value)
      for (const source of session.inputSources) {
        if (atlas.board.visible) {
          const right = controllers.find(([ctrl]) => ctrl.userData.hand === 'right')
          if (right) atlas.point(right[0])
          break
        }
        const axes = source.gamepad?.axes
        if (!axes || axes.length < 2) continue
        const [x, y] = axes.slice(-2).map(deadzone)
        if (source.handedness === 'left') {
          drive.set(x, 0, y).clampLength(0, 1).applyQuaternion(head.quaternion)
          rig.position.addScaledVector(drive, step * speed)
        } else {
          rig.position.y -= y * step * speed * 0.68
          if (Math.abs(x) < 0.3) speedLatch = false
          if (!speedLatch && Math.abs(x) > 0.7 && Math.abs(y) < 0.32) {
            showSpeed(controls.adjust(Math.sign(x)), ms)
            speedLatch = true
          }
        }
      }
      max.y = zones[current()][2] + 0.42 - head.position.y
      rig.position.clamp(min, max)
      speedPanel.visible = ms < speedUntil && !atlas.board.visible
      if (speedPanel.visible) {
        head.getWorldPosition(speedPanel.position)
        head.getWorldQuaternion(speedPanel.quaternion)
        speedPanel.translateZ(-1.55)
        speedPanel.translateY(-0.39)
      }
      render(ms, active, head)
    }
    const cleanup = () => {
      if (!active) return
      restoreBuffers?.()
      speedUntil = 0
      speedPanel.visible = false
      document.body.classList.remove('immersive')
      atlas.board.visible = false
      for (const [controller, trigger, grip, connected] of controllers) {
        controller.removeEventListener('connected', connected)
        controller.removeEventListener('select', trigger)
        controller.removeEventListener('squeeze', grip)
        rig.remove(controller)
      }
      if (active !== renderer) {
        active.setAnimationLoop(null)
        renderer.setAnimationLoop(render)
      }
      rig.position.set(0, 0, 10)
      active = null
    }
    try {
      const gpu = renderer.backend.isWebGPUBackend && !!globalThis.XRGPUBinding
      session = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: gpu ? ['webgpu', 'layers'] : ['layers'],
      })
      active = renderer
      if (renderer.backend.isWebGPUBackend && !(gpu && session.enabledFeatures?.includes('webgpu'))) {
        fallback ??= new T.WebGPURenderer({ forceWebGL: true, antialias: true })
        active = fallback
        active.xr.enabled = true
        await active.init()
        active.setSize(innerWidth, innerHeight)
        await renderer.setAnimationLoop(null)
      }
      active.xr.enabled = true
      active.xr.setReferenceSpaceType('local')
      for (let i = 0; i < 2; i++) {
        const ctrl = active.xr.getController(i)
        const connected = (e) => {
          ctrl.userData.hand = e.data.handedness
        }
        ctrl.addEventListener('connected', connected)
        const grip = (e) => {
          if (e.data?.handedness === 'left') atlas.toggle()
          else if (!atlas.board.visible) enterSite(current() + 1)
        }
        const trigger = (e) => {
          if (atlas.board.visible) {
            if (e.data?.handedness === 'right') atlas.select(ctrl)
            return
          }
          if (e.data?.handedness === 'left') lamp(!torch.value)
          else {
            const point = ctrl.localToWorld(new T.Vector3(0, 0, -7))
            world.splash(point)
          }
        }
        ctrl.addEventListener('select', trigger)
        ctrl.addEventListener('squeeze', grip)
        controllers.push([ctrl, trigger, grip, connected])
        rig.add(ctrl)
      }
      // In Three r187 the WebGL fallback caches attachments by framebuffer
      // in a WeakMap. A default XR framebuffer (e.g. IWER) has a null handle
      // and uses BACK, so there are no color attachments to register.
      if (active.backend.isWebGLBackend) {
        const state = active.backend.state,
          original = state.drawBuffers
        state.drawBuffers = function (context, fb) {
          if (fb == null && context.textures !== null) return
          return original.call(this, context, fb)
        }
        restoreBuffers = () => {
          state.drawBuffers = original
        }
      }
      positionRig()
      controls.stop()
      document.body.classList.add('immersive')
      await active.setAnimationLoop(frame)
      await active.xr.setSession(session)
      session.addEventListener(
        'end',
        () => {
          if (active === renderer) renderer.setAnimationLoop(render)
          cleanup()
        },
        { once: true },
      )
    } catch (error) {
      if (session) await session.end().catch(() => {})
      cleanup()
      renderer.setAnimationLoop(render)
      explain(
        tr('Could not start VR. Check the headset connection, browser permissions and WebXR support.') +
          ' ' +
          error.message,
      )
    }
  }
  return start
}
