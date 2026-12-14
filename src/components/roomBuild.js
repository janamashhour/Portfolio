// src/components/roomBuild.js
// ---------------------------------------------------------------------------
// WHAT THIS FILE DOES (in plain English)
//   Your Blender room (portfolio.glb) has the shapes but not the final colours,
//   the pictures in the frames, or the About / Contact corners. This file
//   fixes that IN CODE, right after the room loads:
//     1. paintScene()  : colours every object by its name (books, shelf, walls...)
//     2. addExtras()   : builds the reading nook and the counter out of simple
//                        boxes, so you do not have to model them tonight
//     3. addPictures() : puts the project pictures inside your 3 frames
//   Later, if you model the nook or counter in Blender with the same names,
//   addExtras() skips them automatically and uses yours.
//
//   Nothing here touches React. home.jsx just calls these three functions.
// ---------------------------------------------------------------------------

import * as THREE from 'three';

// ============================ COLOURS (change freely) =====================
export const C = {
  wall: '#F3D2B4',      // room walls (warm peach cream)
  cream: '#FFF6E6',
  wood: '#D9A767',      // honey wood: shelves, counter, tables
  darkWood: '#A8743F',  // frames, trim
  strawberry: '#D9404F',
  leaf: '#4E9A4B',
  butter: '#F4D96B',
  sky: '#9CC7DC',
  pink: '#F2A5AE',
  ink: '#2E2A2B',
};

// One colour per book. Books 1-3 are 3D (reds), 4-8 Web Design (greens),
// 9-11 UI/UX (blues), 12-14 Game Design (yellows). Matches the shelf rows.
export const BOOK_COLORS = [
  '#D9404F', '#E8707B', '#F2A5AE',
  '#4E9A4B', '#7FBF7A', '#2F7A4F', '#A8D5A0', '#5FAF8F',
  '#9CC7DC', '#5E9FC0', '#3F7FA8',
  '#F4D96B', '#EBB93E', '#F2B95A',
];
// The unnamed "filler" books on the shelf get soft, quiet colours.
const FILLER_COLORS = ['#D9DFCB', '#EADFC8', '#CFDDE3', '#E8D2D4', '#DDD6BF'];
// ==========================================================================

// A plain, flat-shaded, matte material (the low-poly look)
function flat(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true });
}

// The top-level object (the one named in Blender) that a mesh belongs to.
function topNode(obj, scene) {
  let node = obj;
  while (node.parent && node.parent !== scene) node = node.parent;
  return node;
}

// ---------------------------------------------------------------------------
// 1) COLOURS
// ---------------------------------------------------------------------------
export function paintScene(scene) {
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    const name = topNode(obj, scene).name; // e.g. "book_03", "frame_01", "Cube"
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

    // Colour every material of this mesh with a function that returns a colour
    const paint = (pick) =>
      mats.forEach((m) => {
        const colour = pick(m.name || '');
        if (colour) {
          m.color.set(colour);
          m.flatShading = true;
          m.needsUpdate = true;
        }
      });

    if (name === 'Cube') {
      paint(() => C.wall); // the room itself
    } else if (/^shelf_unit/.test(name)) {
      paint(() => C.wood); // the bookcase
    } else if (/^book_\d+$/.test(name)) {
      const colour = BOOK_COLORS[parseInt(name.slice(5), 10) - 1] || C.sky;
      paint((mat) => (mat.includes('cream') ? C.cream : colour)); // pages stay cream
    } else if (name === 'Cube040') {
      obj.visible = false; // a stray plank above the frames that is cut off at the top of the screen
    } else if (/^Cube\d+$/.test(name)) {
      const colour = FILLER_COLORS[parseInt(name.slice(4), 10) % FILLER_COLORS.length];
      paint((mat) => (mat.includes('cream') ? C.cream : colour)); // filler books
    } else if (/^frame_\d+$/.test(name)) {
      // The frames had no material in the file, so give them a proper wood one.
      obj.material = flat(C.darkWood);
    }
  });
}

// ---------------------------------------------------------------------------
// Tiny helpers for building shapes from boxes and cylinders
// ---------------------------------------------------------------------------
function box(parent, size, pos, color, rot = [0, 0, 0]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), flat(color));
  mesh.position.set(...pos);
  mesh.rotation.set(...rot);
  parent.add(mesh);
  return mesh;
}
function cyl(parent, radius, height, pos, color, segments = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, segments), flat(color));
  mesh.position.set(...pos);
  parent.add(mesh);
  return mesh;
}
function ball(parent, radius, pos, color, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 0), flat(color));
  mesh.position.set(...pos);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}
function group(scene, name, pos) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(...pos);
  scene.add(g);
  return g;
}

// Canvas text uses the fallback font if our font has not loaded yet.
// So once Copal has loaded we draw the text again and tell three.js to refresh.
let fontLoaded = false;
function redrawWhenFontLoads(texture, makeAgain) {
  if (fontLoaded || !document.fonts) return;
  document.fonts.load('64px Copal').then(() => {
    fontLoaded = true; // from now on new textures are drawn correctly the first time
    texture.image = makeAgain().image;
    texture.needsUpdate = true;
  });
}

// A wooden sign board with text on it (drawn with canvas). Not clickable.
function signTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  g.fillStyle = C.cream;
  g.fillRect(0, 0, 512, 160);
  g.fillStyle = C.ink;
  g.font = '64px Copal, Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 84);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  redrawWhenFontLoads(texture, () => signTexture(text));
  return texture;
}

// A little sheet of paper drawn with canvas: a "CV" heading and grey lines.
function paperTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 362;
  const g = canvas.getContext('2d');
  g.fillStyle = '#FFFDF6';
  g.fillRect(0, 0, 256, 362);
  g.fillStyle = C.ink;
  g.font = '64px Copal, Georgia, serif';
  g.fillText('CV', 26, 88);
  g.fillStyle = C.strawberry;
  g.fillRect(26, 106, 70, 7);
  g.fillStyle = '#D6D1C4';
  [140, 168, 196, 224, 252, 280, 308].forEach((y, i) => g.fillRect(26, y, i % 3 === 2 ? 120 : 204, 8));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  redrawWhenFontLoads(texture, paperTexture);
  return texture;
}

// ---------------------------------------------------------------------------
// 2) THE READING NOOK (+X wall) AND THE COUNTER (+Z wall)
//    Clickable things are named so home.jsx can open the right book:
//      nook_book, nook_cv, counter_basket, counter_tipjar, counter_letter
// ---------------------------------------------------------------------------
export function addExtras(scene) {
  // ---------- Reading nook: armchair, side table with an open book, CV ----------
  if (!scene.getObjectByName('nook_book')) {
    // Armchair (decoration, not clickable). It faces the middle of the room.
    const chair = group(scene, 'deco_armchair', [1.5, 0, -0.45]);
    box(chair, [0.8, 0.4, 0.9], [0, 0.25, 0], C.strawberry); // seat
    box(chair, [0.18, 0.9, 0.9], [0.31, 0.65, 0], C.strawberry); // back
    box(chair, [0.8, 0.26, 0.16], [0, 0.5, -0.37], '#C2323F'); // arms
    box(chair, [0.8, 0.26, 0.16], [0, 0.5, 0.37], '#C2323F');
    box(chair, [0.5, 0.12, 0.7], [-0.05, 0.51, 0], C.pink); // cushion

    // Side table
    const table = group(scene, 'deco_table', [1.6, 0, 0.55]);
    box(table, [0.5, 0.05, 0.6], [0, 0.55, 0], C.wood);
    [[-0.2, -0.25], [0.2, -0.25], [-0.2, 0.25], [0.2, 0.25]].forEach(([x, z]) =>
      box(table, [0.06, 0.52, 0.06], [x, 0.26, z], C.darkWood)
    );

    // Open book on the table (clickable: About me)
    const book = group(scene, 'nook_book', [1.6, 0.58, 0.55]);
    box(book, [0.34, 0.03, 0.5], [0, 0.015, 0], C.leaf); // cover
    box(book, [0.29, 0.04, 0.22], [0, 0.045, -0.12], C.cream, [-0.07, 0, 0]); // left pages
    box(book, [0.29, 0.04, 0.22], [0, 0.045, 0.12], C.cream, [0.07, 0, 0]); // right pages

    // CV paper pinned to the wall (clickable: CV)
    const cv = group(scene, 'nook_cv', [1.96, 1.5, 0.55]);
    box(cv, [0.02, 0.62, 0.44], [0, 0, 0], C.cream);
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.62),
      new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 1, metalness: 0 })
    );
    paper.rotation.y = -Math.PI / 2; // face the middle of the room
    paper.position.set(-0.0115, 0, 0);
    cv.add(paper);
    ball(cv, 0.03, [-0.02, 0.3, 0], C.strawberry); // pin

    // Sign above the nook
    const nookSign = group(scene, 'deco_nook_sign', [1.97, 1.85, -0.25]);
    box(nookSign, [0.04, 0.34, 1.0], [0, 0, 0], C.darkWood);
    const nookText = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.28), new THREE.MeshBasicMaterial({ map: signTexture('About me') }));
    nookText.rotation.y = -Math.PI / 2; // face the middle of the room
    nookText.position.set(-0.025, 0, 0);
    nookSign.add(nookText);

    // A little plant (decoration)
    const plant = group(scene, 'deco_plant', [1.7, 0, 1.45]);
    cyl(plant, 0.14, 0.26, [0, 0.13, 0], C.pink);
    ball(plant, 0.2, [0, 0.42, 0], C.leaf, [1, 1.2, 1]);
    ball(plant, 0.13, [0.1, 0.62, 0.05], '#7FBF7A');
  }

  // ---------- Counter: basket (my picks), tip jar, letter (contact) ----------
  if (!scene.getObjectByName('counter_letter')) {
    const counter = group(scene, 'deco_counter', [0, 0, 1.65]);
    box(counter, [2.0, 0.95, 0.6], [0, 0.475, 0], C.wood); // body
    box(counter, [2.1, 0.06, 0.72], [0, 0.98, 0], C.cream); // top
    box(counter, [2.0, 0.08, 0.04], [0, 0.12, -0.31], C.darkWood); // base trim

    // Sign above the counter
    const counterSign = group(scene, 'deco_counter_sign', [0, 1.75, 1.97]);
    box(counterSign, [1.0, 0.34, 0.04], [0, 0, 0], C.darkWood);
    const counterText = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.28), new THREE.MeshBasicMaterial({ map: signTexture('Say hello') }));
    counterText.rotation.y = Math.PI; // face the middle of the room
    counterText.position.set(0, 0, -0.025);
    counterSign.add(counterText);

    // Basket with strawberries (clickable: My picks)
    const basket = group(scene, 'counter_basket', [0.65, 1.01, 1.62]);
    box(basket, [0.38, 0.2, 0.3], [0, 0.1, 0], C.darkWood);
    box(basket, [0.42, 0.04, 0.34], [0, 0.21, 0], C.wood);
    box(basket, [0.04, 0.2, 0.04], [-0.17, 0.33, 0], C.darkWood);
    box(basket, [0.04, 0.2, 0.04], [0.17, 0.33, 0], C.darkWood);
    box(basket, [0.38, 0.04, 0.04], [0, 0.44, 0], C.darkWood);
    ball(basket, 0.075, [-0.08, 0.26, 0], C.strawberry, [1, 1.15, 1]);
    ball(basket, 0.075, [0.07, 0.27, 0.04], C.strawberry, [1, 1.15, 1]);
    ball(basket, 0.065, [0, 0.27, -0.06], '#E8707B', [1, 1.15, 1]);

    // Tip jar (clickable: Leave a tip)
    const jar = group(scene, 'counter_tipjar', [0, 1.01, 1.62]);
    cyl(jar, 0.13, 0.32, [0, 0.16, 0], C.butter);
    cyl(jar, 0.145, 0.05, [0, 0.345, 0], C.strawberry);
    box(jar, [0.1, 0.02, 0.03], [0, 0.375, 0], C.ink); // coin slot
    cyl(jar, 0.05, 0.015, [0.0, 0.05, -0.13], '#EBB93E'); // a coin

    // Letter leaning on a block (clickable: Contact)
    const letter = group(scene, 'counter_letter', [-0.65, 1.01, 1.62]);
    box(letter, [0.4, 0.06, 0.18], [0, 0.03, 0.02], C.darkWood); // stand
    box(letter, [0.36, 0.26, 0.02], [0, 0.17, -0.02], C.cream, [-0.18, 0, 0]);
    ball(letter, 0.035, [0, 0.2, -0.045], C.strawberry);
    box(letter, [0.36, 0.03, 0.025], [0, 0.265, -0.02], C.sky, [-0.18, 0, 0]);
  }
}

// ---------------------------------------------------------------------------
// 3) PICTURES IN THE FRAMES
//    pictures = { frame_01: '/projects/strawberry-car.jpg', ... }
// ---------------------------------------------------------------------------
export function addPictures(scene, pictures) {
  scene.updateMatrixWorld(true);
  const loader = new THREE.TextureLoader();

  Object.entries(pictures).forEach(([frameName, url]) => {
    const frame = scene.getObjectByName(frameName);
    const picName = 'pic_' + frameName;
    if (!frame || scene.getObjectByName(picName) || frame.getObjectByName(picName)) return;

    // Size and position come from the frame's own box in the world.
    const box3 = new THREE.Box3().setFromObject(frame);
    const centre = box3.getCenter(new THREE.Vector3());
    const size = box3.getSize(new THREE.Vector3());
    const side = Math.min(size.y, size.z) * 0.68; // a square picture inside the frame

    const material = new THREE.MeshBasicMaterial({ color: C.cream });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(side, side), material);
    plane.name = picName;
    plane.rotation.y = Math.PI / 2; // frames hang on the -X wall, facing +X
    plane.position.set(box3.max.x + 0.004, centre.y, centre.z);
    scene.add(plane);
    frame.attach(plane); // stays glued to the frame when it tilts on hover

    loader.load(url, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      // Crop the picture to a square from the middle ("cover" fit)
      const ratio = texture.image.width / texture.image.height;
      if (ratio > 1) {
        texture.repeat.set(1 / ratio, 1);
        texture.offset.set((1 - 1 / ratio) / 2, 0);
      } else {
        texture.repeat.set(1, ratio);
        texture.offset.set(0, (1 - ratio) / 2);
      }
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
    });
  });
}

// ---------------------------------------------------------------------------
// 4) MAKE THE BOOKCASE FIT ON SCREEN
//    The bookcase is 2.4 m tall, taller than the camera can see at this
//    distance, so the top and bottom rows were cut off. We shrink it a bit
//    (about the back wall) so all 4 rows fit. To undo, set LIBRARY_SCALE to 1.
// ---------------------------------------------------------------------------
export const LIBRARY_SCALE = 0.8;

function fitLibrary(scene, scale) {
  const lib = new THREE.Group();
  lib.name = 'library_group';
  scene.add(lib);
  scene.children
    .filter((c) => /^(shelf_unit\w*|book_\d+|Cube\d+)$/.test(c.name) && c.name !== 'Cube040')
    .forEach((c) => lib.attach(c)); // attach() keeps each object where it is
  lib.scale.setScalar(scale);
  lib.position.set(0, 0, -2 * (1 - scale)); // shrink toward the back wall (z = -2)
  lib.updateMatrixWorld(true);
}

// ---------------------------------------------------------------------------
// Everything in one call, done only once per loaded room.
// ---------------------------------------------------------------------------
export function buildRoom(scene, pictures) {
  if (scene.userData.built) return;
  scene.userData.built = true;
  addExtras(scene);
  paintScene(scene);
  addPictures(scene, pictures);
  fitLibrary(scene, LIBRARY_SCALE);
  addWainscot(scene);
  addCozy(scene);
  scene.updateMatrixWorld(true);
}

// ---------------------------------------------------------------------------
// 5) GREEN PANELLING along the bottom of the walls (like the reference picture)
//    A thin green board along each wall, 0.9 m tall. Set WAINSCOT_HEIGHT to 0
//    to remove it.
// ---------------------------------------------------------------------------
const WAINSCOT_HEIGHT = 0.9;

function addWainscot(scene) {
  if (!WAINSCOT_HEIGHT) return;
  const g = new THREE.Group();
  g.name = 'deco_wainscot';
  const h = WAINSCOT_HEIGHT;
  const T = 0.03; // board thickness
  const E = 1.985; // how far from the middle the boards sit (just inside the walls)
  box(g, [2 * E, h, T], [0, h / 2, -E], '#8DAA6B'); // back wall  (library)
  box(g, [2 * E, h, T], [0, h / 2, E], '#8DAA6B'); // front wall (counter)
  box(g, [T, h, 2 * E], [-E, h / 2, 0], '#8DAA6B'); // left wall  (gallery)
  box(g, [T, h, 2 * E], [E, h / 2, 0], '#8DAA6B'); // right wall (nook)
  // a thin wooden rail on top of the green boards
  box(g, [2 * E, 0.04, 0.06], [0, h, -E], C.wood);
  box(g, [2 * E, 0.04, 0.06], [0, h, E], C.wood);
  box(g, [0.06, 0.04, 2 * E], [-E, h, 0], C.wood);
  box(g, [0.06, 0.04, 2 * E], [E, h, 0], C.wood);
  scene.add(g);
}

// ---------------------------------------------------------------------------
// 6) COSY EXTRAS, like the reference picture (none of these are clickable):
//    arched window + window seat with pillows, hanging vine, floor lamp,

//    To remove one, delete its block or comment it out.
// ---------------------------------------------------------------------------
function addCozy(scene) {
  // ---------- Arched window on the library wall, to the right of the bookcase ----------
  const win = group(scene, 'deco_window', [1.45, 0, -1.975]);
  const W = 0.7; // window width
  const yBottom = 0.9; // where the glass starts
  const yArch = 1.5; // where the round top starts
  const R = W / 2;

  // The "outside": pale sky and a few round green bushes
  const sky = new THREE.MeshBasicMaterial({ color: '#FFF3D8' });
  const skyRect = new THREE.Mesh(new THREE.PlaneGeometry(W, yArch - yBottom), sky);
  skyRect.position.set(0, (yBottom + yArch) / 2, 0);
  win.add(skyRect);
  const skyTop = new THREE.Mesh(new THREE.CircleGeometry(R, 12, 0, Math.PI), sky); // half circle
  skyTop.position.set(0, yArch, 0);
  win.add(skyTop);
  [[-0.15, 1.05, 0.22, '#A9BF6E'], [0.12, 1.2, 0.24, '#93AE5C'], [0.0, 1.6, 0.17, '#B7C97D']].forEach(([x, y, r, c]) => {
    const bush = ball(win, r, [x, y, 0.004], c, [1.2, 1, 0.05]);
    bush.material = new THREE.MeshBasicMaterial({ color: c });
  });

  // Wooden frame: sides, bottom sill, round top and a cross bar
  const wood = C.darkWood;
  box(win, [0.07, yArch - yBottom, 0.05], [-R - 0.035, (yBottom + yArch) / 2, 0.02], wood);
  box(win, [0.07, yArch - yBottom, 0.05], [R + 0.035, (yBottom + yArch) / 2, 0.02], wood);
  box(win, [W + 0.2, 0.06, 0.12], [0, yBottom - 0.03, 0.05], wood); // sill
  const arch = new THREE.Mesh(new THREE.RingGeometry(R, R + 0.07, 12, 1, 0, Math.PI), flat(wood));
  arch.position.set(0, yArch, 0.02);
  win.add(arch);
  box(win, [0.04, yArch - yBottom + R, 0.03], [0, (yBottom + yArch + R) / 2 - 0.0, 0.025], wood); // upright bar
  box(win, [W, 0.04, 0.03], [0, (yBottom + yArch) / 2 + 0.05, 0.025], wood); // cross bar

  // ---------- Window seat under the window ----------
  const seat = group(scene, 'deco_window_seat', [1.45, 0, -1.74]);
  box(seat, [1.1, 0.42, 0.4], [0, 0.21, 0], '#8DAA6B'); // green base
  box(seat, [1.14, 0.04, 0.44], [0, 0.44, 0], C.wood); // wooden top
  // red-and-cream striped cushion (drawn on a canvas, then put on a box)
  const stripes = document.createElement('canvas');
  stripes.width = 128;
  stripes.height = 32;
  const sg = stripes.getContext('2d');
  for (let i = 0; i < 8; i++) {
    sg.fillStyle = i % 2 ? '#F3D2B4' : '#D9404F';
    sg.fillRect(i * 16, 0, 16, 32);
  }
  const stripeTex = new THREE.CanvasTexture(stripes);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.08, 0.42),
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.9, metalness: 0 })
  );
  cushion.position.set(0, 0.5, 0);
  seat.add(cushion);
  // pillows leaning on the wall: green, cream with a strawberry, round red
  box(seat, [0.3, 0.26, 0.1], [-0.38, 0.67, -0.14], '#7A9A4E', [0, 0.15, -0.12]);
  const cream = box(seat, [0.3, 0.28, 0.1], [-0.08, 0.68, -0.15], '#FFF3DE', [0, -0.1, 0.08]);
  ball(cream, 0.05, [0, 0, 0.06], C.strawberry, [1, 1.2, 0.4]);
  const round = cyl(seat, 0.14, 0.08, [0.24, 0.66, -0.13], C.strawberry, 12);
  round.rotation.x = Math.PI / 2;
  // an open book and a pencil cup
  box(seat, [0.24, 0.02, 0.16], [0.15, 0.545, 0.1], '#FFF3DE', [0, 0.3, 0]);
  const cup = cyl(seat, 0.06, 0.14, [0.46, 0.59, -0.08], '#F3D2B4', 8);
  box(cup, [0.014, 0.16, 0.014], [0.01, 0.12, 0], C.butter, [0, 0, 0.15]);
  box(cup, [0.014, 0.15, 0.014], [-0.015, 0.11, 0], C.strawberry, [0, 0, -0.1]);

  // ---------- Hanging vine on the nook wall, right of the CV ----------
  const vine = group(scene, 'deco_vine', [1.93, 0, 1.1]);
  vine.rotation.y = -Math.PI / 2; // face the middle of the room
  box(vine, [0.012, 1.0, 0.012], [0, 1.5, 0], '#5F7F3A'); // the stem
  for (let i = 0; i < 9; i++) {
    const y = 2.0 - i * 0.12;
    const side = i % 2 ? 1 : -1;
    ball(vine, 0.075 + (i % 3) * 0.012, [side * 0.07, y, 0.02], i % 2 ? '#7A9A4E' : '#93AE5C', [1, 1.1, 0.5]);
  }

  // ---------- Floor lamp, back corner of the reading nook ----------
  const lamp = group(scene, 'deco_floor_lamp', [1.8, 0, -1.4]);
  cyl(lamp, 0.16, 0.04, [0, 0.02, 0], C.darkWood, 10); // base
  cyl(lamp, 0.025, 1.25, [0, 0.65, 0], C.darkWood, 6); // pole
  ball(lamp, 0.05, [0.04, 0.95, 0], C.strawberry, [1, 1.2, 1]); // strawberry charm
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.27, 0.3, 10, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#FFE9B8', emissive: '#FFC870', emissiveIntensity: 0.55,
      side: THREE.DoubleSide, flatShading: true, roughness: 1, metalness: 0,
    })
  );
  shade.position.set(0, 1.45, 0);
  lamp.add(shade);
  const glow = new THREE.PointLight('#FFC070', 1.2, 3.5, 1.5); // a small warm glow from the lamp
  glow.position.set(0, 1.4, 0);
  lamp.add(glow);
}
