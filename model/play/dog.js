// The Maltese, built from soft shapes. Faces +z, feet at y=0. No model file to download.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const FUR = 0xfff8ef, SHADE = 0xfbeedf
const ball = (p, r, color, rot = [0, 0, 0], seg = 20) => {
  const g = new T.SphereGeometry(1, seg, Math.round(seg * .7))
  g.scale(...r)
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
  g.translate(...p)
  const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(a, i * 3)
  g.setAttribute('color', new T.BufferAttribute(a, 3))
  g.deleteAttribute('uv')
  return g
}

// Fur: the same shape drawn in thin layers, each a little further out and with more gaps
function furMaterial(shells, length) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoot; varying float vShell;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vRoot = position; vShell = float(gl_InstanceID) / ${(shells - 1).toFixed(1)};
        transformed += normal * vShell * ${length.toFixed(3)};
        transformed.y -= vShell * vShell * ${(length * .7).toFixed(3)};`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRoot; varying float vShell;
        float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float strand = n3(vRoot * vec3(40., 12., 40.) + 40.) * .65 + n3(vRoot * vec3(78., 24., 78.) + 9.) * .35;
        if (strand < vShell * .82) discard;
        diffuseColor.rgb *= mix(vec3(.86, .79, .73), vec3(1.05), pow(vShell, .55));`)
  }
  return m
}

export function makeDog(shells) {
  const plain = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 })
  const glossy = new T.MeshStandardMaterial({ vertexColors: true, roughness: .12 })
  const lit = new T.MeshBasicMaterial({ color: 0xffffff })
  const long = furMaterial(shells, .125), short = furMaterial(Math.max(6, shells - 4), .06)
  const joint = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g }
  const add = (g, material, ...shapes) => {
    const geo = mergeGeometries(shapes), count = material === long ? shells : material === short ? Math.max(6, shells - 4) : 0
    let mesh
    if (count) {
      mesh = new T.InstancedMesh(geo, material, count)
      for (let i = 0; i < count; i++) mesh.setMatrixAt(i, new T.Matrix4())
    } else mesh = new T.Mesh(geo, material)
    mesh.frustumCulled = false
    g.add(mesh)
    return mesh
  }

  const root = new T.Group()
  const body = joint(root, 0, .62, -.42) // turns at the hips
  add(body, long, ball([0, .12, .02], [.5, .47, .5], FUR), ball([0, .17, .45], [.47, .47, .56], FUR), ball([0, .24, .85], [.44, .5, .4], 0xffffff))

  const legs = [[-.27, .8], [.27, .8], [-.28, 0], [.28, 0]].map(([x, z]) => {
    const leg = joint(body, x, -.02, z)
    add(leg, short, ball([0, -.2, 0], [.19, .32, .2], FUR), ball([0, -.47, .06], [.19, .14, .24], 0xffffff))
    return leg
  })

  const tail = joint(body, 0, .38, -.4)
  add(tail, long, ball([0, .14, -.1], [.16, .22, .16], FUR), ball([0, .38, -.12], [.2, .24, .19], FUR), ball([0, .56, .04], [.19, .18, .22], 0xffffff))

  const neck = joint(body, 0, .5, .95)
  const collar = new T.Mesh(new T.TorusGeometry(.5, .07, 10, 36), new T.MeshStandardMaterial({ color: 0xff751e, roughness: .5 }))
  collar.rotation.x = Math.PI / 2 - .25; collar.position.set(0, .07, .04); neck.add(collar)
  const tag = joint(neck, 0, -.12, .6)
  add(tag, plain, ball([0, 0, 0], [.115, .115, .035], 0xe9a93c), ball([0, 0, .02], [.088, .088, .03], 0x12635b), ball([0, -.022, .048], [.038, .03, .012], 0xffe7bd),
    ...[-.045, -.015, .015, .045].map(x => ball([x, .035 - Math.abs(x) * .35, .046], [.013, .016, .01], 0xffe7bd, [0, 0, 0], 8)))

  const head = joint(neck, 0, .27, .1)
  add(head, long, ball([0, .5, 0], [.63, .56, .56], FUR, [0, 0, 0], 28), ball([-.3, .28, .14], [.3, .3, .32], FUR), ball([.3, .28, .14], [.3, .3, .32], FUR),
    ball([-.2, .96, .1], [.27, .17, .28], 0xffffff, [0, 0, .4]), ball([.2, .96, .1], [.27, .17, .28], 0xffffff, [0, 0, -.4]))
  add(head, short, ball([-.14, .3, .5], [.2, .15, .2], 0xffffff), ball([.14, .3, .5], [.2, .15, .2], 0xffffff), ball([0, .42, .47], [.15, .13, .18], 0xffffff))
  add(head, plain, ball([0, .17, .5], [.15, .1, .12], 0x4a2320))
  const tongue = joint(head, 0, .16, .56)
  add(tongue, plain, ball([0, -.06, .05], [.092, .13, .045], 0xf37f88, [-.25, 0, 0]))
  add(head, glossy, ball([0, .44, .7], [.105, .078, .07], 0x1c1716))
  const eyes = [-1, 1].map(i => {
    const e = joint(head, i * .25, .58, .54)
    add(e, glossy, ball([0, 0, 0], [.118, .13, .085], 0x1b1210), ball([0, -.02, .035], [.086, .092, .062], 0x3a1d0e), ball([0, -.005, .06], [.056, .062, .045], 0x0d0908))
    const s1 = new T.Mesh(new T.SphereGeometry(.036, 10, 8), lit), s2 = new T.Mesh(new T.SphereGeometry(.013, 8, 6), lit)
    s1.position.set(-.032, .045, .098); s2.position.set(.035, -.035, .1); e.add(s1, s2)
    return e
  })
  // Petting face: closed smiling eyes and a big open smile
  const dark = new T.MeshBasicMaterial({ color: 0x2a1713 }), pink = new T.MeshBasicMaterial({ color: 0xf37f88 })
  const grin = joint(head, 0, .33, .8)
  const mouth = new T.Mesh(new T.CircleGeometry(.19, 24, Math.PI, Math.PI), dark), lick = new T.Mesh(new T.CircleGeometry(.105, 20), pink)
  lick.position.set(0, -.115, .012); lick.scale.y = .72; grin.add(mouth, lick)
  const arcs = [-1, 1].map(i => {
    const a = new T.Mesh(new T.TorusGeometry(.095, .024, 8, 18, Math.PI), dark)
    a.position.set(i * .25, .55, .66); a.rotation.y = i * .2; head.add(a)
    return a
  })
  const ears = [-1, 1].map(i => {
    const e = joint(head, i * .5, .8, -.02)
    add(e, long, ball([i * .1, -.2, .02], [.2, .32, .25], SHADE, [0, 0, i * .22]), ball([i * .16, -.48, .04], [.2, .3, .24], FUR, [0, 0, i * .1]))
    return e
  })
  return { root, body, legs, tail, neck, head, tongue, eyes, ears, grin, arcs }
}

// Pose from a few numbers: sit 0-1, run 0-1, stride phase, bow 0-1, time, look (left-right), happy 0-1
export function pose(d, { sit, run, phase, bow, t, look, tilt, happy, blink, lift, pet }) {
  const s = Math.sin, hop = Math.abs(s(phase)) * run
  d.body.position.y = .62 - .24 * sit + hop * .2 - bow * .04 + lift + pet * .035 * Math.abs(s(t * 11))
  d.body.rotation.z = pet * .06 * s(t * 11)
  d.body.rotation.x = -.5 * sit + .42 * bow + s(phase * 2 + .6) * .13 * run
  d.body.scale.setScalar(1 + .012 * s(t * 2.4))
  const reach = s(phase * 2) * .95 * run
  d.legs[0].rotation.x = -reach + .5 * sit - 1.15 * bow
  d.legs[1].rotation.x = -s(phase * 2 + .35) * .95 * run + .5 * sit - 1.15 * bow
  d.legs[0].scale.y = d.legs[1].scale.y = 1 + .27 * sit - .1 * bow
  d.legs[2].rotation.x = s(phase * 2 - .3) * .95 * run - .85 * sit - .42 * bow
  d.legs[3].rotation.x = s(phase * 2) * .95 * run - .85 * sit - .42 * bow
  d.legs[2].rotation.z = -.35 * sit; d.legs[3].rotation.z = .35 * sit
  const wag = pet > .3 ? 22 : happy > .3 ? 14 : 5
  d.tail.rotation.z = s(t * wag) * (.22 + .4 * Math.max(happy, bow) + .45 * pet) * (1 - run * .4)
  d.tail.rotation.x = .75 * sit - .35 * run
  d.neck.rotation.x = .5 * sit - .3 * bow - s(phase * 2 + .6) * .1 * run
  d.head.rotation.set(.03 * s(t * 1.7) - .1 * run - .12 * bow - .16 * pet, look, tilt + pet * .16 * s(t * 5))
  d.ears.forEach((e, i) => {
    const o = i ? 1 : -1
    e.rotation.z = o * (.06 * s(t * 1.9 + i) + .1 + run * (.5 + .4 * s(phase * 2 - .8)))
    e.rotation.x = run * .35
  })
  d.tongue.scale.y = 1 + .25 * run + .12 * s(t * 9) * Math.max(run, happy)
  const smiling = pet > .4
  d.eyes.forEach(e => { e.scale.y = blink; e.visible = !smiling })
  d.arcs.forEach(a => { a.visible = smiling })
  d.grin.visible = pet > .08; d.grin.scale.setScalar(Math.max(.01, pet)); d.tongue.visible = !smiling
  return hop
}
