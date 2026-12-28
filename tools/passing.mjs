import assert from 'node:assert/strict'
import { BoxGeometry, InstancedMesh, Matrix4 } from '../vendor/three/three.webgpu.js'
import { collisions } from '../src/collisions.js'

for (const hz of [30, 60, 90]) {
  const school = new InstancedMesh(new BoxGeometry(0.96, 0.22, 0.1, 12, 1, 1), undefined, 2)
  school.userData.species = 5
  const solve = collisions(),
    m = new Matrix4()
  let minDistance = Infinity,
    lastX = -Infinity,
    earlyClearance = 0,
    maxStep = 0,
    lastZ = 0
  for (let frame = 0; frame <= 7 * hz; frame++) {
    const x = frame / hz - 2.5
    school.setMatrixAt(0, m.makeTranslation(x, 0, 0))
    school.setMatrixAt(1, m.makeTranslation(-x, 0, 0))
    solve([school], 0, 1 / hz)
    const data = school.instanceMatrix.array
    minDistance = Math.min(minDistance, Math.hypot(data[12] - data[28], data[14] - data[30]))
    if (x <= -1) earlyClearance = Math.max(earlyClearance, Math.abs(data[14]))
    assert.ok(data[12] > lastX, 'Head-on fish must keep moving')
    maxStep = Math.max(maxStep, Math.abs(data[14] - lastZ) * hz)
    lastX = data[12]
    lastZ = data[14]
  }
  console.log({ hz, earlyClearance, minDistance, maxStep, lastZ })
  assert.ok(earlyClearance > 0.15, 'Start passing before the bodies approach')
  assert.ok(minDistance > 0.5)
  assert.ok(maxStep < 1.5)
  assert.ok(Math.abs(lastZ) < 0.1)
}
