import { extension, boostColors, powerAt } from '../game/boosts'
import type { Skin } from '../game/progress'
import { skins } from '../game/progress'
import { tier, pixelRatio } from './quality'
import {
  Shape,
  ShapeGeometry,
  WebGLRenderer,
  TorusGeometry,
  Scene,
  PerspectiveCamera,
  Fog,
  InstancedMesh,
  PlaneGeometry,
  MeshBasicMaterial,
  Object3D,
  Color,
} from 'three'
const canvas = document.querySelector('canvas')!
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  window.dispatchEvent(new Event('blur'))
  const dialog = document.createElement('dialog')
  dialog.textContent = 'Graphics interrupted. Reload to restart.'
  document.body.append(dialog)
  dialog.showModal()
})
canvas.addEventListener('webglcontextrestored', () => location.reload())
const gl = canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: false })
if (!gl) {
  document.body.textContent =
    'This tunnel needs WebGL 2. Enable hardware acceleration or try another browser.'
  throw Error('WebGL unavailable')
}
const renderer = new WebGLRenderer({ canvas, context: gl })
export const scene = new Scene(),
  camera = new PerspectiveCamera(76, 1, 0.1, 125)
scene.background = new Color(0x060519)
const fog = (scene.fog = new Fog(0x060519, 9, 93))
let viewHeight = 0,
  viewWidth = 0,
  framed = false
export function resize() {
  // CSS owns the viewport. Never let the previous drawing buffer set the layout width after rotation.
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  if (!width || !height) return
  viewHeight = height
  viewWidth = width
  framed = false
  const ratio = pixelRatio(width, height, devicePixelRatio)
  if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
  if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio))
    renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
const n = 16,
  rows = 29,
  dummy = new Object3D(),
  material = new MeshBasicMaterial()
const tileMaterial = material.clone()
tileMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 tileUV;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tileUV=uv;')
  shader.fragmentShader =
    'varying vec2 tileUV;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec2 edge=min(tileUV,1.-tileUV);
 float rail=exp(-edge.x*22.);
 float rim=exp(-edge.y*55.);
 diffuseColor.rgb+=vec3(.04,.04,.32)*(rail+rim)*.6;
 `,
    )
}
const tiles = new InstancedMesh(new PlaneGeometry(), tileMaterial, n * rows * 3)
tiles.frustumCulled = false
scene.add(tiles)
const color = new Color()
for (let j = 0; j < rows; j++)
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n
    dummy.rotation.set(-Math.PI / 2, 0, a, 'ZXY')
    for (let k = 0; k < 3; k++) {
      const idx = (j * n + i) * 3 + k
      const x = k === 1 ? -0.98 : 0
      dummy.position.set(
        (k ? 4.99 : 5) * Math.sin(a) + x * Math.cos(a),
        -(k ? 4.99 : 5) * Math.cos(a) + x * Math.sin(a),
        -j * 4 + (k === 2 ? 1.97 : 0),
      )
      dummy.scale.set(k === 1 ? (i % 2 === 0 ? 0.085 : 0.032) : 1.99, k === 2 ? 0.085 : 4, 1)
      dummy.updateMatrix()
      tiles.setMatrixAt(idx, dummy.matrix)
    }
  }
const zones = [
  [0x060519, 0x121037, 0x191244, 0x49faff, 0xe341ff, 0x6453ff, 0x584cbc, 0xe445ff],
  [0x150512, 0x341023, 0x240722, 0xffac50, 0xff3262, 0xe45045, 0x9c3050, 0xff963a],
  [0x021724, 0x06273a, 0x081736, 0x44ffbc, 0x00baff, 0x197db0, 0x147999, 0x57ffe2],
  [0x110d23, 0x211939, 0x171530, 0xfff5ac, 0xb6adff, 0x957ee0, 0x55447d, 0xfacb76],
]
let zone = -1,
  style = 0
export function setStyle(index: number, trail: number) {
  style = trail
  if (zone === index) return
  zone = index
  const palette = zones[index]
  fog.color.setHex(palette[0])
  ;(scene.background as Color).copy(fog.color)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const base = (j * n + i) * 3
      const stripe = index === 2 ? (i + j) % 4 : i % 4
      tiles.setColorAt(base, color.setHex(palette[1 + ((index === 1 ? j : i) % 2)]))
      tiles.setColorAt(base + 1, color.setHex(palette[stripe === 0 ? 3 : stripe === 2 ? 4 : 5]))
      tiles.setColorAt(base + 2, color.setHex(palette[j % 4 ? 6 : 7]))
    }
  tiles.instanceColor!.needsUpdate = true
}
setStyle(0, 0)
export function draw(distance: number) {
  tiles.position.z = distance % 16
  renderer.render(scene, camera)
}
import { BoxGeometry, CircleGeometry, Mesh, AdditiveBlending } from 'three'
import { Run, gap } from '../game/run'
// Unlit round objects face the camera. A disc has the same silhouette as a sphere.
const disc = new CircleGeometry(1, 32)
const particle = new CircleGeometry(1, 16)
const player = new Mesh(disc, new MeshBasicMaterial({ color: 0xf3ffff }))
player.scale.setScalar(0.42)
const marks = new Map<string, ShapeGeometry>()
for (const { mark } of skins) {
  if (!mark) continue
  const shape = new Shape()
  mark.split(' ').forEach((point, i) => {
    const [x, y] = point.split(',').map(Number)
    if (i === 0) shape.moveTo(x / 50 - 1, 1 - y / 50)
    else shape.lineTo(x / 50 - 1, 1 - y / 50)
  })
  shape.closePath()
  marks.set(mark, new ShapeGeometry(shape))
}
const symbol = new Mesh(marks.values().next().value!, new MeshBasicMaterial({ transparent: true }))
// Keep the emblem legible above the additive trail during straight runs.
symbol.renderOrder = 3
const rim = new Mesh(disc, symbol.material)
rim.scale.setScalar(1.08)
rim.renderOrder = 1
rim.position.z = -0.02
player.material.transparent = true
player.renderOrder = 2
player.add(rim)
symbol.position.z = 0.02
player.add(symbol)

const ghost = new Mesh(
  new TorusGeometry(0.33, 0.052, 5, 28),
  new MeshBasicMaterial({ color: 0xff93ed, transparent: true, opacity: 0.8, depthWrite: false }),
)
scene.add(ghost)
const hazard = material.clone()
hazard.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 panel;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n panel=uv;')
  shader.fragmentShader =
    'varying vec2 panel;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec2 border=min(panel,1.-panel);
 float edge=min(border.x,border.y);
 float glow=exp(-20.*edge);
 float chevron=abs(panel.y-.42-.6*abs(panel.x-.5));
 float stripe=(1.-smoothstep(.05,.08,chevron))*step(.19,border.x);
 diffuseColor.rgb=diffuseColor.rgb*(.38+glow)+vec3(1.,.22,.13)*(glow+stripe);
 `,
    )
}
const walls = new InstancedMesh(new BoxGeometry(1.58, 2, 1.4), hazard, 96)
const gems = new InstancedMesh(disc, material, 6)
const halo = new InstancedMesh(
  particle,
  new MeshBasicMaterial({
    transparent: true,
    opacity: 0.16,
    blending: AdditiveBlending,
    depthWrite: false,
  }),
  21,
)
scene.add(player, walls, gems, halo)
walls.frustumCulled = gems.frustumCulled = halo.frustumCulled = false
const orbColor = new Color(0x00edff),
  pickupColors = boostColors.map((c) => new Color(c)),
  fire = new Color(0xff4928),
  sun = new Color(0xfff689)
const palettes = [0xffffff, 0xff68e0, 0x69ffcc, 0xffad53].map((c) => new Color(c))
function glow(y: number, z: number, c: Color, h: number) {
  for (let j = 0; j < 3; j++) {
    dummy.position.set(0, y, z)
    dummy.scale.setScalar(0.5 + j * 0.14)
    dummy.updateMatrix()
    halo.setMatrixAt(h, dummy.matrix)
    halo.setColorAt(h++, c)
  }
  return h
}

const trail = new InstancedMesh(particle, halo.material, 14)
const mint = new Color(0x48ffad)
const ring = new Mesh(new TorusGeometry(0.75, 0.045, 6, 48), new MeshBasicMaterial({ color: mint }))
const sparks = new InstancedMesh(new BoxGeometry(0.085, 0.34, 0.09), ring.material, 24)
sparks.frustumCulled = false
scene.add(ring, sparks)
const meshes = [walls, gems, halo, trail, sparks]
trail.frustumCulled = false
scene.add(trail)
export function render(run: Run, alpha: number, reduced = false, menu = false, clip = false) {
  const d = Math.max(0, run.distance + ((alpha - 1) * run.speed) / 60)
  const yNow = run.previous + (run.y - run.previous) * alpha
  tiles.count = (tier < 2 ? 20 : rows) * n * 3
  fog.far = tier < 2 ? 60 : 93
  camera.fov = 76 + (run.speed - 18) * 0.55
  camera.rotation.z =
    reduced || clip ? 0 : menu ? 0.25 * Math.sin(d * 0.015) : 0.035 * Math.sin(d * 0.045)
  const compactMenu = menu && camera.aspect <= 1 && viewHeight < 690
  const wideMenu = menu && camera.aspect > 1 && viewHeight <= 650
  // Shift the view within the frame without moving the camera through the tunnel wall.
  if ((compactMenu || wideMenu) && !framed) {
    const up = compactMenu ? Math.min(0.14, Math.max(0.04, (620 - viewHeight) / 1000)) : 0
    camera.setViewOffset(
      viewWidth,
      viewHeight,
      wideMenu ? viewWidth * 0.055 : 0,
      viewHeight * up,
      viewWidth,
      viewHeight,
    )
    framed = true
  } else if (!compactMenu && !wideMenu && camera.view?.enabled) {
    camera.clearViewOffset()
    framed = false
  } else camera.updateProjectionMatrix()
  player.position.set(0, yNow, -10)
  ghost.visible = !!run.sprint?.ghost && !run.finished
  if (ghost.visible && run.sprint) {
    const prev = run.sprint.height(Math.max(0, run.ticks - 1))
    ghost.position.set(-0.94, prev + (run.sprint.height(run.ticks) - prev) * alpha, -10)
  }
  camera.position.y = yNow * (compactMenu ? 0.81 : menu ? 0.67 : 0.24)
  let w = 0,
    g = 0,
    h = 0
  dummy.rotation.set(0, 0, 0)
  const aura = run.power === 3 ? pickupColors[3] : run.shield ? mint : orbColor
  h = glow(yNow, -10, aura, h)
  ring.visible = run.shield
  ring.position.copy(player.position)
  ring.scale.setScalar(reduced ? 1 : 1 + 0.065 * Math.sin(d * 0.65))
  const age = (run.ticks - run.burstTick) / 28
  sparks.count = tier && !reduced && age < 1 ? 24 : 0
  for (let j = 0; j < sparks.count; j++) {
    const angle = (j * Math.PI) / 12
    const radius = 0.55 + age * (3 + (j % 4))
    dummy.position.set(
      radius * Math.sin(angle),
      run.burstY + radius * Math.cos(angle),
      -10 + age * (j % 5),
    )
    dummy.rotation.z = -angle
    dummy.scale.setScalar(1 - age)
    dummy.updateMatrix()
    sparks.setMatrixAt(j, dummy.matrix)
  }
  dummy.rotation.z = 0
  trail.count = tier && !reduced ? 14 : 0
  for (let i = 0; i < trail.count; i++) {
    const phase = i * 0.85 - run.ticks * 0.18
    dummy.position.set(
      style === 2 || run.fever ? 0.24 * Math.sin(phase) : 0,
      run.history[(run.ticks + 180 - i) % 180],
      -10 + i * 0.21,
    )
    dummy.scale.setScalar(0.34 - i * 0.022)
    dummy.updateMatrix()
    trail.setMatrixAt(i, dummy.matrix)
    trail.setColorAt(
      i,
      run.fever || style === 3
        ? color.setHSL(((i * 5 + run.ticks) % 70) / 70, 0.95, 0.58)
        : style === 1
          ? color.lerpColors(sun, fire, i / 10)
          : style === 2
            ? pickupColors[4]
            : aura,
    )
  }
  const start = Math.max(0, Math.floor((d - 42) / gap))
  for (let i = start; i < start + 6; i++) {
    const z = d - 42 - i * gap - 10,
      mask = run.mask(i)
    if (i === run.shattered || z > 1 || z < -fog.far) continue
    if (!run.collected(i)) {
      const y = mask & 1 ? 4.42 : -4.42
      const power = powerAt(i, !!run.sprint),
        gem = pickupColors[power]
      h = glow(y, z, gem, h)
      dummy.scale.setScalar(power ? 0.49 : 0.36)
      dummy.updateMatrix()
      gems.setMatrixAt(g, dummy.matrix)
      gems.setColorAt(g++, gem)
    }
    dummy.scale.set(1, 1, 1)
    for (let j = 0; j < n; j++)
      if (mask & (1 << j)) {
        const a = (j * Math.PI) / 8
        const reach = j === 0 || j === 8 ? extension(i, run.ticks) : 0,
          r = 4 - reach / 2
        dummy.scale.y = 1 + reach / 2
        dummy.position.set(r * Math.sin(a), -r * Math.cos(a), z)
        dummy.rotation.z = a
        dummy.updateMatrix()
        walls.setMatrixAt(w, dummy.matrix)
        walls.setColorAt(w++, color.setHex(reach ? 0xff6530 : j % 2 ? 0xd41257 : 0xff2858))
      }
  }
  walls.count = w
  gems.count = g
  halo.count = h
  for (const mesh of meshes) {
    if (!mesh.count) continue
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
  const theme = Math.floor(run.score / 500) % palettes.length
  tiles.material.color
    .lerpColors(
      palettes[theme],
      palettes[(theme + 1) % palettes.length],
      Math.max(0, ((run.score % 500) - 400) / 100),
    )
    .multiplyScalar(0.96 + 0.04 * Math.sin(d * 0.4))
  draw(d)
}

export function setOrb({ color, mark }: Skin) {
  rim.visible = symbol.visible = Boolean(mark)
  if (mark) {
    symbol.geometry = marks.get(mark)!
    symbol.material.color.set(color)
  }

  orbColor.set(color)
  if (mark) player.material.color.set('#21153f')
  else player.material.color.set(color).lerp(white, 0.56)
}
const white = new Color(0xffffff)
