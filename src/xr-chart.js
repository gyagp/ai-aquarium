import { tr } from './i18n.js'
import * as T from 'three/webgpu'
import { zones, projectSite, coordinates } from './chart.js'

// A world-space board stays where the diver opened it, allowing free head motion.
export function xrChart(scene, head, enter, current) {
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 900
  const ctx = canvas.getContext('2d')
  const map = new Image()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const board = new T.Mesh(
    new T.PlaneGeometry(2.24, 1.26),
    new T.MeshBasicMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true }),
  )
  board.visible = false
  board.renderOrder = 900
  scene.add(board)
  const cursor = new T.Mesh(
    new T.RingGeometry(0.011, 0.015, 32),
    new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true }),
  )
  cursor.renderOrder = 901
  board.add(cursor)
  const ray = new T.Raycaster()
  let hover = -1
  function redraw() {
    ctx.fillStyle = '#052b41'
    ctx.fillRect(0, 0, 1600, 900)
    if (map.naturalWidth) ctx.drawImage(map, 0, 0, 1600, 800)
    ctx.textAlign = 'center'
    const label = (text, x, y, width, fill = '#02192efa') => {
      ctx.beginPath()
      ctx.roundRect(x - width / 2, y - 32, width, 65, 22)
      ctx.fillStyle = fill
      ctx.fill()
      ctx.fillStyle = 'white'
      ctx.fillText(text, x, y + 12)
    }
    ctx.font = 'bold 38px sans-serif'
    label(tr('Dive map'), 161, 65, 240)
    ctx.font = '29px sans-serif'
    label(tr('Point and pull the right trigger to dive   ·   Left grip to close'), 800, 852, 985)
    zones.forEach((site, i) => {
      const [x, y] = projectSite(site)
      const active = hover === i
      ctx.beginPath()
      ctx.arc(x * 1600, y * 800, active ? 35 : 29, 0, Math.PI * 2)
      ctx.fillStyle = active ? '#fff3a1' : i === current() ? '#86f6e4' : '#031f30'
      ctx.fill()
      ctx.strokeStyle = '#d5ffff'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = active || i === current() ? '#031f30' : '#ffffff'
      ctx.fillText(String(i + 1), x * 1600, y * 800 + 10)
    })
    const site = zones[hover >= 0 ? hover : current()]
    label(tr(site[0]) + '  ·  ' + tr(site[1]) + '  ·  ' + site[2] + ' m', 1080, 65, 800)
    label(tr(site[5]) + '   /   ' + coordinates(site), 800, 747, 1100)
    tex.needsUpdate = true
  }
  map.onload = () => {
    if (board.visible) redraw()
  }
  map.src = './public/chart.webp'
  function point(ctrl) {
    if (!board.visible) return
    ray.setFromXRController(ctrl)
    const hit = ray.intersectObject(board, false)[0]
    cursor.visible = !!hit
    let next = -1
    if (hit) {
      cursor.position.copy(board.worldToLocal(hit.point))
      const { x, y } = hit.uv
      let radius = 72
      zones.forEach((site, i) => {
        const [u, v] = projectSite(site)
        const d = Math.hypot((x - u) * 1600, (1 - y) * 900 - v * 800)
        if (d < radius) {
          radius = d
          next = i
        }
      })
    }
    if (next !== hover) {
      hover = next
      redraw()
    }
  }
  function toggle() {
    board.visible = !board.visible
    if (!board.visible) return
    head.getWorldPosition(board.position)
    head.getWorldQuaternion(board.quaternion)
    board.translateZ(-1.65)
    cursor.visible = false
    hover = -1
    redraw()
  }
  return {
    board,
    toggle,
    point,
    select(ctrl) {
      point(ctrl)
      if (hover >= 0) {
        board.visible = false
        enter(hover)
      }
    },
  }
}
