// Small hand-drawn icons for the bottom buttons, as inline SVG (vector
// drawings written as text, so no image files). Drawn on a 24x24 grid with
// lines in "currentColor", which means: the button's text colour.

const svg = (body) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
     stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// A line across the icon, for "switched off".
const slash = '<path d="M4 4 L20 20" stroke-width="2.2"/>';

const luteBody = '<ellipse cx="9" cy="15" rx="6" ry="5.2" transform="rotate(-45 9 15)" fill="currentColor" fill-opacity="0.25"/>' +
  '<path d="M12.4 10.4 L18.2 4.6 L19.6 6 L13.8 11.8"/>';           // the neck
const luteRest = '<circle cx="9" cy="15" r="1.5"/>' +                  // sound hole
  '<path d="M18.9 5.3 L21.5 6.5" stroke-width="2.4"/>' +               // bent-back pegbox
  '<path d="M6.5 17.5 L18.9 5.3" stroke-width="0.8"/>';               // strings

export const ICONS = {
  // Hunting horn (sound effects): mouthpiece left, wide bell right, a strap.
  horn: svg('<path d="M3 11 Q11 11 16 6 L20 4.5 V19.5 L16 18 Q11 13 3 13 Z" fill="currentColor" fill-opacity="0.25"/><path d="M7 13 Q10 18.5 15 17.5"/>'),
  hornOff: svg('<path d="M3 11 Q11 11 16 6 L20 4.5 V19.5 L16 18 Q11 13 3 13 Z" opacity="0.6"/>' + slash),
  // Lute (music): pear-shaped body, sound hole, neck, bent-back pegbox, strings.
  lute: svg(luteBody + luteRest),
  luteOff: svg('<g opacity="0.6">' + luteBody + '</g>' + slash),
  // Hourglass (pause): sand running down while the game runs...
  hourglass: svg('<path d="M6 3 H18 M6 21 H18"/><path d="M7.5 3 C7.5 9 12 10 12 12 C12 14 7.5 15 7.5 21 M16.5 3 C16.5 9 12 10 12 12 C12 14 16.5 15 16.5 21"/><path d="M9.5 19.5 Q12 16.5 14.5 19.5 Z" fill="currentColor" stroke="none"/>'),
  // ...and a play arrow while paused (tap to carry on).
  play: svg('<path d="M8 5 L19 12 L8 19 Z" fill="currentColor"/>'),
  // Restart: an arrow curling back on itself.
  restart: svg('<path d="M19 12 A7 7 0 1 1 15.5 6"/><path d="M15 2.5 L16 6.5 L12 7.5"/>'),
};
