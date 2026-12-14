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
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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
    // Swap this simple chair for your real armchair model (public/armchair.glb) once it loads.
    // If the file is missing, this simple chair simply stays.
    loadArmchair(scene, chair);

    // Side table
    const table = group(scene, 'deco_table', [1.6, 0, 0.55]);
    box(table, [0.5, 0.05, 0.6], [0, 0.55, 0], C.wood);
    [[-0.2, -0.25], [0.2, -0.25], [-0.2, 0.25], [0.2, 0.25]].forEach(([x, z]) =>
      box(table, [0.06, 0.52, 0.06], [x, 0.26, z], C.darkWood)
    );
    // Swap this simple table for your round side table model once it loads.
    // If the file is missing, the simple table stays.
    loadSideTable(scene, table);

    // Open book on the table (clickable: About me)
    const book = group(scene, 'nook_book', [1.6, TABLE_TOP_HEIGHT, 0.55]); // sits right on top of the table
    book.scale.setScalar(0.78); // a little smaller so it fits on the round table top
    box(book, [0.34, 0.03, 0.5], [0, 0.015, 0], C.leaf); // cover
    box(book, [0.29, 0.04, 0.22], [0, 0.045, -0.12], C.cream, [-0.07, 0, 0]); // left pages
    box(book, [0.29, 0.04, 0.22], [0, 0.045, 0.12], C.cream, [0.07, 0, 0]); // right pages
    // Swap these simple boxes for your open-book model once it loads. This group keeps its name
    // (nook_book), so hovering and clicking still open "About me". If the file is missing, the boxes stay.
    loadOpenBook(book);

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

    // A little plant (decoration)
    const plant = group(scene, 'deco_plant', [1.7, 0, 1.45]);
    cyl(plant, 0.14, 0.26, [0, 0.13, 0], C.pink);
    ball(plant, 0.2, [0, 0.42, 0], C.leaf, [1, 1.2, 1]);
    ball(plant, 0.13, [0.1, 0.62, 0.05], '#7FBF7A');
    // Swap this simple plant for your snake plant model once it loads.
    // If the file is missing, the simple plant stays.
    loadPlant(scene, plant);
  }

  // ---------- Counter: basket (my picks), tip jar, letter (contact) ----------
  if (!scene.getObjectByName('counter_letter')) {
    const counter = group(scene, 'deco_counter', [0, 0, DESK_SPOT[2]]);
    const bodyH = DESK_HEIGHT - 0.03; // the simple counter is as tall as the desk, so the items sit right on either
    box(counter, [1.7, bodyH, 0.6], [0, bodyH / 2, 0], C.wood); // body
    box(counter, [1.8, 0.06, 0.72], [0, DESK_HEIGHT, 0], C.cream); // top
    box(counter, [2.0, 0.08, 0.04], [0, 0.12, -0.31], C.darkWood); // base trim
    // Swap this simple counter for your desk model once it loads (the basket, jar and letter stay
    // on top). If the file is missing, the simple counter stays.
    loadDesk(scene, counter);

    // Basket with strawberries (clickable: My picks)
    const basket = group(scene, 'counter_basket', [0.6, DESK_HEIGHT + 0.01, DESK_SPOT[2] - 0.03]);
    box(basket, [0.38, 0.2, 0.3], [0, 0.1, 0], C.darkWood);
    box(basket, [0.42, 0.04, 0.34], [0, 0.21, 0], C.wood);
    box(basket, [0.04, 0.2, 0.04], [-0.17, 0.33, 0], C.darkWood);
    box(basket, [0.04, 0.2, 0.04], [0.17, 0.33, 0], C.darkWood);
    box(basket, [0.38, 0.04, 0.04], [0, 0.44, 0], C.darkWood);
    ball(basket, 0.075, [-0.08, 0.26, 0], C.strawberry, [1, 1.15, 1]);
    ball(basket, 0.075, [0.07, 0.27, 0.04], C.strawberry, [1, 1.15, 1]);
    ball(basket, 0.065, [0, 0.27, -0.06], '#E8707B', [1, 1.15, 1]);
    // Swap the simple basket + strawberries for your woven basket and strawberry models once they
    // load. This group keeps its name (counter_basket), so hover and click still open "My picks".
    // If a file is missing, the simple basket stays.
    loadBasket(basket);

    // Tip jar (clickable: Leave a tip)
    const jar = group(scene, 'counter_tipjar', [0, DESK_HEIGHT + 0.01, DESK_SPOT[2] - 0.03]);
    cyl(jar, 0.13, 0.32, [0, 0.16, 0], C.butter);
    cyl(jar, 0.145, 0.05, [0, 0.345, 0], C.strawberry);
    box(jar, [0.1, 0.02, 0.03], [0, 0.375, 0], C.ink); // coin slot
    cyl(jar, 0.05, 0.015, [0.0, 0.05, -0.13], '#EBB93E'); // a coin

    // Letter leaning on a block (clickable: Contact)
    const letter = group(scene, 'counter_letter', [-0.6, DESK_HEIGHT + 0.01, DESK_SPOT[2] - 0.03]);
    box(letter, [0.4, 0.06, 0.18], [0, 0.03, 0.02], C.darkWood); // stand
    box(letter, [0.36, 0.26, 0.02], [0, 0.17, -0.02], C.cream, [-0.18, 0, 0]);
    ball(letter, 0.035, [0, 0.2, -0.045], C.strawberry);
    box(letter, [0.36, 0.03, 0.025], [0, 0.265, -0.02], C.sky, [-0.18, 0, 0]);
    // Swap this simple letter for your retro computer model once it loads. This group keeps its
    // name (counter_letter), so hover and click still open "Say hello". If the file is missing,
    // the simple letter stays.
    loadRetroComputer(letter);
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

// ---------------------------------------------------------------------------
// 7) YOUR ARMCHAIR MODEL (public/armchair.glb), recoloured to match the project
//    The model came with a grey cushion and realistic wood. Its texture was
//    repainted into public/armchair_colors.png: strawberry-red cushion + honey
//    wood. Change those colours by editing that picture, or the numbers below.
// ---------------------------------------------------------------------------
const ARMCHAIR_HEIGHT = 0.85; // how tall the chair is in the room, in metres
const ARMCHAIR_TURN = 0.55; // turns the chair to one side, in radians (0.55 is about 30 degrees). 0 = straight
const ARMCHAIR_SPOT = [1.38, 0, -0.5]; // x, y, z  (right-hand wall, a bit back)

function loadArmchair(scene, simpleChair) {
  new GLTFLoader().load(
    '/armchair.glb',
    (gltf) => {
      const model = gltf.scene;

      // Scale it to the height we want, and stand it on the floor
      const box3 = new THREE.Box3().setFromObject(model);
      const size = box3.getSize(new THREE.Vector3());
      model.scale.setScalar(ARMCHAIR_HEIGHT / size.y);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z); // centre it, feet on y = 0

      // Put it in a holder so we can turn it: the chair's front faces the middle of the room
      const holder = new THREE.Group();
      holder.name = 'deco_armchair_model';
      holder.add(model);
      holder.rotation.y = -Math.PI / 2 + ARMCHAIR_TURN; // faces the room, angled toward the side table
      holder.position.set(...ARMCHAIR_SPOT);

      // New colours: the repainted texture, plain matte material (no shiny bits)
      const colours = new THREE.TextureLoader().load('/armchair_colors.png');
      colours.flipY = false; // 3D model textures are not flipped
      colours.colorSpace = THREE.SRGBColorSpace;
      colours.anisotropy = 4;
      const material = new THREE.MeshStandardMaterial({ map: colours, roughness: 0.9, metalness: 0 });
      model.traverse((o) => {
        if (o.isMesh) {
          o.material = material;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      scene.remove(simpleChair); // out with the simple one
      scene.add(holder);
    },
    undefined,
    () => console.warn('Could not load /armchair.glb, keeping the simple chair.')
  );
}

// ---------------------------------------------------------------------------
// 8) YOUR ROUND SIDE TABLE (public/round_modern_side_table_wood.glb)
//    The model's photo-wood texture is replaced by plain honey wood, the same
//    colour as the shelves and counter, so it matches the flat low-poly style.
// ---------------------------------------------------------------------------
const TABLE_TOP_HEIGHT = 0.65; // how tall the table is, so the open book sits right on top
const TABLE_SPOT = [1.6, 0, 0.55]; // x, y, z (right of the armchair)

function loadSideTable(scene, simpleTable) {
  new GLTFLoader().load(
    '/round_modern_side_table_wood.glb',
    (gltf) => {
      const model = gltf.scene;

      // Scale to the height we want, then stand it on the floor, centred
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(TABLE_TOP_HEIGHT / size.y);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z);

      const holder = new THREE.Group();
      holder.name = 'deco_side_table_model';
      holder.add(model);
      holder.position.set(...TABLE_SPOT);

      // Plain honey-wood material (the photo texture is not used)
      const material = new THREE.MeshStandardMaterial({ color: C.wood, roughness: 0.85, metalness: 0 });
      model.traverse((o) => {
        if (o.isMesh) {
          o.material = material;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      scene.remove(simpleTable);
      scene.add(holder);
    },
    undefined,
    () => console.warn('Could not load the side table model, keeping the simple table.')
  );
}

// ---------------------------------------------------------------------------
// 9) YOUR OPEN BOOK (public/book.glb) on the round table = the "About me" book
//    The model has plain white materials, so we give each part a project colour:
//    green cover, darker green inside cover, cream pages.
// ---------------------------------------------------------------------------
const OPEN_BOOK_WIDTH = 0.5; // how wide the open book is in the room, in metres

function loadOpenBook(bookGroup) {
  new GLTFLoader().load(
    '/book.glb',
    (gltf) => {
      const model = gltf.scene;

      // The group is shrunk to 78% (so it fits the table), so size the model in the group's own units.
      const groupScale = bookGroup.scale.x || 1;
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(OPEN_BOOK_WIDTH / groupScale / size.x);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z); // centred, resting on the table

      // Turn it so the two pages spread left-to-right as you look at the wall
      const holder = new THREE.Group();
      holder.name = 'open_book_model';
      holder.add(model);
      holder.rotation.y = Math.PI / 2;

      // One plain matte material per colour (the original materials are all white)
      const make = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
      const cover = make(C.leaf);
      const inside = make('#3B7A3A');
      const pages = make('#FFF3DE');
      model.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material && o.material.name ? o.material.name : '';
        o.material = name.includes('inside_cover') ? inside : name.includes('cover') ? cover : pages;
        o.castShadow = true;
        o.receiveShadow = true;
      });

      // Out with the simple boxes, in with the model
      while (bookGroup.children.length) bookGroup.remove(bookGroup.children[0]);
      bookGroup.add(holder);
    },
    undefined,
    () => console.warn('Could not load /book.glb, keeping the simple book.')
  );
}

// ---------------------------------------------------------------------------
// 10) YOUR DESK (public/desk.glb) on the Contact wall
//     The model was black metal and dark walnut. Its texture was repainted into
//     public/desk_colors.png: honey wood top, strawberry-red drawers.
// ---------------------------------------------------------------------------
const DESK_HEIGHT = 0.85; // desk top height. The basket, jar and letter sit right on top of it
const DESK_FACING = 0; // turn it round: 0 or Math.PI
const DESK_SPOT = [0, 0, 1.53]; // x, y, z (pushed back against the wall; z grows if you make the desk bigger)

function loadDesk(scene, simpleCounter) {
  new GLTFLoader().load(
    '/desk.glb',
    (gltf) => {
      const model = gltf.scene;

      // Scale so the top is DESK_HEIGHT high, then centre it and stand it on the floor
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(DESK_HEIGHT / size.y);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z);

      // Which way the desk faces. Math.PI = drawers toward the room, 0 = turned the other way
      // (so you see its back panel and the drawers face the wall).
      const holder = new THREE.Group();
      holder.name = 'deco_desk_model';
      holder.add(model);
      holder.rotation.y = DESK_FACING;
      holder.position.set(...DESK_SPOT);

      // The repainted texture on a plain matte material
      const colours = new THREE.TextureLoader().load('/desk_colors.png');
      colours.flipY = false; // 3D model textures are not flipped
      colours.colorSpace = THREE.SRGBColorSpace;
      colours.anisotropy = 4;
      const material = new THREE.MeshStandardMaterial({ map: colours, roughness: 0.85, metalness: 0 });
      model.traverse((o) => {
        if (o.isMesh) {
          o.material = material;
          o.castShadow = true;
          o.receiveShadow = true;
          o.frustumCulled = false; // the desk has moving parts, so never skip drawing it
        }
      });

      scene.remove(simpleCounter);
      scene.add(holder);
    },
    undefined,
    () => console.warn('Could not load /desk.glb, keeping the simple counter.')
  );
}

// ---------------------------------------------------------------------------
// 11) YOUR SNAKE PLANT (public/low-poly_snake_plant.glb)
//     The model has photo textures, so every part gets a flat project colour:
//     leaves in three greens, a grey patterned pot and dark soil.
// ---------------------------------------------------------------------------
const PLANT_HEIGHT = 1.3; // how tall the plant is in the room, in metres
const PLANT_SPOT = [1.5, 0, 1.5]; // x, y, z (in the corner; keep both under about 1.55 so the leaves do not go through the walls)

function loadPlant(scene, simplePlant) {
  new GLTFLoader().load(
    '/low-poly_snake_plant.glb',
    (gltf) => {
      const model = gltf.scene;

      // Scale to the height we want, centre it, and stand it on the floor
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(PLANT_HEIGHT / size.y);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z);

      const holder = new THREE.Group();
      holder.name = 'deco_snake_plant';
      holder.add(model);
      holder.position.set(...PLANT_SPOT);

      // Flat matte colours instead of the photo textures (the pot uses your pattern)
      const make = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });
      const greens = [make('#4E9A4B'), make('#7FBF7A'), make('#2F7A4F')]; // leaves take turns
      // The pot is grey with your leaf pattern (public/pot_pattern.jpg) on it.
      // The grey colour below darkens the pattern a little; change it for a lighter or darker pot.
      const pattern = new THREE.TextureLoader().load('/pot_pattern.jpg');
      pattern.wrapS = pattern.wrapT = THREE.RepeatWrapping;
      pattern.flipY = false; // 3D model textures are not flipped
      pattern.colorSpace = THREE.SRGBColorSpace;
      pattern.anisotropy = 4;
      const pot = new THREE.MeshStandardMaterial({ map: pattern, color: '#c8c8c8', roughness: 0.9, metalness: 0 });
      const soil = make('#5A3A2A');
      let leaf = 0;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material && o.material.name ? o.material.name : '';
        if (name.includes('Flowerpot')) o.material = pot;
        else if (name.includes('Soil')) o.material = soil;
        else o.material = greens[leaf++ % greens.length];
        o.castShadow = true;
        o.receiveShadow = true;
      });

      scene.remove(simplePlant);
      scene.add(holder);
    },
    undefined,
    () => console.warn('Could not load the snake plant model, keeping the simple plant.')
  );
}

// ---------------------------------------------------------------------------
// 12) YOUR BASKET + STRAWBERRIES on the desk = the "My picks" object
//     public/rustic_woven_basket_with_handle_3d_model.glb and public/strawberry_real_design.glb
//     The photo textures are replaced with flat project colours: cream-straw basket,
//     strawberry-red berries with green leaves.
// ---------------------------------------------------------------------------
const BASKET_HEIGHT = 0.5; // how tall the basket is (with its handle), in metres
const BERRY_HEIGHT = 0.17;
const BASKET_COLOR = '#F3DDB3'; // basket colour: warm cream straw. Try '#F2A5AE' for pink // how long one strawberry is, in metres

function loadBasket(basketGroup) {
  const loader = new GLTFLoader();
  Promise.all([
    loader.loadAsync('/rustic_woven_basket_with_handle_3d_model.glb'),
    loader.loadAsync('/strawberry_real_design.glb'),
  ])
    .then(([basketGltf, berryGltf]) => {
      const make = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0 });

      // ---- the basket: one warm cream straw colour (so it stands out from the honey-wood desk) ----
      const basket = basketGltf.scene;
      const bSize = new THREE.Box3().setFromObject(basket).getSize(new THREE.Vector3());
      basket.scale.setScalar(BASKET_HEIGHT / bSize.y);
      basket.updateMatrixWorld(true);
      const bFit = new THREE.Box3().setFromObject(basket);
      const bCentre = bFit.getCenter(new THREE.Vector3());
      basket.position.set(-bCentre.x, -bFit.min.y, -bCentre.z); // centred, standing on the desk
      const wood = make(BASKET_COLOR);
      basket.traverse((o) => {
        if (o.isMesh) {
          o.material = wood;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });

      // ---- one strawberry: the bigger part is the berry (red), the smaller part the leaves (green) ----
      const berry = berryGltf.scene;
      const parts = [];
      berry.traverse((o) => {
        if (o.isMesh) {
          const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
          parts.push({ mesh: o, volume: s.x * s.y * s.z });
        }
      });
      parts.sort((a, b) => b.volume - a.volume);
      const red = make(C.strawberry);
      const green = make(C.leaf);
      parts.forEach((p, i) => {
        p.mesh.material = i === 0 ? red : green;
        p.mesh.castShadow = true;
      });
      const berrySize = new THREE.Box3().setFromObject(berry).getSize(new THREE.Vector3());
      berry.scale.setScalar(BERRY_HEIGHT / berrySize.y);
      berry.updateMatrixWorld(true);
      const berryCentre = new THREE.Box3().setFromObject(berry).getCenter(new THREE.Vector3());
      berry.position.sub(berryCentre); // centre the berry on its own middle so it turns nicely

      // ---- put three strawberries resting in the top of the basket ----
      const rim = BASKET_HEIGHT * 0.56 + 0.05; // a little above the basket opening, so the berries show
      const spots = [
        { pos: [-0.07, rim, 0.02], tilt: [0.2, 0.4, 1.0] },
        { pos: [0.07, rim + 0.01, -0.03], tilt: [-0.3, 2.0, -0.9] },
        { pos: [0.0, rim + 0.02, 0.05], tilt: [0.9, 1.0, 0.2] },
      ];
      const berries = new THREE.Group();
      spots.forEach((sp) => {
        const holder = new THREE.Group();
        holder.add(berry.clone(true));
        holder.position.set(...sp.pos);
        holder.rotation.set(...sp.tilt);
        berries.add(holder);
      });

      // Out with the simple boxes and balls, in with the models
      while (basketGroup.children.length) basketGroup.remove(basketGroup.children[0]);
      basketGroup.add(basket);
      basketGroup.add(berries);
    })
    .catch(() => console.warn('Could not load the basket or strawberry model, keeping the simple basket.'));
}

// ---------------------------------------------------------------------------
// 13) YOUR RETRO COMPUTER (public/retro_computer_v2.glb) = the "Say hello" object
//     The model is plain grey, so it is repainted in project colours: cream case,
//     soft green screen, a strawberry-red mouse.
// ---------------------------------------------------------------------------
const COMPUTER_WIDTH = 0.5; // how wide the computer is on the desk, in metres

function loadRetroComputer(letterGroup) {
  new GLTFLoader().load(
    '/retro_computer_v2.glb',
    (gltf) => {
      const model = gltf.scene;

      // Size it, centre it, and stand it on the desk
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
      model.scale.setScalar(COMPUTER_WIDTH / size.x);
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      const centre = fitted.getCenter(new THREE.Vector3());
      model.position.set(-centre.x, -fitted.min.y, -centre.z);

      // Turn it so the screen faces you
      const holder = new THREE.Group();
      holder.name = 'retro_computer_model';
      holder.add(model);
      holder.rotation.y = 0; // turned 180° from before (change to Math.PI to flip it back)

      // The model has a tiny 64x64 picture that paints it (grey case, dark screen). I repainted that
      // picture (public/retro_computer_colors.png): cream case, soft green screen. We keep the
      // blocky pixel look by turning smoothing off.
      const colours = new THREE.TextureLoader().load('/retro_computer_colors.png');
      colours.flipY = false; // 3D model textures are not flipped
      colours.colorSpace = THREE.SRGBColorSpace;
      colours.magFilter = THREE.NearestFilter;
      colours.minFilter = THREE.NearestFilter;
      const material = new THREE.MeshStandardMaterial({ map: colours, roughness: 0.85, metalness: 0 });
      // Two small parts get their own colour: a strawberry-red mouse and dark brown wires
      const mouse = new THREE.MeshStandardMaterial({ color: C.strawberry, roughness: 0.85, metalness: 0 });
      const wire = new THREE.MeshStandardMaterial({ color: '#5A3A2A', roughness: 0.85, metalness: 0 });
      model.traverse((o) => {
        if (!o.isMesh) return;
        const part = (o.parent && o.parent.name ? o.parent.name : '').split('_')[0];
        o.material = part === 'mouse' ? mouse : part === 'wire' ? wire : material;
        o.castShadow = true;
        o.receiveShadow = true;
      });

      // Out with the simple letter, in with the computer
      while (letterGroup.children.length) letterGroup.remove(letterGroup.children[0]);
      letterGroup.add(holder);
    },
    undefined,
    () => console.warn('Could not load the retro computer model, keeping the simple letter.')
  );
}
