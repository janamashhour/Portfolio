import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import Book from '../components/book';
import './home.css';

const TILT_DEGREES = 18;
const PULL_OUT = 0.03;
const FLY_SECONDS = 1.1;
const FLY_DISTANCE = 0.9;

const BOOKS = {
  pinkCube: {
    title: 'Pink Book',
    color: '#E8A0B4',
    pages: [
      { heading: 'Overview', text: 'EDIT: what this project is about.' },
      { heading: 'Goals', text: 'EDIT: objectives and target audience.' },
      { heading: 'Process', text: 'EDIT: how you made it, step by step.' },
      { heading: 'Outcome', text: 'EDIT: the final result and what you learned.' },
    ],
  },
  orangeCube: {
    title: 'Orange Book',
    color: '#D9805A',
    pages: [
      { heading: 'Overview', text: 'EDIT: what this project is about.' },
      { heading: 'Tools', text: 'EDIT: software and technologies used.' },
      { heading: 'Process', text: 'EDIT: how you made it.' },
      { heading: 'Outcome', text: 'EDIT: the final result.' },
    ],
  },
};
// ==========================================================================

const ROOM_VIEWS = {
  desk: 0,
  bookshelf: Math.PI / 2,
  door: Math.PI,
  window: -Math.PI / 2,
};

const UP = new THREE.Vector3(0, 1, 0);

function findBookKey(object) {
  let current = object;
  while (current) {
    if (BOOKS[current.name]) return current.name;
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

function RoomModel({ openKey, onPick, onArrived }) {
  const { scene } = useGLTF('/portfolio.glb');
  const camera = useThree((state) => state.camera);

  const books = useRef({});
  const prevKey = useRef(null);

  useEffect(() => {
    scene.updateMatrixWorld(true);
    Object.keys(BOOKS).forEach((key) => {
      const obj = scene.getObjectByName(key);
      if (!obj) {
        console.warn(`Could not find an object named "${key}" in portfolio.glb`);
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
        hover: 0,
        hoverTarget: 0,
        phase: 'idle',
        t: 0,
        from: null, to: null,
      };
    });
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
  }

  function startReturn(key) {
    const b = books.current[key];
    b.obj.visible = true;
    b.from = b.to;
    b.to = { pos: b.basePos, quat: b.baseQuat };
    b.phase = 'return';
    b.t = 0;
  }

  useFrame((_, delta) => {
    Object.values(books.current).forEach((b) => {
      if (b.phase === 'idle') {
        b.hover += (b.hoverTarget - b.hover) * Math.min(1, delta * 10);
        const pose = tiltedPose(b, b.hover);
        setWorldPose(b.obj, pose.pos, pose.quat);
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
      onPointerOver={(e) => {
        const key = findBookKey(e.object);
        if (key && !openKey && books.current[key]) {
          e.stopPropagation();
          books.current[key].hoverTarget = 1;
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={(e) => {
        const key = findBookKey(e.object);
        if (key && books.current[key]) {
          books.current[key].hoverTarget = 0;
          document.body.style.cursor = 'auto';
        }
      }}
      onClick={(e) => {
        if (e.delta > 4) return;
        if (openKey) return;
        const key = findBookKey(e.object);
        if (key && books.current[key]) {
          e.stopPropagation();
          document.body.style.cursor = 'auto';
          onPick(key);
        }
      }}
    />
  );
}

useGLTF.preload('/portfolio.glb');

function CameraController({ activeAngle, onManualDrag, locked }) {
  const controlsRef = useRef();
  const targetVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    if (activeAngle === null || !controlsRef.current) return;

    const x = Math.sin(activeAngle) * 0.01;
    const z = -Math.cos(activeAngle) * 0.01;
    targetVec.current.set(x, 1.6, z);

    controlsRef.current.target.lerp(targetVec.current, 5 * delta);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={[0, 1.6, 0]}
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

  function closeBook() {
    setShowBook(false);
    setOpenKey(null);
  }

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <div
        style={{
          position: 'fixed',
          bottom: 30,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          display: 'flex',
          gap: 10,
        }}
      >
        <button onClick={() => setActiveAngle(ROOM_VIEWS.desk)}>Desk</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.bookshelf)}>Bookshelf</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.door)}>Door</button>
        <button onClick={() => setActiveAngle(ROOM_VIEWS.window)}>Window</button>
      </div>

      <Canvas camera={{ position: [0, 1.6, 0.01], fov: 75 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={1.5} />
        <RoomModel openKey={openKey} onPick={setOpenKey} onArrived={() => setShowBook(true)} />
        <CameraController
          activeAngle={activeAngle}
          onManualDrag={() => setActiveAngle(null)}
          locked={openKey !== null}
        />
      </Canvas>

      {showBook && openKey && <Book {...BOOKS[openKey]} onClose={closeBook} />}
    </div>
  );
}