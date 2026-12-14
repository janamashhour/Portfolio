// src/components/book.jsx
// ---------------------------------------------------------------------------
// A flipbook: you turn pages like a real book instead of scrolling.
//
// How to use it (home.jsx already does this):
//   <Book title="Pink Book" color="#E8A0B4" pages={[...]} onClose={() => ...} />
//
// Each item in "pages" looks like:  { heading: 'Overview', text: '...', image: '/pic.jpg' }
// (heading, text and image are all optional)
//
// How it works in plain English:
//   The book is a stack of "leaves" (sheets of paper). Every leaf has a FRONT
//   and a BACK. Turning a page = rotating a leaf 180 degrees around the spine.
//   CSS does the 3D animation for us.
// ---------------------------------------------------------------------------

import { useEffect, useState } from 'react';
import './book.css';

// One side of a leaf: a cover, a normal page, or the back cover.
function Face({ face, side, color }) {
  const isCover = face.kind === 'cover' || face.kind === 'back';
  return (
    <div
      className={`face ${side}${isCover ? ' hard' : ''}`}
      style={isCover ? { backgroundColor: color } : undefined}
    >
      {face.kind === 'cover' && <h1 className="cover-title">{face.heading}</h1>}

      {face.kind === 'page' && (
        <>
          {face.heading && <h2>{face.heading}</h2>}
          {face.image && <img src={face.image} alt={face.alt || ''} />}
          {face.text && <p>{face.text}</p>}
          {/* Optional clickable links: links: [{ label: 'Watch the video', url: 'https://...' }] */}
          {face.links && (
            <div className="links">
              {face.links.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()} /* do not turn the page when clicking a link */
                >
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </>
      )}

      {face.kind === 'back' && <p className="end">The end</p>}
    </div>
  );
}

export default function Book({ title, color, pages, onClose }) {
  // Pages come in pairs (left + right), so add one blank page if the count is odd.
  const inner = [...pages];
  if (inner.length % 2 === 1) inner.push({ heading: '', text: '' });

  // Every side of paper in order: front cover, the pages, back cover.
  const faces = [
    { kind: 'cover', heading: title },
    ...inner.map((p) => ({ kind: 'page', ...p })),
    { kind: 'back' },
  ];
  const leaves = faces.length / 2; // each leaf has 2 sides

  // "flipped" = how many leaves have been turned over to the left side.
  const [flipped, setFlipped] = useState(0);

  const goNext = () => setFlipped((f) => Math.min(leaves, f + 1));
  const goPrev = () => setFlipped((f) => Math.max(0, f - 1));

  // Keyboard: arrow keys turn pages, Escape closes the book.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaves, onClose]);

  // A closed book only shows one half, so slide it to stay centered on screen.
  const stageClass =
    flipped === 0 ? 'book-stage shift-left' : flipped === leaves ? 'book-stage shift-right' : 'book-stage';

  return (
    // Clicking the dark area around the book closes it.
    <div className="book-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button className="book-close" onClick={onClose} aria-label="Close book">
        ×
      </button>

      <div className={stageClass}>
        <div className="book">
          {Array.from({ length: leaves }, (_, k) => {
            const isFlipped = k < flipped;
            return (
              <div
                key={k}
                className={`leaf${isFlipped ? ' flipped' : ''}`}
                // Stacking order: turned leaves pile up on the left, the rest on the right.
                style={{ zIndex: isFlipped ? k : leaves - k }}
                // Click a leaf to turn it (or turn it back).
                onClick={() => setFlipped(isFlipped ? k : k + 1)}
              >
                <Face face={faces[2 * k]} side="front" color={color} />
                <Face face={faces[2 * k + 1]} side="back" color={color} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="book-controls">
        <button onClick={goPrev} disabled={flipped === 0} aria-label="Previous page">
          ‹
        </button>
        <span>
          {flipped} / {leaves}
        </span>
        <button onClick={goNext} disabled={flipped === leaves} aria-label="Next page">
          ›
        </button>
      </div>
    </div>
  );
}