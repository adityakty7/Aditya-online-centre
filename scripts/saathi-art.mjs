import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
await mkdir('public/saathi', { recursive: true });
const cards = {
  welcome: [
    'AOC Saathi',
    'How can we help?',
    'M-64 -36 Q-64 -59 -41 -59 H41 Q64 -59 64 -36 V19 Q64 40 41 40 H-10 L-42 65 V40 Q-64 40 -64 19 Z M-30 -10h1 M0 -10h1 M30 -10h1',
  ],
  guide: [
    'Photo guide',
    'All 4 corners  /  No glare',
    'M-70 -35v-30h30 M40 -65h30v30 M70 35v30h-30 M-40 65h-30v-30 M-32 -44h64v88h-64z M-13 -16h26 M-13 3h26 M-13 22h12',
  ],
  order: [
    'Order desk',
    'Track every step',
    'M-40 -48h90 M-40 0h90 M-40 48h90 M-72 -48h1 M-72 0h1 M-72 48h1',
  ],
  service: [
    'Your service',
    'Fees  /  Documents  /  Next steps',
    'M-60 -41h45l15 15h61v78h-121z M-34 1h67 M-34 24h33',
  ],
  paid: [
    'Payment verified',
    'Your bill is ready',
    'M-41 -64h82v128l-20 -14 -21 14 -21 -14 -20 14z M-18 -13l14 16 24 -30',
  ],
  complete: [
    'Work complete',
    'Thank you for choosing us',
    'M-64 0a64 64 0 1 0 128 0a64 64 0 1 0 -128 0 M-29 0l21 23 40 -47',
  ],
  refer: [
    'Invite a friend',
    'Share your referral link',
    'M-56 0L32 -49 M-56 0L32 49 M-76 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0 M29 -51a15 15 0 1 0 30 0a15 15 0 1 0 -30 0 M29 51a15 15 0 1 0 30 0a15 15 0 1 0 -30 0',
  ],
};
for (const [slug, [title, sub, path]] of Object.entries(cards)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs>
 <radialGradient id="bg" cx="80%" cy="51%" r="70%"><stop stop-color="#543144"/><stop offset=".65" stop-color="#141d34"/><stop offset="1" stop-color="#0c1427"/></radialGradient>
 <linearGradient id="sun" x2=".85" y2="1"><stop stop-color="#ffe1af"/><stop offset=".6" stop-color="#ff965a"/><stop offset="1" stop-color="#ff6434"/></linearGradient></defs>
 <rect width="1200" height="630" fill="url(#bg)"/>
 <g transform="translate(950,310)">${[-40, 20, 80].map((a) => `<ellipse rx="302" ry="144" transform="rotate(${a})" stroke="#efaa85" opacity=".34" fill="none" stroke-width="2"/>`).join('')}
 <circle cx="-173" cy="-149" r="8" fill="#ffb577"/><circle cx="161" cy="149" r="6" fill="#ffb577"/>
 <g transform="rotate(-10)"><rect x="-116" y="-103" width="232" height="232" rx="66" fill="#b14a2e"/><rect x="-116" y="-116" width="232" height="232" rx="66" fill="url(#sun)"/>
 <path d="${path}" fill="none" stroke="#121b31" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></g></g>
 <g font-family="DejaVu Sans" fill="#fff4dc"><text x="66" y="101" font-size="28" letter-spacing="4" font-weight="bold" fill="#ffa26c">ADITYA ONLINE CENTRE</text>
 <text x="60" y="324" font-size="${title.length > 12 ? 70 : 89}" font-weight="bold" letter-spacing="-3">${title}</text>
 <text x="67" y="398" font-size="34">${sub}</text>
 <path d="M68 538h60" stroke="#ff965a" stroke-width="5"/><text x="150" y="546" font-size="23" fill="#b5c0d8" letter-spacing="3">KATEYA · BIHAR</text></g></svg>`;
  await sharp(Buffer.from(svg))
    .jpeg({ quality: 87, mozjpeg: true })
    .toFile('public/saathi/' + slug + '.jpg');
}
