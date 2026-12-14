import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import { useMemo } from 'react';
import * as THREE from 'three';
import Book from '../components/book';
import Preloader from '../components/preloader'; // the simple book preloader
import { buildRoom } from '../components/roomBuild'; // colours, nook, counter, frame pictures
import { ITEMS, FRAME_PICTURES, loadFromSupabase } from '../data/portfolioContent'; // all your words + links
import '../fonts.css'; // Copal (headings) + Afacad (body)
import './home.css';

const TILT_DEGREES = 18;
const PULL_OUT = 0.03;
const FLY_SECONDS = 1.1;
const FLY_DISTANCE = 0.9;
const HOVER_GROW = 0.12; // how much non-book items grow on hover (0.12 = 12% bigger)

// ==========================================================================
// THE FOUR WALLS. Each number is the angle the camera turns to look at that wall.
//   Library (bookcase) = straight ahead, Gallery (frames) = left,
//   About (reading nook) = right, Contact (counter) = behind you.
const ROOM_VIEWS = {
  library: 0,
  gallery: -Math.PI / 2,
  about: Math.PI / 2,
  contact: Math.PI,
};

// Defined once out here so React never resets the camera by accident.
const ORBIT_TARGET = [0, 1.0, 0];

const UP = new THREE.Vector3(0, 1, 0);

// How high the camera is inside the room (the room is 3.67 tall).
// Lower number = lower camera.
// This one number controls the camera, the look target and the orbit target.
const ROOM_EYE_HEIGHT = 1.0;

// How wide the camera sees, in degrees. A wide view (70 or more) stretches things
// near the edges of the screen, like the bookshelf when you turn. 50 to 60 looks
// natural and keeps shapes true. Smaller number = less stretching, but you see less.
const ROOM_FOV = 58;

function findBookKey(object) {
  let current = object;
  while (current) {
    if (ITEMS[current.name]) return current.name; // is this object one of the clickable things?
    current = current.parent;
  }
  return null;
}

function setWorldPose(obj, worldPos, worldQuat) {
  const parent = obj.parent;
  if (parent) {
    parent.updateWorldMatrix(true, false);
    obj.position.copy(parent.worldToLocal(worldPos.clone()));
    const parentQuat = parent.getWorldQuaternion(new THREE.Quaternion());
    obj.quaternion.copy(parentQuat.invert().multiply(worldQuat));
  } else {
    obj.position.copy(worldPos);
    obj.quaternion.copy(worldQuat);
  }
}

function tiltedPose(b, amount) {
  const turn = new THREE.Quaternion().setFromAxisAngle(b.axis, THREE.MathUtils.degToRad(TILT_DEGREES) * amount);
  const pos = b.basePos.clone().sub(b.pivot).applyQuaternion(turn).add(b.pivot);
  pos.addScaledVector(b.dir, PULL_OUT * amount); // slide out a little
  const quat = turn.clone().multiply(b.baseQuat);
  return { pos, quat };
}

function RoomModel({ openKey, onPick, onArrived, onReady, onHover }) {
  const { scene: loadedScene } = useGLTF('/portfolio.glb');
  // Use our own COPY of the room. The loaded one is cached by the loader, and when the page
  // hot-reloads while you edit code, a cached room that was already changed caused hover to
  // stop working until a refresh. A fresh copy each time avoids that.
  const scene = useMemo(() => loadedScene.clone(true), [loadedScene]);
  const camera = useThree((state) => state.camera);

  const books = useRef({});
  const prevKey = useRef(null);

  useEffect(() => {
    // Colour the room, add the nook + counter, put pictures in the frames.
    // (Safe to call twice: it only builds once.)
    buildRoom(scene, FRAME_PICTURES);
    // Let everything cast and receive soft shadows (this is what gives the cosy depth).
    scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    scene.updateMatrixWorld(true);
    Object.keys(ITEMS).forEach((key) => {
      const obj = scene.getObjectByName(key);
      if (!obj) {
        // Not fatal: it just means this one is not clickable.
        console.warn(`Could not find an object named "${key}" in the room`);
        return;
      }
      const basePos = obj.getWorldPosition(new THREE.Vector3());
      const baseQuat = obj.getWorldQuaternion(new THREE.Quaternion());

      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());

      const dir = new THREE.Vector3(-center.x, 0, -center.z);
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      dir.normalize();

      const halfDepth = (Math.abs(dir.x) * size.x + Math.abs(dir.z) * size.z) / 2;
      const pivot = new THREE.Vector3(center.x + dir.x * halfDepth, box.min.y, center.z + dir.z * halfDepth);
      const axis = new THREE.Vector3().crossVectors(UP, dir).normalize();

      books.current[key] = {
        obj, basePos, baseQuat, pivot, axis, dir,
        // Books tilt forward on hover. Everything else (frames, CV, letter...) grows a little.
        isBook: /^book_\d+$/.test(key),
        baseScale: obj.scale.clone(),
        center,
        baseBox: box.clone().expandByScalar(0.03), // a slightly bigger box around the resting position
        hover: 0,
        hoverTarget: 0,
        phase: 'idle',
        t: 0,
        from: null, to: null,
      };
    });

    // The room has loaded: tell Home, so the preloader knows it can fade away.
    if (onReady) onReady();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);


  useEffect(() => {
    if (openKey && books.current[openKey]) startFly(openKey);
    if (!openKey && prevKey.current && books.current[prevKey.current]) startReturn(prevKey.current);
    prevKey.current = openKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey]);

  function startFly(key) {
    const b = books.current[key];
    const from = {
      pos: b.obj.getWorldPosition(new THREE.Vector3()),
      quat: b.obj.getWorldQuaternion(new THREE.Quaternion()),
    };
    const camPos = camera.getWorldPosition(new THREE.Vector3());
    const camDir = camera.getWorldDirection(new THREE.Vector3());
    const toPos = camPos.clone().addScaledVector(camDir, FLY_DISTANCE);
    toPos.y -= 0.05;

    const dummy = new THREE.Object3D();
    dummy.position.copy(toPos);
    dummy.lookAt(camPos);

    b.from = from;
    b.to = { pos: toPos, quat: dummy.quaternion.clone() };
    b.phase = 'fly';
    b.t = 0;
    b.hoverTarget = 0;
    if (!b.isBook) b.obj.scale.copy(b.baseScale); // stop growing before flying to you
  }

  function startReturn(key) {
    const b = books.current[key];
    b.obj.visible = true;
    b.from = b.to;
    b.to = { pos: b.basePos, quat: b.baseQuat };
    b.phase = 'return';
    b.t = 0;
  }

  // ---------- HOVER DETECTION ----------
  // Every frame we shoot an invisible ray from the camera through the mouse, and see which
  // clickable thing it hits first. (This is more reliable than waiting for enter/leave events.)
  const hovered = useRef(null); // name of the thing under the mouse, or null
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const mouseOnCanvas = useRef(false);
  const pointer = useThree((state) => state.pointer);
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const el = gl.domElement;
    const enter = () => (mouseOnCanvas.current = true);
    const leave = () => (mouseOnCanvas.current = false);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
    };
  }, [gl]);

  function findHovered() {
    if (openKey || !mouseOnCanvas.current) return null;
    raycaster.setFromCamera(pointer, camera);

    // Keep the current one while the mouse is still over where it rests.
    // (A tilting book moves, so without this it could flicker on and off.)
    const current = hovered.current && books.current[hovered.current];
    if (current && raycaster.ray.intersectsBox(current.baseBox)) return hovered.current;

    // Otherwise find the nearest thing the ray hits. If something plain (a wall, the
    // lamp...) is in front, then nothing clickable is hovered.
    const hit = raycaster.intersectObjects(scene.children, true)[0];
    if (!hit) return null;
    const key = findBookKey(hit.object);
    return key && books.current[key] ? key : null;
  }

  useFrame((_, delta) => {
    const now = findHovered();
    if (now !== hovered.current) {
      hovered.current = now;
      // the mouse-following title (items with their own floating title do not need it)
      onHover(now && !TITLE_KEYS.has(now) ? ITEMS[now].label : '');
      document.body.style.cursor = now ? 'pointer' : 'auto';
    }
    Object.keys(books.current).forEach((k) => {
      books.current[k].hoverTarget = k === now ? 1 : 0;
    });

    Object.values(books.current).forEach((b) => {
      if (b.phase === 'idle') {
        b.hover += (b.hoverTarget - b.hover) * Math.min(1, delta * 10);
        if (b.isBook) {
          // BOOKS: tilt forward
          const pose = tiltedPose(b, b.hover);
          setWorldPose(b.obj, pose.pos, pose.quat);
        } else {
          // EVERYTHING ELSE: grow a bit, staying centred where it is
          const grow = 1 + HOVER_GROW * b.hover;
          b.obj.scale.copy(b.baseScale).multiplyScalar(grow);
          const pos = b.center.clone().add(b.basePos.clone().sub(b.center).multiplyScalar(grow));
          setWorldPose(b.obj, pos, b.baseQuat);
        }
      } else if (b.phase === 'fly' || b.phase === 'return') {
        b.t = Math.min(1, b.t + delta / FLY_SECONDS);
        const e = b.t * b.t * (3 - 2 * b.t);

        const pos = b.from.pos.clone().lerp(b.to.pos, e);
        pos.y += Math.sin(e * Math.PI) * 0.08;
        const quat = b.from.quat.clone().slerp(b.to.quat, e);
        if (b.phase === 'fly') {
          quat.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, (1 - e) * Math.PI * 2));
        }
        setWorldPose(b.obj, pos, quat);

        if (b.t >= 1) {
          if (b.phase === 'fly') {
            b.phase = 'open';
            b.obj.visible = false;
            onArrived();
          } else {
            b.phase = 'idle';
            b.hover = 0;
          }
        }
      }
    });
  });

  return (
    <primitive
      object={scene}
      onClick={(e) => {
        // ignore it if this was really the end of a mouse drag (turning the view)
        if (e.delta > 4) return;
        if (openKey) return;
        const key = hovered.current; // whatever the mouse was pointing at
        if (key && books.current[key]) {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onHover('');
          hovered.current = null;
          onPick(key);
        }
      }}
    />
  );
}

useGLTF.preload('/portfolio.glb');

// ---------- FLOATING TITLES (always visible, like labels hovering over things) ----------
// position = [x, y, z] in the room, where the title floats. Move them here if you like.
// "key" = the clickable object it belongs to (so the mouse-following title is not shown twice).
const FLOATING_TITLES = [
  { text: 'Projects', position: [0, 1.88, -1.9] }, // above the bookcase
  { text: 'Selected work', position: [-1.85, 1.92, 0] }, // above the frames
  { text: 'About me', position: [1.6, 1.05, 0.55], key: 'nook_book' },
  { text: 'CV', position: [1.9, 1.88, 0.55], key: 'nook_cv' },
  { text: 'My picks', position: [0.6, 1.4, 1.5], key: 'counter_basket' },
  { text: 'Tip jar', position: [0, 1.4, 1.5], key: 'counter_tipjar' },
  { text: 'Say hello', position: [-0.6, 1.35, 1.5], key: 'counter_letter' },
];
const TITLE_KEYS = new Set(FLOATING_TITLES.map((t) => t.key).filter(Boolean));

function FloatingTitles({ hidden }) {
  return (
    <>
      {FLOATING_TITLES.map((t) => (
        <Html key={t.text} position={t.position} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`floating-title${hidden ? ' hidden' : ''}`}>{t.text}</div>
        </Html>
      ))}
    </>
  );
}

function CameraController({ activeAngle, onManualDrag, locked }) {
  const controlsRef = useRef();
  const camera = useThree((state) => state.camera);

  // HOW THE TURNING WORKS (plain English):
  // The orbit target (the point we orbit around) never moves: it is the middle of the room.
  // The camera sits a tiny 0.01 away from that point. Looking at a wall just means
  // putting the camera on the OPPOSITE side of the middle point, so it looks across it
  // at the wall. So every button only has to change the camera's angle around the middle.
  const middle = new THREE.Vector3(...ORBIT_TARGET);

  useFrame((_, delta) => {
    if (activeAngle === null || !controlsRef.current) return;

    // Which way is the camera looking right now? (an angle: 0 = library wall)
    const dx = middle.x - camera.position.x;
    const dz = middle.z - camera.position.z;
    const current = Math.atan2(dx, -dz);

    // Shortest way round to the wanted angle (so it never spins the long way)
    let diff = activeAngle - current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));

    // Move a fraction of the way each frame (smooth), and snap when almost there
    const next = Math.abs(diff) < 0.002 ? activeAngle : current + diff * Math.min(1, 5 * delta);

    // Put the camera on the opposite side of the middle, 0.01 away, then keep its height
    camera.position.set(middle.x - Math.sin(next) * 0.01, ROOM_EYE_HEIGHT, middle.z + Math.cos(next) * 0.01);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={ORBIT_TARGET}
      enableZoom={false}
      enablePan={false}
      rotateSpeed={-0.5}
      minPolarAngle={Math.PI / 2}
      maxPolarAngle={Math.PI / 2}
      onStart={onManualDrag}
      enabled={!locked}
    />
  );
}

export default function Home() {
  const [activeAngle, setActiveAngle] = useState(null);
  const [openKey, setOpenKey] = useState(null);
  const [showBook, setShowBook] = useState(false);
  // Ask Supabase for the latest project text once, when the page opens
  useEffect(() => {
    loadFromSupabase();
  }, []);
  const [hoverLabel, setHoverLabel] = useState(''); // name of the object under the mouse
  const labelRef = useRef(); // the floating title, moved next to the mouse

  // Keep the floating title just above the mouse pointer
  const mouse = useRef({ x: -999, y: -999 });
  const placeLabel = () => {
    if (labelRef.current) {
      labelRef.current.style.left = mouse.current.x + 'px';
      labelRef.current.style.top = mouse.current.y - 22 + 'px';
    }
  };
  useEffect(() => {
    const move = (e) => {
      mouse.current = { x: e.clientX, y: e.clientY };
      placeLabel();
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);
  // When a new title appears, put it next to the mouse straight away
  useEffect(placeLabel, [hoverLabel]);

  // Preloader: "intro" is true while the loading screen is showing.
  // "roomReady" turns true once portfolio.glb has loaded behind it.
  const [intro, setIntro] = useState(true);
  const [roomReady, setRoomReady] = useState(false);

  function closeBook() {
    setShowBook(false);
    setOpenKey(null);
  }

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <div className="home-title">The Little Library</div>

      {/* Buttons to turn to each wall */}
      <div className="wall-buttons">
        <button onClick={() => setActiveAngle(ROOM_VIEWS.library)}>Library</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.gallery)}>Gallery</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.about)}>About</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.contact)}>Contact</button>
      </div>

      {/* Shows what you are pointing at */}
      {hoverLabel && !openKey && (
        <div className="hover-label" ref={labelRef}>
          {hoverLabel}
        </div>
      )}

      {/* "flat" = no fancy colour filter, so the colours you chose stay true */}
      {/* "flat" = no fancy colour filter, so the colours you chose stay true.
          "shadows" = turn on shadows. */}
      <Canvas flat shadows camera={{ position: [0, ROOM_EYE_HEIGHT, 0.01], fov: ROOM_FOV }}>
        <color attach="background" args={['#f8e3cc']} />

        {/* ---- LIGHTING: warm golden-hour, like a cosy afternoon ---- */}
        {/* Soft warm light that fills the whole room (no harsh dark corners) */}
        <ambientLight color="#ffecd9" intensity={0.9} />
        {/* Light from above is creamy, light bouncing up from the floor is peachy */}
        <hemisphereLight args={['#fff0d8', '#d9a07a', 0.8]} />
        {/* Low golden "sunlight" coming in as if from a window, with soft shadows */}
        <directionalLight
          color="#ffd9a8"
          intensity={1.5}
          position={[4, 4.5, 2.5]}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
          shadow-camera-near={0.5}
          shadow-camera-far={14}
          shadow-bias={-0.0005}
          shadow-normalBias={0.03}
        />
        {/* A warm "lamp" glow near the ceiling in the middle of the room */}
        <pointLight color="#ffc488" intensity={3} position={[0, 3.2, 0]} decay={1.2} />

        <FloatingTitles hidden={openKey !== null} />
        <RoomModel
          openKey={openKey}
          onPick={setOpenKey}
          onArrived={() => setShowBook(true)}
          onReady={() => setRoomReady(true)}
          onHover={setHoverLabel}
        />
        <CameraController
          activeAngle={activeAngle}
          onManualDrag={() => setActiveAngle(null)}
          locked={openKey !== null}
        />
      </Canvas>

      {showBook && openKey && <Book {...ITEMS[openKey].book} onClose={closeBook} />}

      {/* The loading screen. It sits on top, then fades away. */}
      {intro && <Preloader roomReady={roomReady} onDone={() => setIntro(false)} />}
    </div>
  );
}
