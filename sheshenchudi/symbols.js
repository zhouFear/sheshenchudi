const paths = {
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  coin: 'M3 6c0-4 15-4 15 0s-15 4-15 0v5c0 3 6 3 7 3M3 11v5c0 2 3 3 6 3M18 6v3m3 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0M14 14l2 2 2-2m-2 2v2',
  debt: 'M3 4v16h18M7 16v-4m5 4V9m5 7v-3M6 5l6-2 7 5m-4 0h4V4',
  heart: 'M12 21 3.5 12C-2 5 7 0 12 7c5-7 14-2 8.5 5Z',
  leaf: 'M3 21C7 14 12 10 16 8M6 17C0 5 16 7 20 2c2 13-3 20-14 15Z',
  shield: 'M12 2 3 6v6c0 4 4 8 9 10 5-2 9-6 9-10V6ZM8 12l3 3 5-6',
  star: 'm12 2 3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z',
  save: 'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',
  gear: 'M10 2h4l.8 2.7 2.1.9 2.5-1.1 2.1 3.6-2.1 1.9v3.7l2.1 2-2.1 3.6-2.6-1-2 .9L14 22h-4l-.8-2.8-2.1-.9-2.5 1-2.1-3.6 2.1-2V10L2.5 8.1l2.1-3.6 2.5 1.1 2.1-.9ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  tray: 'M2 14 6 4h12l4 10v6H2ZM2 14h6l2 3h4l2-3h6M8 9h8',
  next: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  close: 'M5 5l14 14M5 19 19 5',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  fast: 'm4 5 7 7-7 7M13 5l7 7-7 7',
  doc: 'M5 2h10l5 5v15H5ZM14 3v5h5M9 12h7m-7 4h5',
  flag: 'M5 22V3m0 1c6-5 9 4 16 0v10c-7 4-10-5-16 0',
  bank: 'M2 8l10-6 10 6ZM3 21h18M5 18h14M6 11v6m4-6v6m4-6v6m4-6v6',
  building: 'M2 21h20M4 21V10h16v11M2 10h20M4 7h16l-4-3H8zM8 13v5m4-5v5m4-5v5M12 4V1',
  town: 'M3 21V9l6-5 6 5v12M1 10l8-7 8 7M7 21v-7h4v7m5-12h4v12H2m15-8h1m-1 4h1',
  mail: 'M2 5h20v14H2ZM2 6l10 8L22 6M3 18l6-6m12 6-6-6',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  focus: 'M3 9V3h6M15 3h6v6m0 6v6h-6m-6 0H3v-6M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  people:
    'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 7m2 3c3 1 4 3 4 6',
  trend: 'M3 20h18M3 4v16M6 15l5-5 3 3 7-8m-6 0h6v6',
  wallet: 'M3 7V5l14-3v5M3 7h17v14H3ZM21 12h-7v5h7ZM16 14.5h.1',
  link: 'M10 7 8 5 2 11l6 6 4-4m2 4 2 2 6-6-6-6-4 4M8 16l5-5',
  book: 'M12 6C9 3 5 3 2 4v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2v15',
  pen: 'M3 21l1-5L17 3q1-1 3 1t1 3L8 20ZM14 6l4 4M4 16l4 4m4 1h9',
  chat: 'M4 4h16q2 0 2 2v10H11l-6 5v-5H2V6q0-2 2-2M7 9h10m-10 3h6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  target: 'M20 10a9 9 0 1 1-6-6M16 11a5 5 0 1 1-4-3M12 12l9-9m-5 5V4l4-2v3h3l-3 3Z',
  check: 'm4 12 5 5L20 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.1',
  bolt: 'm14 2-11 12h8l-1 8 11-13h-8Z',
  send: 'm2 10 20-7-7 19-4-9ZM11 13 22 3',
  folder: 'M2 6V4h8l3 3h9v13H2ZM2 10h20',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  pin: 'M12 22C10 19 4 13 4 9a8 8 0 1 1 16 0c0 4-6 10-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bell: 'M3 17h18l-2-3V9a7 7 0 1 0-14 0v5ZM10 20q2 3 4 0',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
}
function ico(k, n = 20) {
  return (
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  )
}
const emblem =
  '<svg viewBox="0 0 52 52" width="47" height="47" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="26" cy="26" r="23"/><circle fill="currentColor" stroke="none" cx="32" cy="14" r="4"/><path d="M4 26 16 13l12 13M7 27l15-9m7 7 9-6 9 9M5 30q21-11 42 0M6 34q20-12 40 0M9 36h8q9-11 18 0h8M14 40h24m-18 4h12M12 28v3m28-3v3m-14-7v3"/></svg>'
// 墨线山景，用于纸面县情栏。
const hills =
  '<svg viewBox="0 0 300 88" preserveAspectRatio="none" aria-hidden="true"><circle cx="224" cy="24" r="14" fill="#d6a66d"/><path fill="#cbd0b7" d="M0 80 50 46 86 63 134 32 153 40 182 11 193 15 200 28 212 30 229 49 250 44 273 20 300 27V88H0Z"/><path fill="#9cada0" d="M40 86 153 51 170 60 202 34 211 33 224 44 236 42 246 53 274 30 300 22V88Z"/><path fill="#6f9483" d="M95 88 180 66 218 62 238 68 273 45 300 52V88Z"/><path fill="#f1eada" d="M0 82 259 69 204 80 300 87H0"/><path stroke="#667d70" fill="none" d="M164 78h42m-86 6h70m49-52q5-4 9 0 2-5 6-4m-55-18q4-3 8 1 2-4 6-3"/>' +
  [148, 166, 185, 249, 267, 281]
    .map(
      (x, i) =>
        '<g transform="translate(' +
        x +
        ' ' +
        [71, 69, 73, 68, 62, 61][i] +
        ')"><path fill="#efe5ce" d="M-7 0v-9h16V0"/><path fill="#48645c" d="M-11-7l5-6H6l7 6ZM-6-2v-4h3v4Zm6 2v-6h4v6Z"/></g>',
    )
    .join('') +
  '</svg>'
