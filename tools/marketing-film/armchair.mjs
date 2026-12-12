import * as T from './three.module.js';
const { sin, cos, sign, abs, pow, PI } = Math;
const v = (x, y, z) => new T.Vector3(x, y, z);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-2.04, 2.04, 2.04, -2.04, 0.1, 42);
const render = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
render.setSize(900, 900);
render.setClearColor(0x000000, 0);
render.shadowMap.enabled = true;
render.shadowMap.type = T.PCFShadowMap;
camera.position.set(0, 4.48, 10.7);
camera.lookAt(0, 1.57, 0);
const chair = new T.Group();
scene.add(chair);
const ambient = new T.HemisphereLight(0xfff8f4, 0x9c6d77, 1.41);
scene.add(ambient);
function light(x, y, z, color, strength, shadow) {
  const l = new T.DirectionalLight(color, strength);
  l.position.set(x, y, z);
  scene.add(l);
  if (shadow) {
    l.castShadow = true;
    Object.assign(l.shadow.camera, { left: -3, right: 3, bottom: -3, top: 3, near: 0.1, far: 28 });
    l.shadow.mapSize.set(1536, 1536);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.008;
    l.shadow.radius = 8;
  }
}
light(-4, 7, 5, 0xffefe0, 2.53, true);
light(2, 5, -3, 0xffcfb0, 1.9);
light(4, 1.5, 4, 0xe8ecff, 0.54);
let seed = 139;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grain = new Uint8Array(512 * 512 * 4);
for (let i = 0; i < grain.length; i += 4) {
  let xx = (i / 4) % 512,
    yy = Math.floor(i / 2048);
  const col = 167 + 66 * rand() + 10 * sin((xx * PI) / 2) + 8 * cos((yy * PI) / 2) + 8 * rand();
  grain.set([col, col, col, 255], i);
}
const textile = new T.DataTexture(grain, 512, 512, T.RGBAFormat);
textile.wrapS = textile.wrapT = T.RepeatWrapping;
textile.repeat.set(4, 2.7);
textile.magFilter = T.LinearFilter;
textile.minFilter = T.LinearFilter;
textile.needsUpdate = true;
function fabric(color) {
  return new T.MeshStandardMaterial({
    color,
    map: textile,
    roughness: 0.91,
    bumpMap: textile,
    bumpScale: 0.034,
    side: T.DoubleSide,
    vertexColors: true,
  });
}
const material = fabric(0xff741e),
  pad = fabric(0xff7922),
  pillow = fabric(0xffe0a8);
const piping = new T.MeshStandardMaterial({ color: 0xe6590b, roughness: 0.74 });
const wood = new T.MeshStandardMaterial({ color: 0x51291a, roughness: 0.58 });
const metal = new T.MeshStandardMaterial({ color: 0xffb15c, roughness: 0.36, metalness: 0.42 });
function mesh(shape, mat, parent = chair) {
  const m = new T.Mesh(shape, mat);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cylinder(a, b, r, R, mat) {
  const m = mesh(new T.CylinderGeometry(R, r, a.distanceTo(b), 32), mat);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), b.clone().sub(a).normalize());
  m.position.copy(a).lerp(b, 0.5);
}
for (let side of [-1, 1])
  for (let end of [-1, 1]) {
    const a = v(0.99 * side, 0.035, 0.92 * end),
      b = v(0.8 * side, 1.02, 0.7 * end);
    cylinder(a, b, 0.064, 0.115, wood);
    cylinder(a, a.clone().lerp(b, 0.085), 0.068, 0.071, metal);
  }
const sp = (n, p) => sign(n) * pow(abs(n), p);
// Параметрические подушки. Функция modify задаёт изгиб обивки и затенение швов.
function rounded(x, y, z, w, h, d, ex, ey, mat, modify, ring) {
  const group = new T.Group();
  group.position.set(x, y, z);
  chair.add(group);
  const point = (u, t) => {
    let a = cos(t),
      b = sin(t),
      k = sp(cos(u), ey);
    let X = w * sp(a, ex) * k,
      Y = h * sp(sin(u), ey),
      Z = d * sp(b, ex) * k;
    return modify(X, Y, Z);
  };
  const geo = new T.BufferGeometry(),
    pos = [],
    uv = [],
    col = [],
    idx = [];
  const N = 128,
    M = 54;
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const [x1, y1, z1, c] = point((j / M - 0.5) * PI, (i / N) * 2 * PI);
      pos.push(x1, y1, z1);
      col.push(c, c, c);
      uv.push(i / N, j / M);
      const k = j * (N + 1) + i;
      if (i < N && j < M) idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(geo, mat, group);
  if (ring !== undefined) {
    const line = new T.CatmullRomCurve3(
      Array.from({ length: 144 }, (_, n) => v(...point(ring, (n / 144) * 2 * PI))),
      true,
    );
    mesh(new T.TubeGeometry(line, 288, 0.011, 8, true), piping, group);
  }
  return group;
}
rounded(0, 0.917, 0, 1.41, 0.246, 1.222, 0.43, 0.57, material, (x, y, z) => [x, y, z, 0.72 - 0.2 * y], -0.62);
rounded(
  0,
  1.324,
  0.23,
  1.11,
  0.277,
  1.024,
  0.5,
  0.56,
  pad,
  (x, y, z) => [x, y - 0.046 * z, z, 0.68 + 0.34 * (y + 0.22) + 0.1 * z - 0.18 * pow(abs(x) / 1.11, 4)],
  0.15,
);
rounded(0, 2.04, -0.939, 1.32, 1.16, 0.351, 0.59, 0.49, material, (x, y, z) => {
  const curve = 0.32 * x * x;
  return [x * (1 - 0.045 * y * y), y - 0.18 * x * x, z + curve - 0.19 * y, 0.8 + 0.12 * y - 0.1 * abs(x)];
});
rounded(0, 2.36, -0.695, 1.13, 0.747, 0.28, 0.65, 0.52, pad, (x, y, z) => {
  const dent = 0.028 * pow(cos(6.2 * x), 16) * Math.max(0, 1 - pow(y / 0.75, 2));
  return [x, y - 0.18 * x * x, z + 0.28 * x * x - 0.2 * y - dent, 0.85 + 0.18 * y - 0.16 * abs(x) - 3 * dent];
});
for (let s of [-1, 1]) {
  rounded(
    1.206 * s,
    1.544,
    0.007,
    0.288,
    0.657,
    1.115,
    0.68,
    0.54,
    material,
    (x, y, z) => {
      let f = (1 - z / 1.115) / 2;
      return [
        x + s * (0.09 * y - 0.104 * f),
        y * (0.75 + 0.6 * f * f) + 0.33 * f * f - 0.14 * z,
        z,
        0.84 + 0.23 * y + 0.04 * z - 0.12 * (x * s < 0 ? 1 : 0),
      ];
    },
    0.69,
  );
}
const cushion = rounded(0.045, 1.88, -0.19, 0.72, 0.365, 0.196, 0.67, 0.72, pillow, (x, y, z) => {
  const squeeze = 0.028 * pow(abs(x) / 0.72, 2) * cos(y * 20);
  return [x, y + 0.12 * x * x, z - squeeze + 0.03 * sin(x * 3), 0.82 + 0.33 * y - 0.2 * abs(x)];
});
cushion.rotation.set(-0.23, -0.09, -0.093);
export function draw(angle, green = false) {
  chair.rotation.y = angle;
  material.color.setHex(green ? 0x6a8a79 : 0xff741e);
  pad.color.setHex(green ? 0x81a68d : 0xff7922);
  piping.color.setHex(green ? 0x627c68 : 0xe6590b);
  render.render(scene, camera);
  return render.domElement;
}
