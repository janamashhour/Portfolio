// src/data/portfolioContent.js
// ---------------------------------------------------------------------------
// ALL THE WORDS AND PICTURES OF YOUR PORTFOLIO LIVE HERE.
// To change text, a link or a picture, edit this file only. You never need to
// touch the 3D code for that.
//
// Anything marked  EDIT  is a placeholder for you to fill in.
// ---------------------------------------------------------------------------

export const NAME = 'Jana Mashhour';

// ---------- Your 14 projects, in the same order as book_01 ... book_14 ------
// book_01-03 = top shelf row ... book_12-14 = bottom row.
// image: file inside  public/projects/  (use null when there is no picture yet)
export const PROJECTS = [
  // ---- 3D ----
  {
    id: 'book_01', category: '3D', color: '#D9404F',
    title: 'Strawberry Car', image: '/projects/strawberry-car.jpg',
    text: 'A playful 3D vehicle concept combining a retro-inspired car design with a strawberry theme, focusing on modeling, materials, and characterful details.',
    links: [
      { label: 'Watch the recording', url: 'https://youtu.be/cwXSIKtIGcY' },
      { label: 'Open the live site', url: 'https://customizeyourstrawberryshortcakecar.janamashhour.com/' },
    ],
  },
  {
    id: 'book_02', category: '3D', color: '#E8707B',
    title: 'Axis Booth', image: '/projects/axis-booth.jpg',
    text: 'A 3D exhibition booth designed for Axis, focusing on spatial layout, furniture placement, branding, lighting, and realistic product visualization.',
  },
  {
    id: 'book_03', category: '3D', color: '#F2A5AE',
    title: 'Strawberry House', image: '/projects/strawberry-house.jpg',
    text: 'A stylized 3D environment featuring a whimsical strawberry-shaped house, created with playful forms, colors, and a cartoon-inspired aesthetic.',
  },
  // ---- Web design ----
  {
    id: 'book_04', category: 'Web Design', color: '#4E9A4B',
    title: 'Alliance Law', image: '/projects/alliance-law.jpg',
    text: 'A professional law firm website designed to communicate trust and expertise through a refined visual identity, clear navigation, and structured presentation of legal services.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/sLHn7VaC1Po' }],
  },
  {
    id: 'book_05', category: 'Web Design', color: '#7FBF7A',
    title: 'Axis Real Estate', image: '/projects/axis-real-estate.jpg',
    text: "A modern real estate website showcasing Axis's residential properties through immersive visuals, clean layouts, and a focus on premium living and community amenities.",
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/YHi5VGNEiuw' }],
  },
  {
    id: 'book_06', category: 'Web Design', color: '#2F7A4F',
    title: 'Edgar Allan Poe', image: '/projects/edgar-allan-poe.jpg',
    text: 'A visually immersive collage-style website inspired by Edgar Allan Poe, combining dark imagery, typography, and layered compositions to reflect his literary style and atmosphere.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/rr4faouMJ70' }],
  },
  {
    id: 'book_07', category: 'Web Design', color: '#A8D5A0',
    title: 'Cairo International Book Fair', image: '/projects/cairo-book-fair.jpg',
    text: 'A bilingual website redesign for the Cairo International Book Fair, featuring event discovery, book and vendor exploration, scheduling, booking, maps, and accessibility information in a clear and engaging interface.',
  },
  {
    id: 'book_08', category: 'Web Design', color: '#5FAF8F',
    title: 'Spine Events', image: null,
    text: 'Spine is a bilingual event ticketing platform that helps readers find the community that matches them best.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/NX4dI6T3EZ4' }],
  },
  // ---- UI / UX ----
  {
    id: 'book_09', category: 'UI/UX', color: '#9CC7DC',
    title: 'BMW X1 Infotainment', image: '/projects/bmw-x1.jpg',
    text: 'An in-car infotainment system redesign for a long, curved horizontal screen, focusing on intuitive navigation, media, safety, and vehicle information. It prioritizes accessibility for hard-of-hearing drivers through clear visual communication of critical alerts.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/OdyZh6FNrWw' }],
  },
  {
    id: 'book_10', category: 'UI/UX', color: '#5E9FC0',
    title: 'Asphalt Car Industry', image: '/projects/asphalt.jpg',
    text: 'A high-end automotive website showcasing iconic performance cars through immersive visuals, interactive 3D models, and dynamic animations, combining bold visual design with smooth interactions.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/uXHH0NuwJ1o' }],
  },
  {
    id: 'book_11', category: 'UI/UX', color: '#3F7FA8',
    title: 'Fino', image: '/projects/fino.jpg',
    text: 'A vibrant website for Fino, an Egyptian fast-food restaurant, focusing on an appetizing visual identity, easy menu browsing, and a simple, engaging user experience.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/o7AVRY2pyzg' }],
  },
  // ---- Game design ----
  {
    id: 'book_12', category: 'Game Design', color: '#F4D96B',
    title: 'Who is the Red Echo?', image: '/projects/red-echo.jpg',
    text: 'A noir mystery game set in a shadow-drenched city where you play as Lucas, a lone investigator tracking a classified file that should have stayed sealed.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/wFJUmBff81M' }],
  },
  {
    id: 'book_13', category: 'Game Design', color: '#EBB93E',
    title: 'Cursebound: Aswan', image: '/projects/cursebound.jpg',
    text: 'A mobile game where a young girl chosen by ancient magic must restore balance to Aswan by travelling across its sacred sites, solving temple puzzles, and rescuing disappearing animal guardians.',
    links: [{ label: 'Watch the recording', url: 'https://youtu.be/P-YhjNmm2DA' }],
  },
  {
    id: 'book_14', category: 'Game Design', color: '#F2B95A',
    title: 'Uprising Utensils', image: null,
    text: 'A Flappy Bird style game, reimagined as a cooking game.',
    links: [{ label: 'Watch the recording', url: 'https://youtube.com/shorts/4r_LSJ4rFrE?feature=share' }],
  },
];

// ---------- The 3 frames on the gallery wall ---------------------------------
// Each frame opens the same book as one of the projects above.
export const FRAMES = {
  frame_01: 'book_01', // Strawberry Car
  frame_02: 'book_06', // Edgar Allan Poe
  frame_03: 'book_12', // Who is the Red Echo?
};

// ---------- About / CV / Contact / Picks / Tip --------------------------------
// These open from the objects in the reading nook and on the counter.
// pages: [{ heading, text, links }]  (two pages = one open spread)
export const EXTRA_BOOKS = {
  nook_book: {
    label: 'About me',
    title: 'About Me',
    color: '#4E9A4B',
    pages: [
      {
        heading: `Hi, I'm ${NAME}`,
        text: 'I design digital things: 3D worlds, websites, app interfaces and games. I study Digital Design at the Egypt University of Informatics.',
      },
      {
        heading: 'What I use',
        text: 'Blender, Figma, React and Three.js, WordPress with Elementor, and Supabase. I like playful, hand-made looking work with strawberries and cats in it.',
      },
    ],
  },
  nook_cv: {
    label: 'My CV',
    title: 'Curriculum Vitae',
    color: '#9CC7DC',
    pages: [
      {
        heading: 'Education',
        text: 'Egypt University of Informatics, Digital Design. EDIT: add your years and any awards.',
      },
      {
        heading: 'Skills',
        text: '3D modeling (Blender), UI/UX (Figma), web design (WordPress, Elementor), front-end (React, Three.js), game design.',
        links: [{ label: 'LinkedIn', url: 'https://www.linkedin.com/' /* EDIT: your profile link */ }],
      },
    ],
  },
  counter_letter: {
    label: 'Say hello',
    title: 'Contact',
    color: '#D9404F',
    pages: [
      {
        heading: "Let's talk",
        text: 'I would love to hear about your project or just say hi. EDIT: write your email here.',
      },
      {
        heading: 'Find me online',
        text: 'My work and process live on these pages.',
        links: [
          { label: 'Behance', url: 'https://www.behance.net/' /* EDIT: your profile link */ },
          { label: 'LinkedIn', url: 'https://www.linkedin.com/' /* EDIT: your profile link */ },
        ],
      },
    ],
  },
  counter_basket: {
    label: 'My picks',
    title: 'My Picks',
    color: '#E8707B',
    pages: [
      {
        heading: 'Where to start',
        text: 'Short on time? Start with Strawberry Car, Edgar Allan Poe and Who is the Red Echo?. They are the three frames on the gallery wall.',
      },
      {
        heading: 'Why these three',
        text: 'One 3D piece, one web design and one game: together they show the range of what I do.',
      },
    ],
  },
  counter_tipjar: {
    label: 'Leave a tip',
    title: 'Thank You',
    color: '#F4D96B',
    pages: [
      {
        heading: 'Thanks for visiting',
        text: 'No coins needed. A kind word or a message is the best tip. EDIT: change this text if you like.',
      },
    ],
  },
};

// Build the final lookup used by the room:  object name -> { label, book }
// (book = what the flipbook shows)
export const ITEMS = {};

PROJECTS.forEach((p) => {
  ITEMS[p.id] = {
    label: `${p.title} · ${p.category}`,
    book: {
      title: p.title,
      color: p.color,
      pages: [
        // Page 1: the picture and the description
        { heading: p.title, image: p.image || undefined, alt: p.title, text: p.text },
        // Page 2: category and links
        {
          heading: p.category,
          text: p.links ? 'See it in action:' : `A ${p.category} project by ${NAME}.`,
          links: p.links,
        },
      ],
    },
  };
});

// Frames open the book of the project they show
Object.entries(FRAMES).forEach(([frame, bookId]) => {
  ITEMS[frame] = ITEMS[bookId];
});

Object.entries(EXTRA_BOOKS).forEach(([id, b]) => {
  ITEMS[id] = { label: b.label, book: { title: b.title, color: b.color, pages: b.pages } };
});

// Pictures that go inside the three frames
export const FRAME_PICTURES = {
  frame_01: '/projects/strawberry-car.jpg',
  frame_02: '/projects/edgar-allan-poe.jpg',
  frame_03: '/projects/red-echo.jpg',
};

