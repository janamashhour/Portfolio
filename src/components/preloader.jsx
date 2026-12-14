// src/components/preloader.jsx
// ---------------------------------------------------------------------------
// WHAT THIS FILE DOES (in plain English)
//   A simple loading screen: three little books bounce above the title while
//   the room loads in the background. When the room is ready (and the screen
//   has been up for at least MIN_SECONDS, so it never just flashes), the
//   whole screen fades away and you are in the room.
//
// HOW home.jsx USES IT (nothing to change there):
//   <Preloader roomReady={roomReady} onDone={() => setIntro(false)} />
//     roomReady : true once the room has loaded
//     onDone    : called when this screen is completely gone
// It is plain HTML + CSS. No 3D, so it shows up instantly.
// ---------------------------------------------------------------------------

import { useEffect, useRef, useState } from 'react';
import './preloader.css';

// ===================== SETTINGS YOU CAN CHANGE ============================
const MIN_SECONDS = 2.2;              // the shortest time the screen stays up
const TITLE = 'The Little Library';   // the text under the books
// ==========================================================================

export default function Preloader({ roomReady, onDone }) {
  const [timeUp, setTimeUp] = useState(false);     // has MIN_SECONDS passed?
  const [leaving, setLeaving] = useState(false);   // are we fading out?

  // Remember the latest onDone without restarting timers when it changes.
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // 1) Start the "at least this long" timer.
  useEffect(() => {
    const timer = setTimeout(() => setTimeUp(true), MIN_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, []);

  // 2) When both the time is up AND the room is ready, start fading out.
  useEffect(() => {
    if (timeUp && roomReady) setLeaving(true);
  }, [timeUp, roomReady]);

  // 3) After the fade finishes (0.8s in the CSS), remove this screen.
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => onDoneRef.current(), 850);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div className={`preloader${leaving ? ' leaving' : ''}`} role="status" aria-label="Loading">
      <div className="preloader-books" aria-hidden="true">
        <span className="pre-book pre-red" />
        <span className="pre-book pre-green" />
        <span className="pre-book pre-yellow" />
      </div>
      <h1 className="preloader-title">{TITLE}</h1>
      <div className="preloader-bar" aria-hidden="true">
        <div className="preloader-bar-fill" style={{ animationDuration: `${MIN_SECONDS}s` }} />
      </div>
    </div>
  );
}
