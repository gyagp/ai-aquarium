import { serve } from './serve.mjs'
import { mkdirSync } from 'node:fs'

mkdirSync('test-results', { recursive: true })
const server = await serve(0)
try {
  const base = 'http://localhost:' + server.address().port + '/'
  process.env.URL = base
  await import('./passing.mjs')
  await import('./physics.mjs')
  await import('./rotation.mjs')
  await import('./look.mjs')
  await import('./xr-test.mjs')
  await import('./settings-test.mjs')
  process.env.URL = base + '?webgl'
  await import('./look.mjs?webgl')
} finally {
  await server.close()
}
