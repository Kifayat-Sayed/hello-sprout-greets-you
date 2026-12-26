import { Fragment, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, rng, PATH } from '../world/terrain'
import { live } from '../store'

const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'

// CPU copy of the GPU wind (shaders/wind.js) so a landed butterfly rides its swaying flower
export function windJS(x, z, k, flex, t) {
  const g = 0.6 + 0.4 * Math.sin(t * 0.21 + x * 0.013) + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.37 - x * 0.05 - z * 0.035), 6)
  const w = Math.sin(t * 1.3 + x * 0.35 + z * 0.21) * 0.6 + Math.sin(t * 2.3 + x * 0.9 - z * 0.6) * 0.25 + Math.sin(t * 0.7 - z * 0.12) * 0.5
  const s = Math.sin(t * 1.9 + x * 1.7) * 0.18
  const m = (w * 0.55 + 0.45) * g
  return [(0.85 * m - 0.3 * s) * flex * k * k, (0.35 * m + 0.8 * s) * flex * k * k]
}

const PATTERNS = [
  { base: '#f7d21e', edge: '#7a5a08', spots: '#fff6b0', vein: '#a07a10' }, // yellow
  { base: '#f28a1c', edge: '#1a1208', spots: '#ffffff', vein: '#2a1a08' }, // orange
  { base: '#3f8cf0', edge: '#0d1a3a', spots: '#bfe0ff', vein: '#173a7a' }, // blue
  { base: '#f6f2ea', edge: '#3a3a3a', spots: '#222222', vein: '#9a9a9a' }, // white
  { base: '#f58cc0', edge: '#5a1a3a', spots: '#ffe0f0', vein: '#8a2a5a' }, // pink
  { base: '#a86ae0', edge: '#2a1040', spots: '#f0d8ff', vein: '#4a2a7a' }, // violet
]

function wingTexture(p) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  // one wing (pair of lobes) drawn on the right side; the body edge is x = 0
  const shape = new Path2D()
  shape.moveTo(4, 64)
  shape.bezierCurveTo(30, 0, 120, -6, 122, 30)
  shape.bezierCurveTo(124, 52, 80, 62, 70, 66)
  shape.bezierCurveTo(108, 78, 104, 122, 70, 124)
  shape.bezierCurveTo(40, 126, 18, 92, 4, 66)
  shape.closePath()
  g.save()
  g.clip(shape)
  const grd = g.createRadialGradient(10, 64, 4, 10, 64, 130)
  grd.addColorStop(0, p.vein)
  grd.addColorStop(0.25, p.base)
  grd.addColorStop(0.8, p.base)
  grd.addColorStop(1, p.edge)
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = p.vein
  g.lineWidth = 2
  for (let i = 0; i < 7; i++) {
    g.beginPath()
    g.moveTo(6, 64)
    const a = -1.2 + i * 0.4
    g.quadraticCurveTo(50 + Math.cos(a) * 20, 64 + Math.sin(a) * 30, 6 + Math.cos(a) * 120, 64 + Math.sin(a) * 70)
    g.stroke()
  }
  g.lineWidth = 9
  g.strokeStyle = p.edge
  g.stroke(shape)
  g.fillStyle = p.spots
  for (const [x, y, r] of [[104, 26, 5], [92, 16, 4], [112, 40, 4], [80, 108, 5], [94, 98, 3]]) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function wingGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1)
  geometry.translate(0.5, 0, 0)
  geometry.rotateX(Math.PI / 2)
  return geometry
}

function wingMaterial(texture) {
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: '#ffffff',
    emissiveIntensity: 0.45,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.6,
  })
}

const FORMATION_PHRASE = '9 12 25 SARHA'
const FORMATION_FONT_SIZE = 168
const FORMATION_GLYPH_COUNT = Array.from(FORMATION_PHRASE).filter((character) => character !== ' ').length

function samplePhrasePoints(count) {
  const canvas = document.createElement('canvas')
  canvas.width = 1800
  canvas.height = 280
  const context = canvas.getContext('2d')
  if (!context) return Array.from({ length: count }, () => ({ x: 0, y: 0, glyphIndex: 0 }))

  context.font = `600 ${FORMATION_FONT_SIZE}px Georgia, serif`
  context.textBaseline = 'alphabetic'
  context.fillStyle = '#ffffff'
  const glyphs = []
  let totalWidth = 0
  for (const character of FORMATION_PHRASE) {
    const advance = character === ' ' ? 72 : context.measureText(character).width + 13
    glyphs.push({ character, start: totalWidth, end: totalWidth + advance })
    totalWidth += advance
  }
  const left = (canvas.width - totalWidth) / 2
  const baseline = 218
  let cursor = left
  for (const glyph of glyphs) {
    if (glyph.character !== ' ') context.fillText(glyph.character, cursor, baseline)
    cursor += glyph.end - glyph.start
  }

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const visibleGlyphs = glyphs.filter((glyph) => glyph.character !== ' ')
  const baseQuota = Math.floor(count / visibleGlyphs.length)
  const extra = count % visibleGlyphs.length
  const points = []

  visibleGlyphs.forEach((glyph, glyphIndex) => {
    const startX = Math.floor(left + glyph.start)
    const endX = Math.ceil(left + glyph.end - 13)
    const candidates = []
    for (let y = 24; y < 258; y += 5) {
      for (let x = startX; x < endX; x += 5) {
        const alphaIndex = (y * canvas.width + x) * 4 + 3
        if (pixels[alphaIndex] > 64) candidates.push({ x, y })
      }
    }

    const quota = baseQuota + (glyphIndex < extra ? 1 : 0)
    const chosen = []
    const nearest = new Float32Array(candidates.length)
    nearest.fill(Number.POSITIVE_INFINITY)
    let selectedIndex = candidates.findIndex((point) => point.y < baseline - FORMATION_FONT_SIZE * 0.4)
    if (selectedIndex < 0) selectedIndex = Math.floor(candidates.length / 2)

    for (let selection = 0; selection < quota && candidates.length > 0; selection += 1) {
      const selected = candidates[selectedIndex]
      if (!selected) break
      chosen.push(selected)
      let nextIndex = 0
      let farthestDistance = -1
      for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
        const candidate = candidates[candidateIndex]
        if (!candidate) continue
        const dx = candidate.x - selected.x
        const dy = candidate.y - selected.y
        const distance = dx * dx + dy * dy
        if (distance < nearest[candidateIndex]) nearest[candidateIndex] = distance
        if (nearest[candidateIndex] > farthestDistance) {
          farthestDistance = nearest[candidateIndex]
          nextIndex = candidateIndex
        }
      }
      selectedIndex = nextIndex
    }

    for (const point of chosen) {
      points.push({
        x: (point.x - canvas.width / 2) / totalWidth,
        y: (baseline - point.y - FORMATION_FONT_SIZE * 0.48) / FORMATION_FONT_SIZE,
        glyphIndex,
      })
    }
  })

  return points.slice(0, count)
}

const clamp01 = (value) => Math.max(0, Math.min(1, value))
const smoothStep = (value) => value * value * (3 - 2 * value)

function createFormationStates(count, points) {
  return Array.from({ length: count }, (_, index) => {
    const random = rng(991 + index * 73)
    const point = points[index] || { x: 0, y: 0, glyphIndex: 0 }
    return {
      random,
      pattern: [1, 2, 4, 5, 1, 2, 4, 5][index % 8] ?? 0,
      phase: random() * Math.PI * 2,
      frequency: 7.8 + random() * 4.7,
      size: 0.19 + random() * 0.055,
      normalizedX: point.x,
      normalizedY: point.y,
      glyphIndex: point.glyphIndex,
      start: new THREE.Vector3(),
      staging: new THREE.Vector3(),
      target: new THREE.Vector3(),
      position: new THREE.Vector3(),
      previous: new THREE.Vector3(),
    }
  })
}

function composeWingMatrix(root, wing, left, angle) {
  wing.position.set(0, 0, 0)
  wing.rotation.set(0, 0, left ? angle : -angle)
  wing.scale.set(left ? 0.5 : -0.5, 1, 0.5)
  wing.updateMatrix()
  return wing.matrix
}

export function StoryButterflyFormation({ count = 400 }) {
  const { camera, size } = useThree()
  const rootRef = useRef()
  const bodyRef = useRef()
  const antennaRef = useRef()
  const leftWingRefs = useRef([])
  const rightWingRefs = useRef([])
  const wingObject = useMemo(() => new THREE.Object3D(), [])
  const rootObject = useMemo(() => new THREE.Object3D(), [])
  const wingRootObject = useMemo(() => new THREE.Object3D(), [])
  const antennaObject = useMemo(() => new THREE.Object3D(), [])
  const leftAntennaMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rightAntennaMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rootMatrix = useMemo(() => new THREE.Matrix4(), [])
  const wingRootMatrix = useMemo(() => new THREE.Matrix4(), [])
  const leftMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rightMatrix = useMemo(() => new THREE.Matrix4(), [])
  const pointMask = useMemo(() => samplePhrasePoints(count), [count])
  const butterflies = useMemo(() => createFormationStates(count, pointMask), [count, pointMask])
  const groups = useMemo(() => {
    const result = Array.from({ length: PATTERNS.length }, () => [])
    butterflies.forEach((butterfly, index) => result[butterfly.pattern]?.push(index))
    return result
  }, [butterflies])
  const wingGeo = useMemo(() => wingGeometry(), [])
  const textures = useMemo(() => PATTERNS.map((pattern) => wingTexture(pattern)), [])
  const materials = useMemo(() => textures.map((texture) => wingMaterial(texture)), [textures])
  const bodyGeo = useMemo(() => new THREE.CapsuleGeometry(0.035, 0.32, 4, 8), [])
  const antennaGeo = useMemo(() => new THREE.CylinderGeometry(0.004, 0.004, 0.22, 3), [])
  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.8 }), [])
  const antennaMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1410' }), [])
  const anchor = useMemo(() => ({
    initialized: false,
    center: new THREE.Vector3(),
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    up: new THREE.Vector3(),
    viewWidth: 0,
    viewHeight: 0,
    depth: 22,
    messengerStart: new THREE.Vector3(),
    messengerEnd: new THREE.Vector3(),
    messengerControlOne: new THREE.Vector3(),
    messengerControlTwo: new THREE.Vector3(),
    messengerA: new THREE.Vector3(),
    messengerB: new THREE.Vector3(),
  }), [])
  const messengerIndex = Math.floor(count * 0.82)

  useEffect(() => () => {
    wingGeo.dispose()
    bodyGeo.dispose()
    antennaGeo.dispose()
    bodyMaterial.dispose()
    antennaMaterial.dispose()
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
  }, [antennaGeo, antennaMaterial, bodyGeo, bodyMaterial, materials, textures, wingGeo])

  useFrame(() => {
    const sequence = live.rabbitCinematic
    const stage = sequence.stage
    const isActive = sequence.started && stage !== 'locating' && stage !== 'rabbit-notices' && stage !== 'rabbit-approaches' && stage !== 'rabbit-settles'
    const group = rootRef.current
    if (group) group.visible = isActive
    if (!isActive) return

    if (!anchor.initialized && stage === 'butterflies-emerge') {
      camera.updateMatrixWorld(true)
      camera.getWorldDirection(anchor.forward).normalize()
      anchor.right.crossVectors(anchor.forward, camera.up).normalize()
      anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
      anchor.depth = 22
      const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 55
      anchor.viewWidth = 2 * Math.tan((fov * Math.PI) / 360) * anchor.depth * (size.width / Math.max(size.height, 1)) * 0.82
      anchor.viewHeight = anchor.viewWidth * 0.3
      anchor.center.copy(camera.position).addScaledVector(anchor.forward, anchor.depth).addScaledVector(anchor.up, 4.1)
      anchor.initialized = true
      for (const [index, butterfly] of butterflies.entries()) {
        const originKind = index % 3
        let startX
        let startZ
        let startHeight
        if (originKind === 0) {
          const angle = butterfly.random() * Math.PI * 2
          const radius = 4 + butterfly.random() * 8
          startX = camera.position.x + Math.cos(angle) * radius
          startZ = camera.position.z + Math.sin(angle) * radius
          startHeight = heightAt(startX, startZ) + 0.55 + butterfly.random() * 1.2
        } else if (originKind === 1) {
          const side = index % 2 === 0 ? -1 : 1
          const depth = 11 + butterfly.random() * 3
          const offset = side * anchor.viewWidth * (0.62 + butterfly.random() * 0.16)
          startX = camera.position.x + anchor.forward.x * depth + anchor.right.x * offset
          startZ = camera.position.z + anchor.forward.z * depth + anchor.right.z * offset
          startHeight = heightAt(startX, startZ) + 1.7 + butterfly.random() * 1.4
        } else {
          const depth = anchor.depth + 5 + butterfly.random() * 4
          const offset = (butterfly.random() - 0.5) * anchor.viewWidth * 0.72
          startX = camera.position.x + anchor.forward.x * depth + anchor.right.x * offset
          startZ = camera.position.z + anchor.forward.z * depth + anchor.right.z * offset
          startHeight = heightAt(startX, startZ) + 0.8 + butterfly.random() * 1.5
        }
        butterfly.start.set(startX, startHeight, startZ)
        butterfly.position.copy(butterfly.start)
        butterfly.previous.copy(butterfly.start)
        butterfly.target.copy(anchor.center)
          .addScaledVector(anchor.right, butterfly.normalizedX * anchor.viewWidth)
          .addScaledVector(anchor.up, butterfly.normalizedY * anchor.viewHeight)
        butterfly.staging.copy(butterfly.start).lerp(butterfly.target, 0.58)
          .addScaledVector(anchor.up, 1.2 + butterfly.random() * 0.8)
          .addScaledVector(anchor.right, (butterfly.random() - 0.5) * 1.1)
        if (index === messengerIndex) anchor.messengerStart.copy(butterfly.target)
      }
      const wrapper = document.querySelector('[data-scene-wrapper]')
      wrapper?.setAttribute('data-butterfly-formation', FORMATION_PHRASE)
      wrapper?.setAttribute('data-butterfly-count', String(count))
    }

    if (!anchor.initialized) return
    const progress = sequence.stageProgress
    const activeAntenna = antennaRef.current
    const activeBody = bodyRef.current
    if (!activeAntenna || !activeBody) return

    for (const butterfly of butterflies) butterfly.previous.copy(butterfly.position)

    const messengerInFlight = stage === 'messenger-butterfly-approaches'
    if (messengerInFlight) {
      const messenger = butterflies[messengerIndex]
      if (messenger) {
        camera.getWorldDirection(anchor.forward).normalize()
        anchor.right.crossVectors(anchor.forward, camera.up).normalize()
        anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
        const rabbit = live.rabbitWorldPosition
        anchor.messengerEnd.set(rabbit.x, rabbit.y + 0.42, rabbit.z)
          .addScaledVector(anchor.right, 0.32)
        anchor.messengerControlOne.copy(anchor.messengerStart).lerp(anchor.messengerEnd, 0.28)
          .addScaledVector(anchor.up, 3.8)
          .addScaledVector(anchor.right, -0.8)
        anchor.messengerControlTwo.copy(anchor.messengerStart).lerp(anchor.messengerEnd, 0.78)
          .addScaledVector(anchor.up, 1.8)
          .addScaledVector(anchor.right, 0.45)
        const flight = smoothStep(clamp01(progress / 0.78))
        const inverse = 1 - flight
        anchor.messengerA.copy(anchor.messengerStart).multiplyScalar(inverse ** 3)
          .addScaledVector(anchor.messengerControlOne, 3 * inverse ** 2 * flight)
          .addScaledVector(anchor.messengerControlTwo, 3 * inverse * flight ** 2)
          .addScaledVector(anchor.messengerEnd, flight ** 3)
        messenger.position.copy(anchor.messengerA)
      }
    } else if (stage === 'rabbit-final-approaches' || stage === 'rabbit-presents-letter' || stage === 'letter-prompt') {
      const messenger = butterflies[messengerIndex]
      if (messenger) {
        camera.getWorldDirection(anchor.forward).normalize()
        anchor.right.crossVectors(anchor.forward, camera.up).normalize()
        anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
        const rabbit = live.rabbitWorldPosition
        anchor.messengerEnd.set(rabbit.x, rabbit.y + 0.42, rabbit.z)
          .addScaledVector(anchor.right, 0.32)
        messenger.position.copy(anchor.messengerEnd)
          .addScaledVector(anchor.up, Math.sin(live.time * 2.1 + messenger.phase) * 0.035)
      }
    }

    for (const [index, butterfly] of butterflies.entries()) {
      if (stage === 'butterflies-emerge') {
        const delay = (index % 9) * 0.045
        const local = smoothStep(clamp01((progress - delay) / (1 - delay)))
        butterfly.position.copy(butterfly.start).lerp(butterfly.staging, local)
        butterfly.position.addScaledVector(anchor.up, Math.sin(local * Math.PI) * (0.25 + (index % 4) * 0.09))
      } else if (stage === 'butterflies-form-text') {
        const characterDelay = (butterfly.glyphIndex / Math.max(FORMATION_GLYPH_COUNT - 1, 1)) * 0.7
        const butterflyDelay = (index % 7) * 0.012
        const delay = Math.min(0.82, characterDelay + butterflyDelay)
        const local = smoothStep(clamp01((progress - delay) / (1 - delay)))
        butterfly.position.copy(butterfly.staging).lerp(butterfly.target, local)
        butterfly.position.addScaledVector(anchor.up, Math.sin(live.time * 2.2 + butterfly.phase) * 0.035)
      } else if (stage !== 'messenger-butterfly-approaches' && stage !== 'rabbit-final-approaches' && stage !== 'rabbit-presents-letter' && stage !== 'letter-prompt') {
        butterfly.position.copy(butterfly.target)
          .addScaledVector(anchor.up, Math.sin(live.time * 2.1 + butterfly.phase) * 0.035)
          .addScaledVector(anchor.right, Math.sin(live.time * 1.5 + butterfly.phase * 0.7) * 0.018)
      }

      const dx = butterfly.position.x - butterfly.previous.x
      const dy = butterfly.position.y - butterfly.previous.y
      const dz = butterfly.position.z - butterfly.previous.z
      const speed = Math.hypot(dx, dy, dz)
      const yaw = speed > 0.001 ? Math.atan2(dx, dz) : Math.sin(live.time * 0.2 + butterfly.phase) * 0.08
      const flap = 0.25 + 1.05 * (0.5 + 0.5 * Math.sin(live.time * butterfly.frequency + butterfly.phase))
      const waveRoll = Math.sin(live.time * 0.65 + butterfly.phase) * 0.08
      let scale = butterfly.size

      if (index === messengerIndex && !messengerInFlight && (stage === 'rabbit-final-approaches' || stage === 'rabbit-presents-letter' || stage === 'letter-prompt')) {
        scale = butterfly.size * 0.82
      }
      rootObject.position.copy(butterfly.position)
      rootObject.rotation.set(-dy * 0.22, yaw, waveRoll, 'YXZ')
      rootObject.scale.setScalar(scale)
      rootObject.updateMatrix()
      rootMatrix.copy(rootObject.matrix)
      activeBody.setMatrixAt(index, rootMatrix)

      wingRootObject.position.copy(butterfly.position)
      wingRootObject.rotation.set(
        -Math.PI / 2,
        Math.atan2(camera.position.x - butterfly.position.x, camera.position.z - butterfly.position.z),
        waveRoll,
      )
      wingRootObject.scale.setScalar(scale)
      wingRootObject.updateMatrix()
      wingRootMatrix.copy(wingRootObject.matrix)

      const leftLocal = composeWingMatrix(wingRootObject, wingObject, true, flap)
      leftMatrix.multiplyMatrices(wingRootMatrix, leftLocal)
      const rightLocal = composeWingMatrix(wingRootObject, wingObject, false, flap)
      rightMatrix.multiplyMatrices(wingRootMatrix, rightLocal)

      for (let patternIndex = 0; patternIndex < groups.length; patternIndex += 1) {
        const indices = groups[patternIndex]
        const localIndex = indices?.indexOf(index) ?? -1
        if (localIndex < 0) continue
        leftWingRefs.current[patternIndex]?.setMatrixAt(localIndex, leftMatrix)
        rightWingRefs.current[patternIndex]?.setMatrixAt(localIndex, rightMatrix)
        break
      }

      for (const side of [-1, 1]) {
        antennaObject.position.set(side * 0.03, 0.05, 0.2)
        antennaObject.rotation.set(-0.9, 0, side * 0.35)
        antennaObject.scale.setScalar(1)
        antennaObject.updateMatrix()
        const destination = side === -1 ? leftAntennaMatrix : rightAntennaMatrix
        destination.multiplyMatrices(rootMatrix, antennaObject.matrix)
        activeAntenna.setMatrixAt(index * 2 + (side === 1 ? 1 : 0), destination)
      }
    }

    for (let patternIndex = 0; patternIndex < groups.length; patternIndex += 1) {
      if (leftWingRefs.current[patternIndex]) leftWingRefs.current[patternIndex].instanceMatrix.needsUpdate = true
      if (rightWingRefs.current[patternIndex]) rightWingRefs.current[patternIndex].instanceMatrix.needsUpdate = true
    }
    activeBody.instanceMatrix.needsUpdate = true
    activeAntenna.instanceMatrix.needsUpdate = true

    if ((stage === 'butterflies-form-text' && progress >= 0.98) || stage === 'formation-hold') {
      document.querySelector('[data-scene-wrapper]')?.setAttribute('data-formation-readable', 'true')
    }
  })

  return (
    <group ref={rootRef} visible={false}>
      {groups.map((indices, patternIndex) => indices.length > 0 && (
        <Fragment key={`formation-pattern-${patternIndex}`}>
          <instancedMesh
            ref={(mesh) => { leftWingRefs.current[patternIndex] = mesh }}
            args={[wingGeo, materials[patternIndex], indices.length]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={(mesh) => { rightWingRefs.current[patternIndex] = mesh }}
            args={[wingGeo, materials[patternIndex], indices.length]}
            frustumCulled={false}
          />
        </Fragment>
      ))}
      <instancedMesh ref={bodyRef} args={[bodyGeo, bodyMaterial, count]} frustumCulled={false} />
      <instancedMesh ref={antennaRef} args={[antennaGeo, antennaMaterial, count * 2]} frustumCulled={false} />
    </group>
  )
}

function Butterfly({ seed, home }) {
  const root = useRef(), lw = useRef(), rw = useRef(), body = useRef()
  const p = PATTERNS[seed % PATTERNS.length]
  const tex = useMemo(() => wingTexture(p), [p])
  const wingGeo = useMemo(() => wingGeometry(), [])
  const st = useMemo(() => {
    const R = rng(seed * 13 + 1)
    const start = PATH.getPointAt(home)
    return {
      R, state: 'fly', timer: 4 + R() * 8, pos: new THREE.Vector3(start.x + (R() - 0.5) * 10, heightAt(start.x, start.z) + 1.5, start.z + (R() - 0.5) * 10),
      vel: new THREE.Vector3(R() - 0.5, 0, R() - 0.5), target: new THREE.Vector3(), flower: null, phase: R() * 10,
      speed: 0.7 + R() * 0.6, freq: 8 + R() * 5, size: 0.11 + R() * 0.06, home,
    }
  }, [seed, home])
  const { camera } = useThree()
  const tmp = useMemo(() => new THREE.Vector3(), [])

  const newWander = () => {
    // wander near the viewer's stretch of the valley so they're seen
    const c = camera.position
    if (!STORY_MODE && st.R() < 0.18) {
      // Preserve the original close pass outside the guided love-story mode.
      const fwd = tmp.set(0, 0, -1).applyQuaternion(camera.quaternion)
      st.target.set(c.x + fwd.x * 1.4 + (st.R() - 0.5) * 0.8, c.y + (st.R() - 0.5) * 0.3, c.z + fwd.z * 1.4 + (st.R() - 0.5) * 0.8)
      return
    }
    const a = st.R() * Math.PI * 2, d = STORY_MODE ? 3.8 + st.R() * 8 : 2 + st.R() * 10
    const x = c.x + Math.cos(a) * d, z = c.z - 3 + Math.sin(a) * d
    st.target.set(x, heightAt(x, z) + 0.7 + st.R() * 1.1, z)
  }

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = live.time
    st.timer -= dt
    if (st.state === 'fly' || st.state === 'approach') {
      // butterflies left far behind re-enter from just ahead of the viewer, out of sight
      if (Math.hypot(st.pos.x - camera.position.x, st.pos.z - camera.position.z) > 22) {
        const fwd = tmp.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize()
        const a = (st.R() - 0.5) * 1.6, d = 8 + st.R() * 10
        const x = camera.position.x + (fwd.x * Math.cos(a) - fwd.z * Math.sin(a)) * d
        const z = camera.position.z + (fwd.z * Math.cos(a) + fwd.x * Math.sin(a)) * d
        st.pos.set(x, heightAt(x, z) + 0.8 + st.R() * 0.9, z)
        st.state = 'fly'
        newWander()
      }
      if (st.state === 'fly' && (st.target.lengthSq() === 0 || st.pos.distanceTo(st.target) < 0.6)) newWander()
      if (st.state === 'fly' && st.timer < 0) {
        // look for a flower to land on
        const heads = live.flowerHeads
        let best = null, bd = 9
        for (let i = 0; i < 160 && heads.length; i++) {
          const h = heads[Math.floor(st.R() * heads.length)]
          const d = Math.hypot(h.x - st.pos.x, h.z - st.pos.z)
          if (d < bd && h.type !== 'lavender') { bd = d; best = h }
        }
        if (best) { st.flower = best; st.state = 'approach' } else st.timer = 3
      }
      if (st.state === 'approach') {
        const [ox, oz] = windJS(st.flower.x, st.flower.z, 1, 0.16 * st.flower.s, t)
        st.target.set(st.flower.x + ox, st.flower.y + 0.03, st.flower.z + oz)
        if (st.pos.distanceTo(st.target) < 0.06) { st.state = 'land'; st.timer = 3 + st.R() * 5 }
      }
      // steer smoothly toward the target, with a fluttery wobble
      tmp.copy(st.target).sub(st.pos)
      const dist = tmp.length()
      const want = st.state === 'approach' ? Math.min(st.speed, dist * 1.6 + 0.15) : st.speed
      tmp.normalize().multiplyScalar(want)
      tmp.x += Math.sin(t * 2.3 + st.phase) * 0.35
      tmp.y += Math.sin(t * 3.1 + st.phase * 2) * 0.3
      tmp.z += Math.cos(t * 1.9 + st.phase) * 0.35
      st.vel.lerp(tmp, 1 - Math.exp(-dt * 2.5))
      st.pos.addScaledVector(st.vel, dt)
      const g = heightAt(st.pos.x, st.pos.z) + 0.45
      if (st.pos.y < g && st.state !== 'approach') st.pos.y += (g - st.pos.y) * 0.2
      st.phase += dt * st.freq
      root.current.position.copy(st.pos)
      root.current.position.y += Math.sin(st.phase) * 0.03 // body bobs with each wingbeat
      const yaw = Math.atan2(st.vel.x, st.vel.z)
      root.current.rotation.set(-st.vel.y * 0.25, yaw, 0, 'YXZ')
      lw.current.rotation.z = 0.25 + 1.05 * (0.5 + 0.5 * Math.sin(st.phase))
    } else {
      // resting on a petal: wings open and close slowly; rides the flower in the breeze
      const [ox, oz] = windJS(st.flower.x, st.flower.z, 1, 0.16 * st.flower.s, t)
      root.current.position.set(st.flower.x + ox, st.flower.y + 0.03, st.flower.z + oz)
      root.current.rotation.x = 0
      root.current.rotation.y += dt * 0.05
      const slow = 0.5 + 0.5 * Math.sin(t * 1.6 + st.phase)
      lw.current.rotation.z = 0.2 + 1.2 * slow
      if (st.timer < 0) {
        st.state = 'fly'
        st.timer = 6 + st.R() * 10
        st.pos.copy(root.current.position)
        st.vel.set(st.R() - 0.5, 1.2, st.R() - 0.5)
        newWander()
      }
    }
    rw.current.rotation.z = -lw.current.rotation.z
  })

  const mat = useMemo(() => wingMaterial(tex), [tex])
  return (
    <group ref={root} scale={st.size * 1.15}>
      <group ref={lw}><mesh geometry={wingGeo} material={mat} scale={[0.5, 1, 0.5]} castShadow /></group>
      <group ref={rw}><mesh geometry={wingGeo} material={mat} scale={[-0.5, 1, 0.5]} castShadow /></group>
      <mesh ref={body} rotation-x={Math.PI / 2}>
        <capsuleGeometry args={[0.035, 0.32, 4, 8]} />
        <meshStandardMaterial color="#2a2018" roughness={0.8} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.03, 0.05, 0.2]} rotation={[-0.9, 0, s * 0.35]}>
          <cylinderGeometry args={[0.004, 0.004, 0.22, 3]} />
          <meshBasicMaterial color="#1a1410" />
        </mesh>
      ))}
    </group>
  )
}

export default function Butterflies({ count = 22 }) {
  return Array.from({ length: count }, (_, i) => <Butterfly key={i} seed={i + 1} home={(i + 0.5) / count} />)
}
