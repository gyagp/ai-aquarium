import { RenderPipeline } from 'three/webgpu'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { pass, vec2, vec4, screenUV, screenSize } from 'three/tsl'

// Use a single scene render for color and depth. Preserve the headset's own
// projection and multisampling by bypassing the desktop compositor in XR.
export function lens(renderer, scene, camera) {
  const frame = pass(scene, camera)
  const color = frame.getTextureNode()
  const contact = ao(frame.getTextureNode('depth'), null, camera)
  contact.radius.value = 0.47
  contact.thickness.value = 0.65
  contact.resolutionScale = 0.65
  const offset = vec2(1.12, 0).div(screenSize)
  const sample = (step) => color.sample(screenUV.add(step)).rgb
  const nearby = sample(offset)
    .add(sample(offset.negate()))
    .add(sample(offset.yx))
    .add(sample(offset.yx.negate()))
    .mul(0.25)
  const residual = color.rgb.sub(nearby).mul(0.38).clamp(-0.033, 0.045)
  const lit = color.rgb.add(residual).max(0).mul(contact.getTextureNode().r.mul(0.66).add(0.34))
  const pipe = new RenderPipeline(renderer, vec4(lit, 1))
  return () => pipe.render()
}
