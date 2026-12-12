import * as T from './three.module.js';

// Размеры в метрах. Ось X направлена по ходу катера, Y — вверх от ватерлинии.
function riverBoat() {
  const model = new T.Group();
  const paint = color => new T.MeshStandardMaterial({ color, roughness: .54, side: T.DoubleSide });
  const white = paint(0xfff4df), navy = paint(0x152038), orange = paint(0xff5b14);
  const steel = paint(0x9db3c2), rubber = paint(0x201f2a);
  const glass = paint(0x1a334c);
  const lamp = new T.MeshBasicMaterial({color:0xffc56c, side:T.DoubleSide});
  const bulb = new T.MeshBasicMaterial({color:0xfff5c1});
  function add(geometry, material, at) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...at);
    model.add(mesh);
    return mesh;
  }
  function box(at, size, mat) {
    return add(new T.BoxGeometry(...size), mat, at);
  }
  function rod(a, b, radius, mat = steel) {
    const line = new T.Vector3(...b).sub(new T.Vector3(...a));
    const mesh = add(new T.CylinderGeometry(radius, radius, line.length(), 7), mat,
      a.map((n,i) => (n + b[i]) * .5));
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), line.normalize());
  }
  // Шпангоуты задают сужение носа и подъём планширя к форштевню.
  const ribs = [[-5.3,1.24,0],[-4.9,1.48,0],[1.8,1.51,0],[3.5,1.26,.09],[4.6,.72,.19],[5.5,.03,.32]];
  const levels = [[0,.72],[.25,.84],[.33,.88],[.78,1],[.9,1],[1,1]];
  const bands = [navy, orange, white, rubber, white];
  function point(i,k,sign) {
    const [x,w,lift] = ribs[i], [y,taper] = levels[k];
    return [x - Math.max(0,x-3.7) * (1-y) * .45, y * (1+lift), w*taper*sign];
  }
  function quad(a,b,c,d,mat) {
    const geometry = new T.BufferGeometry().setFromPoints([a,b,c,d].map(p=>new T.Vector3(...p)));
    geometry.setIndex([0,1,2,0,2,3]);
    geometry.computeVertexNormals();
    add(geometry,mat,[0,0,0]);
  }
  for (let i=0; i<ribs.length-1; i++) {
    for (const side of [-1,1]) {
      bands.forEach((mat,k)=>quad(point(i,k,side),point(i+1,k,side),
        point(i+1,k+1,side),point(i,k+1,side),mat));
    }
    quad(point(i,5,1),point(i+1,5,1),point(i+1,5,-1),point(i,5,-1),white);
  }
  box([-5.24,.51,0],[.1,.95,2.43],white);
  box([-.22,1.15,0],[5.85,.55,2.63],white);
  box([-.42,1.83,0],[5.3,1.0,2.5],navy);
  box([-.57,2.38,0],[6.28,.15,2.94],white);
  box([-.57,2.28,0],[6.28,.07,2.94],orange);
  box([.28,2.53,0],[1.3,.22,1.4],steel);
  box([2.32,1.86,0],[.11,.97,2.5],glass).rotation.z=.34;
  for (const side of [-1,1]) {
    for (let i=0;i<6;i++) {
      const x=-2.59 + i*.87;
      box([x,1.86,1.26*side],[.75,.77,.04],i===2 || i===4 ? glass : lamp);
      box([x,1.67,1.29*side],[.75,.24,.03],glass);
    }
    rod([2.52,1.33,side*1.28],[2.15,2.34,side*1.25],.075,white);
    rod([-4.55,1,side*1.1],[-3.6,2.4,side*1.1],.045,white);
    for(const x of [-5,-4,-3,3,4]) {
      const z=side*(x===4?.92:1.28);
      rod([x,1,z],[x,1.53,z],.027);
    }
    rod([-5,1.53,side*1.28],[-3,1.53,side*1.28],.035);
    rod([3,1.53,side*1.28],[5.45,1.74,0],.035);
    for (const x of [-4.1,-3.6]) {
      add(new T.CylinderGeometry(.085,.085,.53,8),navy,[x,.74,side*1.47]);
    }
  }
  rod([0,2.62,0],[-.38,3.78,0],.055,white);
  rod([.74,2.64,0],[.74,3.42,0],.015);
  box([-.25,3.22,0],[.6,.18,.24],white);
  add(new T.SphereGeometry(.075,8,6),bulb,[-.38,3.79,0]);
  add(new T.SphereGeometry(.095,8,6),bulb,[5.43,1.39,0]);
  return model;
}

export async function makeScene({width,height,seconds}) {
  const canvas = document.querySelector('canvas');
  const renderer = new T.WebGLRenderer({canvas, powerPreference:'high-performance', preserveDrawingBuffer:true});
  renderer.setSize(width,height,false);
  const gl = renderer.getContext();
  const [picture,fragmentShader] = await Promise.all([
    new T.TextureLoader().loadAsync('/picture.webp'),
    fetch('/river.frag').then(r=>r.text()),
  ]);
  const camera = new T.PerspectiveCamera(45,1.5,.2,300);
  camera.setViewOffset(1536,1024,0,-100,1536,1024);
  camera.position.y=9;
  const port = new T.Scene();
  const boat = riverBoat();
  const mirror = boat.clone();
  mirror.scale.y=-1;
  const ambient = new T.HemisphereLight(0xffe9ec,0xadb9d6,1.4);
  const sun = new T.DirectionalLight(0xffae66,2);
  sun.position.set(2,4,-3);
  port.add(boat,mirror,ambient,sun);
  const vessels = new T.WebGLRenderTarget(width,height,{samples:4});
  const scene = new T.Scene();
  const ortho = new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms = {
    picture:{value:picture}, vessels:{value:vessels.texture}, phase:{value:0},
    launch:{value:new T.Vector2()}, night:{value:0},
  };
  const shader = new T.ShaderMaterial({uniforms, fragmentShader,
    vertexShader:'varying vec2 st; void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }',
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  const buffer = new Uint8Array(width*height*4);
  return async (time,sample=false) => {
    const phase = time / seconds * 2*Math.PI;
    const night = (.5-.5*Math.cos(phase))**1.4;
    const course = (time/seconds + .246) % 1;
    const x = -72+course*176, depth = 55+course*24;
    const h=.047*Math.sin(phase*12) + .017*Math.sin(phase*23);
    boat.position.set(x,h,-depth);
    boat.rotation.set(.017*Math.sin(phase*8),Math.atan2(24,176),.016+.013*Math.sin(phase*12));
    mirror.position.set(x,-h,-depth);
    mirror.rotation.set(-boat.rotation.x,boat.rotation.y,-boat.rotation.z);
    ambient.intensity=1.45-night*1.04;
    sun.intensity=2.2-night*1.78;
    uniforms.launch.value.set(x,depth);
    uniforms.phase.value=phase;
    uniforms.night.value=night;
    renderer.setClearColor(0x000000,0);
    renderer.setRenderTarget(vessels);
    renderer.render(port,camera);
    renderer.setRenderTarget(null);
    renderer.render(scene,ortho);
    if(sample) return canvas.toDataURL();
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,buffer);
    const response=await fetch('/frame',{ method:'POST', body:buffer });
    if(!response.ok) throw new Error('Ошибка записи кадра');
  };
}
