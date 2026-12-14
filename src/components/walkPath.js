// src/components/walkPath.js
// ---------------------------------------------------------------------------
// WHAT THIS FILE DOES (in plain English)
//   It works out the route the camera walks in the preloader:
//     start in front of the first stepping stone -> stone 1 -> 2 -> ... -> 7
//     -> through the strawberry house door.
//   It reads the positions of your objects named patch_01 ... patch_07 and
//   door from strawberryhouse.glb, so if you move them in Blender, the walk
//   follows automatically. Nothing in the .glb needs a camera or animation.
//
//   buildWalk(scene) returns a function:  at(u, cameraPosition, lookTarget)
//     u = how far along the walk we are, from 0 (start) to 1 (inside the door)
// ---------------------------------------------------------------------------

import * as THREE from 'three';

// How high the camera floats above the ground, in the house's own units.
// Your door is about 0.5 tall, so 0.28 puts the camera at "mouse height":
// the stones and the door look big and close. Raise it to see more from above.
export const EYE_HEIGHT = 0.28;

// How far behind stone 1 the camera starts.
const START_BACK = 0.4;

// ---------------------------------------------------------------------------
// COLOUR FIX
// In the exported house, the strawberry ("berry.001") and the door ("door")
// came out white, because Blender's fancy node colours do not export to .glb.
// Until you give them a plain Base Color in Blender, we paint them here.
// Once they have a colour in the .glb this does nothing, so you can leave it.
// ---------------------------------------------------------------------------
const MISSING_COLOURS = {
  'berry.001': '#D9404F', // strawberry red
  door: '#B9783F', // warm wood
};

export function paintMissingColours(scene) {
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    materials.forEach((material) => {
      const wanted = MISSING_COLOURS[material.name];
      const isPlainWhite = material.color && material.color.getHex() === 0xffffff && !material.map;
      if (wanted && isPlainWhite) material.color.set(wanted);
    });
  });
}

// Centre of an object in the world (works for an object made of several parts).
function centreOf(obj) {
  return new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3());
}

export function buildWalk(scene) {
  scene.updateMatrixWorld(true); // make sure all positions are up to date

  // 1) Find the 7 stepping stones, in the order you numbered them.
  const stones = [];
  for (let i = 1; i <= 7; i++) {
    const stone = scene.getObjectByName('patch_0' + i);
    if (stone) stones.push(centreOf(stone));
    else console.warn(`Preloader: could not find "patch_0${i}" in strawberryhouse.glb`);
  }

  // 2) Find the door.
  const doorObj = scene.getObjectByName('door');
  if (!doorObj) console.warn('Preloader: could not find "door" in strawberryhouse.glb');
  const doorBox = new THREE.Box3().setFromObject(doorObj);
  const doorCentre = doorBox.getCenter(new THREE.Vector3());
  const doorSize = doorBox.getSize(new THREE.Vector3());

  // 3) Which way does the door face? The door is thin in the direction it
  //    faces, and it faces the stones. (For your file this is +Z.)
  const stonesMiddle = stones
    .reduce((sum, s) => sum.add(s), new THREE.Vector3())
    .divideScalar(stones.length);
  const facing = new THREE.Vector3();
  if (doorSize.x < doorSize.z) facing.set(Math.sign(stonesMiddle.x - doorCentre.x) || 1, 0, 0);
  else facing.set(0, 0, Math.sign(stonesMiddle.z - doorCentre.z) || 1);

  // 4) The list of points the camera passes through (all at eye height).
  const behind = stones[0].clone().sub(stones[1]).setY(0).normalize().multiplyScalar(START_BACK);
  const points = [
    stones[0].clone().add(behind), // a little before stone 1
    ...stones,
    doorCentre.clone().addScaledVector(facing, -0.25), // just inside the doorway
  ].map((p) => new THREE.Vector3(p.x, EYE_HEIGHT, p.z));

  // A smooth curve through those points. getPointAt() moves at an even speed.
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const doorLook = new THREE.Vector3(doorCentre.x, EYE_HEIGHT, doorCentre.z);
  const ahead = new THREE.Vector3();

  // 5) The function the preloader calls every frame.
  return function at(u, outPosition, outLook) {
    u = THREE.MathUtils.clamp(u, 0, 1);
    curve.getPointAt(u, outPosition);

    // A tiny up-and-down bounce, one bounce per stone, so it feels like steps.
    outPosition.y += Math.abs(Math.sin(u * Math.PI * 7)) * 0.012;

    // Look at the door the whole way. In the last stretch, look straight along
    // the path instead, so we do not twist around when we walk through.
    curve.getTangentAt(u, ahead).multiplyScalar(1).add(outPosition);
    const blend = THREE.MathUtils.smoothstep(u, 0.7, 0.97);
    outLook.copy(doorLook).lerp(ahead, blend);
    return outPosition;
  };
}
