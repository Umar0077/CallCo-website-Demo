import * as T from 'three'

// A studio light rig evaluated in view space. The strip reflections follow the
// headset when it turns, with a fine matte grain on the padded surfaces.
const vertexShader = `
 varying vec3 n,p,local;
 void main(){
   local=position;
   n=normalMatrix*normal;
   vec4 eye=modelViewMatrix*vec4(position,1.);
   p=eye.xyz;
   gl_Position=projectionMatrix*eye;
 }`
const fragmentShader = `
 varying vec3 n,p,local;
 uniform vec3 tint;
 uniform float polish, grain, ripple;
 float band(float x,float size,float softness) {
   return 1.-smoothstep(size,size+softness,abs(x));
 }
 void main(){
   vec3 N=normalize(n), V=normalize(-p), R=reflect(-V,N);
   R.x+=ripple*polish*sin(p.y*9.+p.x*3.);
   float edge=pow(1.-max(0.,dot(N,V)),2.6);
   float sky=dot(R,vec3(-.48,.8,.3));
   float silver=band(sky-.68,.048,.13) + .62*band(sky-.49,.015,.037);
   float soft=pow(max(.0,dot(N,normalize(vec3(-.38,.85,.65)))),4.);
   float amber=pow(max(.0,dot(N,normalize(vec3(.65,.37,.15)))),4.);
   float key=band(R.x+.23*R.y-.66,.11,.18);
   float bounce=pow(max(0.,dot(N,normalize(vec3(-.87,-.52,-.26)))),2.);
   float fill=band(R.y+.4*R.x+.85,.036,.09);
   // White studio strips define the graphite surfaces. An amber light grazes
   // the polished edges more strongly than the leather.
   vec3 c=tint*(.43+.51*soft+.6*amber+.42*sky+.27*R.z);
   c+=vec3(.83,.83,.87)*soft*(.22+.35*polish);
   c+=vec3(1.,.39,.055)*amber*(.18+.94*polish);
   c+=vec3(1.,.56,.22)*bounce*(.38+.66*polish);
   c+=polish*(vec3(1.,.98,.95)*silver*(.32+.58*soft+.23*R.z)
        +vec3(.94,.94,.97)*key*(.62+.3*R.y)+vec3(.96,.41,.06)*fill);
   c+=edge*mix(vec3(.94,.39,.065),vec3(1.,.93,.8),smoothstep(-.8,.8,N.y-N.x))*(.51+polish*.48);
   float noise=fract(sin(dot(floor(local*480.),vec3(17.423,42.84,71.19)))*42318.);
   c+= (noise-.5)*grain*(.42+c);
   gl_FragColor=vec4(c,1.);
 }`
function finish(rgb: number[], polish: number, grain = 0.012) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      tint: { value: new T.Vector3(...rgb) },
      polish: { value: polish },
      grain: { value: grain },
      ripple: { value: 0 },
    },
  })
}
const pi = Math.PI
export function buildHeadset() {
  const model = new T.Group()
  const shell = finish([0.096, 0.101, 0.12], 0.42),
    black = finish([0.032, 0.034, 0.04], 0.1, 0.032)
  const leather = finish([0.054, 0.053, 0.061], 0.025, 0.145),
    chrome = finish([0.56, 0.57, 0.59], 1)
  const rim = finish([0.76, 0.28, 0.024], 0.86),
    steel = finish([0.20, 0.21, 0.23], 0.72),
    cover = finish([0.079, 0.079, 0.09], 0.24, 0.05)
  const ivory = new T.MeshBasicMaterial({ color: 0xfff3d9 }),
    lit = new T.MeshBasicMaterial({ color: 0xff8600 })
  const copper = new T.MeshBasicMaterial({ color: 0xe36809 })
  function mesh(parent: T.Object3D, g: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(g, mat)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  // The headband has a rounded rectangular cross-section extruded along an ellipse.
  function strap(
    r: number,
    thick: number,
    width: number,
    z: number,
    a: number,
    b: number,
    mat: T.Material,
  ) {
    const pos: number[] = [],
      idx: number[] = [],
      steps = 112,
      // Fine edge strips need the same silhouette but very few depth segments.
      section = thick <= 0.018 ? 10 : 32
    const pow = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.52)
    for (let i = 0; i <= steps; i++) {
      const theta = a + ((b - a) * i) / steps
      for (let j = 0; j < section; j++) {
        const angle = (2 * pi * j) / section
        const size = r + thick * pow(Math.cos(angle))
        pos.push(
          Math.sin(theta) * size,
          0.02 + Math.cos(theta) * (size + 0.06),
          z + width * pow(Math.sin(angle)),
        )
        if (i < steps) {
          const k = i * section + j,
            h = i * section + ((j + 1) % section)
          idx.push(k, h, k + section, h, h + section, k + section)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    mesh(model, geo, mat)
  }
  strap(1.49, 0.084, 0.28, 0, -1.71, 1.71, shell)
  strap(1.434, 0.054, 0.263, 0, -1.48, 1.48, black)
  strap(1.329, 0.107, 0.25, 0, -1.23, 1.23, leather)
  strap(1.505, 0.04, 0.016, 0.277, -1.46, 1.46, steel)
  strap(1.534, 0.018, 0.008, 0.292, -1.46, 1.46, lit)
  strap(1.57, 0.009, 0.012, -0.22, -1.47, 1.47, rim)
  strap(1.42, 0.013, 0.014, 0.272, -1.35, 1.35, chrome)
  function wire(parent: T.Object3D, points: number[][], r: number, mat: T.Material) {
    const curve = new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q)))
    mesh(parent, new T.TubeGeometry(curve, 54, r, 16, false), mat)
    return curve
  }
  for (const side of [-1, 1]) {
    const ear = new T.Group()
    ear.position.set(1.39 * side, -0.65, 0)
    ear.rotation.z = 0.17 * side
    ear.rotation.y = side < 0 ? pi : 0
    model.add(ear)
    function disk(x: number, r: number, depth: number, mat: T.Material) {
      const m = mesh(ear, new T.CylinderGeometry(r, r, depth, 96), mat, x)
      m.rotation.z = -pi / 2
      return m
    }
    function torus(x: number, r: number, thick: number, mat: T.Material) {
      const segments = thick < 0.02 ? 8 : thick < 0.07 ? 14 : 24
      const m = mesh(ear, new T.TorusGeometry(r, thick, segments, 100), mat, x)
      m.rotation.y = pi / 2
      return m
    }
    disk(-0.12, 0.664, 0.19, black)
    disk(-0.238, 0.55, 0.055, leather)
    const cushion = torus(-0.26, 0.505, 0.205, leather)
    const coords = cushion.geometry.attributes.position
    for (let i = 0; i < coords.count; i++) {
      const x = coords.getX(i),
        y = coords.getY(i),
        phi = Math.atan2(y, x)
      const seam = 0.008 * Math.sin(phi * 63 + 1.4 * Math.cos(phi * 17)) + 0.003 * Math.cos(phi * 127)
      coords.setXYZ(i, x * (1 + seam), y * (1 + seam), coords.getZ(i) * 1.11)
    }
    cushion.geometry.computeVertexNormals()
    torus(-0.145, 0.664, 0.018, black)
    disk(-0.003, 0.682, 0.104, steel)
    torus(0.005, 0.663, 0.028, chrome)
    disk(0.085, 0.653, 0.09, black)
    torus(0.084, 0.652, 0.012, lit)
    disk(0.16, 0.619, 0.125, shell)
    torus(0.16, 0.59, 0.038, steel)
    torus(0.216, 0.535, 0.062, shell)
    disk(0.249, 0.532, 0.061, black)
    torus(0.28, 0.488, 0.037, rim)
    torus(0.303, 0.478, 0.023, lit)
    torus(0.316, 0.475, 0.011, ivory)
    disk(0.299, 0.45, 0.053, cover)
    torus(0.325, 0.438, 0.007, copper)
    torus(0.325, 0.39, 0.003, steel)
    // An audio signal is inset in the outer cup.
    ;[0.06, 0.15, 0.28, 0.175, 0.38, 0.238, 0.136, 0.06].forEach((height, i) => {
      mesh(ear, new T.CapsuleGeometry(0.014, height - 0.028, 4, 10), ivory, 0.332, 0, 0.19 - i * 0.054)
    })
    for (let i = 0; i < 64; i++) {
      const a = (i * pi) / 32
      mesh(ear, new T.SphereGeometry(0.0075, 6, 4), black, 0.28, 0.541 * Math.sin(a), 0.541 * Math.cos(a))
    }
    for (const s of [-1, 1]) {
      wire(
        ear,
        [
          [0.005, 0.83, 0],
          [0.005, 0.71, 0.36 * s],
          [0.005, 0.5, 0.604 * s],
          [0.005, 0.14, 0.697 * s],
          [0.005, 0.04, 0.697 * s],
        ],
        0.053,
        steel,
      )
      mesh(ear, new T.SphereGeometry(0.082, 24, 16), black, 0, 0.04, s * 0.69)
      mesh(ear, new T.SphereGeometry(0.05, 20, 12), chrome, 0, 0.04, s * 0.74)
    }
    const lock = mesh(ear, new T.BoxGeometry(0.174, 0.28, 0.55), shell, 0.0, 0.84, 0)
    lock.rotation.z = -0.09
    for (let j = 0; j < 3; j++)
      mesh(ear, new T.BoxGeometry(0.015, 0.014, 0.25), j === 0 ? lit : steel, 0.091, 0.79 + 0.05 * j, 0.03)
    if (side === 1) {
      const pivot = disk(0.113, 0.13, 0.126, black)
      pivot.position.set(0.124, -0.373, 0.486)
      const axle = disk(0.194, 0.079, 0.028, chrome)
      axle.position.set(0.194, -0.373, 0.486)
    }
  }
  const boom = wire(
    model,
    [
      [1.598, -0.995, 0.49],
      [1.56, -1.17, 0.88],
      [1.35, -1.418, 1.411],
      [0.94, -1.547, 1.822],
      [0.435, -1.554, 2.055],
    ],
    0.04,
    steel,
  )
  wire(
    model,
    [
      [1.598, -0.995, 0.49],
      [1.58, -1.112, 0.761],
      [1.495, -1.267, 1.12],
    ],
    0.055,
    black,
  )
  const tip = new T.Group()
  tip.position.copy(boom.getPoint(1))
  tip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), boom.getTangent(1))
  model.add(tip)
  mesh(tip, new T.CapsuleGeometry(0.102, 0.32, 12, 40), shell, 0, 0.13)
  mesh(tip, new T.CylinderGeometry(0.106, 0.106, 0.026, 42), lit, 0, -0.012)
  for (let i = 0; i < 5; i++)
    mesh(tip, new T.TorusGeometry(0.102, 0.005, 8, 28), black, 0, 0.16 + 0.026 * i).rotation.x = pi / 2
  return model
}
