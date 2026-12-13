// Small hand-drawn icons for the bottom buttons, as inline SVG (vector
// drawings written as text, so no image files). Drawn on a 24x24 grid with
// lines in "currentColor", which means: the button's text colour.

const svg = (body) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
     stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// A line across the icon, for "switched off".
const slash = '<path d="M4 4 L20 20" stroke-width="2.2"/>';

// Eighth note (music): a filled oval head, a stem and one flag.
const note = '<ellipse cx="8.5" cy="17.5" rx="3.6" ry="2.7" transform="rotate(-20 8.5 17.5)" fill="currentColor"/>' +
  '<path d="M11.8 16.5 V3.5 C13 6.5 17.5 7.5 17.5 12"/>';

export const ICONS = {
  // Hunting horn (sound effects): mouthpiece left, wide bell right, a strap.
  horn: svg('<path d="M3 11 Q11 11 16 6 L20 4.5 V19.5 L16 18 Q11 13 3 13 Z" fill="currentColor" fill-opacity="0.25"/><path d="M7 13 Q10 18.5 15 17.5"/>'),
  hornOff: svg('<path d="M3 11 Q11 11 16 6 L20 4.5 V19.5 L16 18 Q11 13 3 13 Z" opacity="0.6"/>' + slash),
  // Music: an eighth note.
  note: svg(note),
  noteOff: svg('<g opacity="0.6">' + note + '</g>' + slash),
  // Hourglass (pause): sand running down while the game runs...
  hourglass: svg('<path d="M6 3 H18 M6 21 H18"/><path d="M7.5 3 C7.5 9 12 10 12 12 C12 14 7.5 15 7.5 21 M16.5 3 C16.5 9 12 10 12 12 C12 14 16.5 15 16.5 21"/><path d="M9.5 19.5 Q12 16.5 14.5 19.5 Z" fill="currentColor" stroke="none"/>'),
  // ...and a play arrow while paused (tap to carry on).
  play: svg('<path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/>'),
  // Restart: an arrow curling back on itself.
  restart: svg('<path d="M19 12 A7 7 0 1 1 15.5 6"/><path d="M15 2.5 L16 6.5 L12 7.5"/>'),
};
