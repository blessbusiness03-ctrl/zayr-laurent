import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function mountBracelet(canvas, settings) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 40);
  camera.position.z = 10;
  const generator = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = generator.fromScene(room, 0.025);
  scene.environment = env.texture;
  room.dispose();
  generator.dispose();

  const piece = new T.Group();
  scene.add(piece);
  const metal = new T.MeshStandardMaterial({ metalness: 1, roughness: .16 });
  const crystal = new T.MeshPhysicalMaterial({ flatShading:true, metalness:.45, roughness:.09, clearcoat:1, envMapIntensity:1.65 });
  const pearl = new T.MeshPhysicalMaterial({ color:0xffefe6, roughness:.23, iridescence:.5, metalness:.18 });
  const diamond = new T.MeshStandardMaterial({ color:0xe0eaff, metalness:.8, roughness:.08, flatShading:true, envMapIntensity:1.65 });
  const gem = new T.IcosahedronGeometry(1, 1);
  const sphere = new T.SphereGeometry(1, 24, 16);
  const hoop = new T.TorusGeometry(1, .14, 10, 48);
  function add(geometry, material, x, y, z, size) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    piece.add(mesh);
    return mesh;
  }
  const radius = 2.05;
  add(new T.TorusGeometry(radius,.023,8,128),metal,0,0,0,1);
  for (let i=0; i<24; i++) {
    const a = i*Math.PI/12;
    const x = Math.sin(a)*radius, y = -Math.cos(a)*radius;
    const bead = add(i%3===0 ? sphere : gem, i%3===0 ? pearl : crystal,x,y,0,.232);
    bead.rotation.set(i*.67,i*.73,a);
    const b = a + Math.PI/24;
    const spacer = add(sphere,metal,Math.sin(b)*radius,-Math.cos(b)*radius,0,.168);
    spacer.scale.x = .064;
    spacer.rotation.z = b;
    for (let j=0; j<8; j++) {
      const c = j*Math.PI/4;
      const r = radius + .155*Math.cos(c);
      add(gem,diamond,Math.sin(b)*r,-Math.cos(b)*r,.155*Math.sin(c),.043);
    }
  }
  // The pendant hangs from a gold jump ring on the front bead.
  const link = add(hoop,metal,0,-2.32,-.06,.17);
  link.rotation.x = .55;
  const pendant = new T.Group();
  piece.add(pendant);
  pendant.position.set(0,-2.74,-.4);
  pendant.rotation.x = .83;
  function inset(g,m,x,y,z,s) {
    const part = add(g,m,x,y,z,s);
    pendant.add(part);
    return part;
  }
  inset(hoop,metal,0,0,0,.38).scale.y = .45;
  inset(gem,crystal,0,0,.02,.307).scale.y = .38;
  for(let i=0;i<18;i++) {
    const a=i*Math.PI/9;
    inset(gem,diamond,.378*Math.cos(a),.45*Math.sin(a),.05,.057);
  }
  // Batch the spacer stones into a single draw call.
  const stones = piece.children.filter(o => o.material === diamond);
  const batch = new T.InstancedMesh(gem, diamond, stones.length);
  stones.forEach((stone,i) => {
    stone.updateMatrix();
    batch.setMatrixAt(i, stone.matrix);
    piece.remove(stone);
  });
  piece.add(batch);
  const center = new T.Vector3();
  const light = new T.DirectionalLight(0xffe9d1,2.7);
  light.position.set(3,5,4);
  scene.add(light);
  let frame, visible=false;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = time => {
    if (!visible) return;
    const s = settings.current;
    metal.color.set(s.metal);
    crystal.color.set(s.gem);
    piece.rotation.set(-.91+s.tilt,0,s.angle);
    piece.position.y=0;
    piece.scale.setScalar(s.zoom);
    const t = motion.matches || s.paused ? 0 : time*.00065;
    scene.rotation.z = -.21 + Math.sin(t)*.09;
    scene.rotation.y = Math.sin(t*.8)*.22;
    light.position.x = 3+Math.sin(t)*4;
    // Centre the projected silhouette including the hanging charm.
    pendant.getWorldPosition(center);
    const shift = v => Math.sign(v)*Math.max(0,Math.abs(v)-1.72)*.5;
    camera.position.x = shift(center.x);
    camera.position.y = shift(center.y);
    const extent = Math.max(2.4,Math.abs(center.y)+.54-Math.abs(camera.position.y));
    const width = Math.max(2.4,Math.abs(center.x)+.54-Math.abs(camera.position.x));
    camera.zoom = Math.min(1, camera.top/extent, camera.right/width);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    if (!motion.matches && !s.paused) frame=requestAnimationFrame(draw);
  };
  function refresh() {
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(draw);
  }
  const resize = new ResizeObserver(() => {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w,h,false);
    const half=Math.max(2.52,2.86*h/w);
    camera.top=half; camera.bottom=-half;
    camera.right=half*w/h; camera.left=-camera.right;
    camera.updateProjectionMatrix();
    refresh();
  });
  resize.observe(canvas);
  const observer = new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; refresh(); });
  observer.observe(canvas);
  motion.addEventListener('change',refresh);
  return { refresh, dispose() {
    cancelAnimationFrame(frame);
    motion.removeEventListener('change',refresh);
    resize.disconnect(); observer.disconnect();
    const geometries = new Set();
    piece.traverse(o=>{ if(o.geometry) geometries.add(o.geometry); });
    geometries.forEach(g=>g.dispose());
    [metal,crystal,pearl,diamond].forEach(m=>m.dispose());
    batch.dispose(); env.dispose(); renderer.dispose();
  }};
}
