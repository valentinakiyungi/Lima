'use client';

import { useEffect } from 'react';
import type { WaveMode } from './WaveBackground';

// On phones and tablets the llama fits itself into the space under the card:
// the whole llama when there's room, just its head peeking up when space is tight, hidden when there's none.
// The sizes go into CSS variables (--llama-h, --llama-drop) that globals.css uses below 1024px.
function useFitBelowCard() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const main = document.querySelector('main');
      if (window.innerWidth >= 1024 || !main) {
        root.style.removeProperty('--llama-h');
        root.style.removeProperty('--llama-drop');
        return;
      }
      const free = window.innerHeight - main.getBoundingClientRect().bottom - 10;
      let h = 0;
      if (free >= 170) h = Math.min(free, 250); // whole llama
      else if (free >= 80) h = free * 1.55; // head, neck and scarf peeking up
      const drop = Math.max(0, h - free); // the part tucked below the screen edge
      root.style.setProperty('--llama-h', `${Math.round(h)}px`);
      root.style.setProperty('--llama-drop', `${Math.round(drop)}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(fit);
    };
    fit();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    const main = document.querySelector('main');
    const ro = main ? new ResizeObserver(schedule) : null;
    if (main) ro?.observe(main);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule);
      ro?.disconnect();
    };
  }, []);
}

// Lima's mascot: a friendly llama with headphones. It reacts to what Lima is doing
// (the animations live in globals.css under "Lima the llama").
// How many recent words the bubble shows; older ones scroll away (fewer on phones, see CSS).
const WORDS_SHOWN = 18;
const WORDS_SHOWN_PHONE = 8;

export default function LimaMascot({
  mode,
  speech,
  festive = false,
}: {
  mode: WaveMode;
  speech?: { words: string[]; index: number } | null;
  festive?: boolean;
}) {
  useFitBelowCard();
  const index = speech?.index ?? -1;
  const synced = !!speech && index >= 0;
  const from = Math.max(0, index - WORDS_SHOWN + 1);
  const phoneFrom = Math.max(0, index - WORDS_SHOWN_PHONE + 1);
  return (
    <>
      {/* The bubble sits in front of the page (the llama itself stays in the background). */}
      {speech && index >= 0 && (
        <div className="llama-bubble" aria-hidden="true">
          {from > 0 && <span className="llama-more">… </span>}
          {speech.words.slice(from, index + 1).map((w, i) => {
            const n = from + i;
            return (
              <span key={n} className={`${n === index ? 'llama-now' : ''}${n < phoneFrom ? ' llama-old' : ''}`}>
                {w}{' '}
              </span>
            );
          })}
        </div>
      )}
    <div className={`llama llama-${mode}${synced ? ' llama-synced' : ''}${festive ? ' llama-festive' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 220 280" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="llama-wool" cx="40%" cy="35%" r="75%">
            <stop offset="0" stopColor="#fffaf2" />
            <stop offset="1" stopColor="#ecdcc3" />
          </radialGradient>
          <radialGradient id="llama-snout" cx="45%" cy="40%" r="70%">
            <stop offset="0" stopColor="#fffdf8" />
            <stop offset="1" stopColor="#f3e6d2" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="118" cy="272" rx="78" ry="7" className="llama-shadow" />

        {/* Body */}
        <g className="llama-body">
          <path
            d="M48 236c-8-24 8-48 34-52 10-14 34-18 50-8 22-6 46 6 52 28 14 10 14 32 2 44-10 16-34 22-52 16-14 8-36 8-50-2-20 2-34-10-36-26z"
            fill="url(#llama-wool)" stroke="#d8c3a2" strokeWidth="2"
          />
          {/* Legs */}
          <rect x="72" y="244" width="16" height="28" rx="7" fill="#ecdcc3" stroke="#d8c3a2" strokeWidth="2" />
          <rect x="142" y="244" width="16" height="28" rx="7" fill="#ecdcc3" stroke="#d8c3a2" strokeWidth="2" />
          <rect x="74" y="264" width="12" height="8" rx="3" fill="#8b6b4a" />
          <rect x="144" y="264" width="12" height="8" rx="3" fill="#8b6b4a" />
        </g>

        {/* Neck */}
        <path d="M84 118c-2 30 0 60 6 80h40c4-24 4-52 0-80z" fill="url(#llama-wool)" stroke="#d8c3a2" strokeWidth="2" />

        {/* Scarf in Lima blue */}
        <g className="llama-scarf">
          <path d="M80 176c18 10 40 10 56 0l3 14c-20 10-42 10-62 0z" fill="#2563eb" />
          <path d="M120 186l14 30-12 4-10-30z" fill="#1d4ed8" />
          <path d="M84 180c16 7 34 7 50 0" stroke="#93c5fd" strokeWidth="2" fill="none" strokeLinecap="round" />
          {festive && (
            <g className="llama-bell">
              <circle cx="96" cy="191" r="6" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
              <path d="M92 192h8" stroke="#a16207" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="96" cy="194.5" r="1.3" fill="#a16207" />
            </g>
          )}
        </g>

        {/* Head (tilts as one group) */}
        <g className="llama-head">
          {/* Ears */}
          <g className="llama-ear llama-ear-l">
            <ellipse cx="80" cy="50" rx="10" ry="26" fill="url(#llama-wool)" stroke="#d8c3a2" strokeWidth="2" />
            <ellipse cx="80" cy="54" rx="5" ry="17" fill="#f5b8c4" />
          </g>
          <g className="llama-ear llama-ear-r">
            <ellipse cx="126" cy="48" rx="10" ry="26" fill="url(#llama-wool)" stroke="#d8c3a2" strokeWidth="2" />
            <ellipse cx="126" cy="52" rx="5" ry="17" fill="#f5b8c4" />
          </g>

          {/* Face */}
          <ellipse cx="103" cy="96" rx="38" ry="34" fill="url(#llama-wool)" stroke="#d8c3a2" strokeWidth="2" />
          {/* Fluffy tuft */}
          <circle cx="90" cy="66" r="10" fill="#fffaf2" />
          <circle cx="104" cy="61" r="11" fill="#fffaf2" />
          <circle cx="118" cy="67" r="9" fill="#fffaf2" />

          {/* Headphones */}
          <path d="M66 96c-2-30 16-50 37-50s39 20 37 50" fill="none" stroke="#1e3a8a" strokeWidth="7" strokeLinecap="round" />
          <path d="M66 96c-2-30 16-50 37-50s39 20 37 50" fill="none" stroke="#3b82f6" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="56" y="86" width="16" height="26" rx="7" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <rect x="134" y="86" width="16" height="26" rx="7" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          <circle cx="64" cy="99" r="3" fill="#93c5fd" className="llama-led" />

          {/* Santa hat for Christmas mode */}
          {festive && (
            <g className="llama-hat">
              <path d="M74 64C78 34 104 18 136 22c12 2 22 10 26 22-8-4-18-5-24-1-4 6-4 14-3 21z" fill="#dc2626" stroke="#991b1b" strokeWidth="2" strokeLinejoin="round" />
              <path d="M96 30c10-6 24-7 34-4" stroke="#f87171" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
              <rect x="68" y="56" width="72" height="15" rx="7.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" />
              <circle cx="163" cy="46" r="8.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="2" className="llama-pompom" />
            </g>
          )}

          {/* Eyes */}
          <g className="llama-eyes">
            <g className="llama-eye">
              <ellipse cx="89" cy="90" rx="5.5" ry="6.5" fill="#1f2937" />
              <circle cx="91" cy="87.5" r="1.8" fill="#fff" />
            </g>
            <g className="llama-eye">
              <ellipse cx="117" cy="90" rx="5.5" ry="6.5" fill="#1f2937" />
              <circle cx="119" cy="87.5" r="1.8" fill="#fff" />
            </g>
          </g>
          {/* Cheeks */}
          <circle cx="80" cy="104" r="5" fill="#f9a8b8" opacity="0.55" />
          <circle cx="127" cy="104" r="5" fill="#f9a8b8" opacity="0.55" />

          {/* Snout */}
          <ellipse cx="103" cy="112" rx="20" ry="15" fill="url(#llama-snout)" stroke="#e2d0b4" strokeWidth="1.5" />
          <ellipse cx="96" cy="106" rx="2.2" ry="1.6" fill="#6b4f36" />
          <ellipse cx="110" cy="106" rx="2.2" ry="1.6" fill="#6b4f36" />
          <path className="llama-smile" d="M95 116c5 4 11 4 16 0" fill="none" stroke="#6b4f36" strokeWidth="2" strokeLinecap="round" />
          <ellipse key={index} className="llama-mouth" cx="103" cy="118" rx="5" ry="4" fill="#7f1d1d" />
        </g>

        {/* Listening: sound arcs reaching the headphones */}
        <g className="llama-hear" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round">
          <path d="M34 86c-6 8-6 18 0 26" />
          <path d="M24 78c-11 13-11 29 0 42" />
          <path d="M14 70c-16 18-16 40 0 58" />
        </g>
        {/* Speaking: little arcs from the mouth */}
        <g className="llama-talk" fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round">
          <path d="M74 120c-5 4-5 10 0 14" />
          <path d="M64 114c-9 8-9 20 0 28" />
        </g>
        {/* Thinking: bubbles */}
        <g className="llama-think" fill="#a78bfa">
          <circle cx="152" cy="52" r="5" />
          <circle cx="166" cy="36" r="7" />
          <circle cx="186" cy="18" r="10" />
        </g>
      </svg>
    </div>
    </>
  );
}
