// Pure game logic. Cards are seeded by their 4-digit code, so the caller can rebuild any card to check it.
function rng(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(a, r) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const COLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

// Standard 90-ball card: 3 rows x 9 columns, 5 numbers per row, every column used, column c holds c0..c9 (1-9, 80-90).
function genCard(code) {
  const r = rng(Number(code) * 2654435761);
  let rows;
  do rows = [0, 1, 2].map(() => shuffle(COLS.slice(), r).slice(0, 5));
  while (!COLS.every(c => rows.some(row => row.includes(c))));
  const grid = [0, 1, 2].map(() => Array(9).fill(0));
  for (const c of COLS) {
    const who = [0, 1, 2].filter(i => rows[i].includes(c));
    const lo = c ? c * 10 : 1, hi = c === 8 ? 90 : c * 10 + 9;
    const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const nums = shuffle(pool, r).slice(0, who.length).sort((a, b) => a - b);
    who.forEach((row, i) => (grid[row][c] = nums[i]));
  }
  return grid;
}

// How many rows have all their numbers covered by has(n).
function fullRows(grid, has) {
  return grid.filter(row => row.every(n => !n || has(n))).length;
}

const STAGES = ['', '1. ÇİNKO', '2. ÇİNKO', 'TOMBALA'];
