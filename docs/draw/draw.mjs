// Copyright (c) 2026 Janat Yasser. All rights reserved.
/*
 * Draws the pictures of the README (docs/pictures/*.svg), each for wide screens and for phones.
 *
 *     cd docs/draw && npm install && node draw.mjs
 *
 * The network and the bit counts come from the app's own models (models/network.js and models/huffman.js).
 */
import { createRequire } from 'module';
import { Picture, font, g, rect, circle, path, line, width, n } from './kit.mjs';

const app = createRequire(import.meta.url);
const { getTopology } = app('../../models/network.js');
const { compress } = app('../../models/huffman.js');

font('h', 'ibm-plex-sans-condensed', 700);
font('b', 'ibm-plex-sans', 600);
font('t', 'ibm-plex-sans', 500);
font('m', 'ibm-plex-mono', 600);

const BLUE = '#2536ea',
  DEEP = '#10186e',
  PALE = '#8d99ff',
  YELLOW = '#ffd23a',
  PINK = '#ff5d8f',
  WHITE = '#ffffff',
  INK = '#14143a';

// ---------- go on, break it ----------

/** Cheapest way from one node to another, skipping cut cables. */
function route(topo, from, to, cut = []) {
  const cost = Object.fromEntries(topo.nodes.map((v) => [v.id, Infinity])),
    prev = {},
    open = new Set(Object.keys(cost));
  cost[from] = 0;
  while (open.size) {
    const u = [...open].reduce((a, b) => (cost[b] < cost[a] ? b : a));
    open.delete(u);
    for (const e of topo.edges) {
      if (cut.includes(e) || (e.from !== u && e.to !== u)) continue;
      const v = e.from === u ? e.to : e.from;
      if (cost[u] + e.weight < cost[v]) [cost[v], prev[v]] = [cost[u] + e.weight, u];
    }
  }
  const way = [to];
  while (way[0] !== from) way.unshift(prev[way[0]]);
  return way;
}

function hero(phone) {
  const topo = getTopology('mesh'),
    cut = topo.edges.find((e) => e.from === 'R1' && e.to === 'R4');
  const before = route(topo, 'A', 'S'),
    after = ['A', ...route(topo, before[1], 'S', [cut])]; // the packet is already at the first router when it finds out
  const [w, h] = phone ? [640, 1050] : [880, 520];
  const p = new Picture(phone ? 'hero-phone' : 'hero', w, h, {
    bg: BLUE,
    radius: phone ? 34 : 26,
    title: `Go on, break it. A small network of routers joined by thick cables. A packet is on its way from A to the server S when a pair of scissors cuts the cable between two routers. The cable falls apart, and the packet takes another way: ${after.join(', ')}. Systems Playground: three real systems, and how to break each one.`,
  });
  const [kx, ky, ox, oy] = phone ? [0.895, 1.3, 76, 492] : [0.66, 1.13, 458, 100],
    at = Object.fromEntries(topo.nodes.map((v) => [v.id, [ox + (v.x - 100) * kx, oy + (v.y - 130) * ky]]));
  const T = phone ? 13 : 10,
    body = [],
    key = (a, b) => [a, b].sort().join('-'),
    on = (way) => new Set(way.slice(1).map((v, i) => key(way[i], v))),
    first = on(before),
    second = on(after);
  body.push(p.text('Systems Playground', phone ? 43 : 41, phone ? 72 : 60, phone ? 27 : 18, 'b', WHITE));
  body.push(
    phone
      ? p.lines(['Go on,', 'break it.'], 38, 208, 158, 'h', WHITE, 140, { ls: -0.02 })
      : p.lines(['Go on,', 'break it.'], 37, 206, 110, 'h', WHITE, 102, { ls: -0.02 }),
  );
  body.push(
    p.lines(
      ['Three real systems,', 'running in your browser.'],
      phone ? 43 : 41,
      phone ? 958 : 374,
      phone ? 29 : 22,
      't',
      WHITE,
      phone ? 39 : 30,
    ),
  );
  // cables: a plain one, and a lit one on top while it is on the way
  const seg = (a, b, c, o) => line(`M${at[a].map(n).join(' ')}L${at[b].map(n).join(' ')}`, c, T, o);
  for (const e of topo.edges) {
    const k = key(e.from, e.to);
    if (e === cut) continue;
    body.push(seg(e.from, e.to, DEEP, { strokeWidth: T + 6 }), seg(e.from, e.to, PALE));
    if (first.has(k) && second.has(k)) body.push(seg(e.from, e.to, YELLOW));
    else if (second.has(k)) body.push(seg(e.from, e.to, YELLOW, { class: 'new' }));
  }
  // the cable that gets cut: two halves, each hanging from its own end
  const [ax, ay] = at.R1,
    [bx, by] = at.R4,
    len = Math.hypot(bx - ax, by - ay),
    tilt = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI,
    half = len / 2;
  const piece = (cls, x, y, turn, l) =>
    g(
      g(
        line(`M0 0H${n(l)}`, DEEP, T + 6, { strokeLinecap: 'butt' }) +
          line(`M0 0H${n(l)}`, PINK, T, { strokeLinecap: 'butt' }) +
          [-1, 0, 1]
            .map((i) => line(`M${n(l - 1)} ${n(i * T * 0.28)}l${n(T * 0.9)} ${n(i * T * 0.36)}`, YELLOW, T * 0.17))
            .join(''),
        { class: cls },
      ),
      { transform: `translate(${n(x)} ${n(y)}) rotate(${n(turn)})` },
    );
  const drop = phone ? 34 : 38;
  body.push(
    piece('left', ax, ay, tilt + drop, half - T * 0.2),
    piece('right', bx, by, tilt + 180 - drop * 1.25, half - T * 0.2),
  );
  // boxes
  const W = phone ? 82 : 62,
    H = phone ? 60 : 44,
    f = phone ? 27 : 19;
  for (const v of topo.nodes) {
    const [x, y] = at[v.id];
    if (v.type === 'router')
      body.push(
        rect(x - W / 2, y - H / 2, W, H, WHITE, { rx: 9 }),
        p.text(v.id, x, y + f * 0.22, f, 'b', INK, { anchor: 'middle' }),
        [0, 1, 2].map((i) => circle(x + (i - 1) * f * 0.42, y + H * 0.33, f * 0.1, i ? PALE : '#2fbf71')).join(''),
      );
    else if (v.type === 'server')
      body.push(
        rect(x - W * 0.46, y - H * 0.78, W * 0.92, H * 1.56, YELLOW, { rx: 9 }),
        p.text(v.id, x, y + f * 0.36, f * 1.15, 'b', INK, { anchor: 'middle' }),
        line(
          `M${n(x - W * 0.26)} ${n(y - H * 0.5)}H${n(x + W * 0.26)}M${n(x - W * 0.26)} ${n(y + H * 0.54)}H${n(x + W * 0.26)}`,
          INK,
          f * 0.12,
        ),
      );
    else
      body.push(
        circle(x, y, H * 0.62, v.id === 'A' ? YELLOW : WHITE),
        p.text(v.id, x, y + f * 0.36, f * 1.05, 'b', INK, { anchor: 'middle' }),
      );
  }
  // scissors at the cut
  const cx = (ax + bx) / 2,
    cy = (ay + by) / 2,
    z = phone ? 1.42 : 1.08;
  const blade = (s) =>
    g(
      path(
        `M-5 ${6 * s}C-3 ${-2 * s} 20 ${-12 * s} 62 ${-15 * s}C66 ${-15 * s} 67 ${-11 * s} 64 ${-9 * s}L4 ${9 * s}Z`,
        '#dfe3ff',
      ) +
        path(`M2 ${2 * s}C-14 ${4 * s} -22 ${10 * s} -30 ${16 * s}`, 'none', {
          stroke: YELLOW,
          strokeWidth: 9,
          strokeLinecap: 'round',
        }) +
        `<ellipse cx="-44" cy="${22 * s}" rx="17" ry="13" fill="none" stroke="${YELLOW}" stroke-width="8.5"/>`,
      { class: s > 0 ? 'up' : 'down' },
    );
  body.push(
    g(g([blade(1), blade(-1), circle(0, 0, 4.6, INK)], { class: 'cutter' }), {
      transform: `translate(${n(cx + 22 * z)} ${n(cy - 44 * z)}) rotate(${phone ? 112 : 114}) scale(${z})`,
    }),
  );
  // the packet
  const pk = phone ? 21 : 16,
    [sx, sy] = at.S,
    stops = after.map((v) => at[v]),
    endAt = [sx - (phone ? 0 : 0), sy - H * 0.78 - pk - 5];
  body.push(
    g(
      g(
        rect(-pk, -pk * 0.72, 2 * pk, pk * 1.44, WHITE, { rx: 4, stroke: INK, strokeWidth: 2.6 }) +
          line(`M${-pk + 2} ${n(-pk * 0.6)}L0 ${n(pk * 0.18)}L${pk - 2} ${n(-pk * 0.6)}`, INK, 2.6),
        { class: 'packet' },
      ),
      { transform: `translate(${endAt.map(n).join(' ')})` },
    ),
  );
  const go = (q) => `transform:translate(${n(q[0] - endAt[0])}px,${n(q[1] - endAt[1])}px)`,
    times = [58, 66, 74, 82, 89];
  p.css =
    `.packet{animation:packet 14s ease-in-out infinite}@keyframes packet{0%,42%{transform:none;opacity:1}44%{transform:none;opacity:0}44.1%{${go(stops[0])};opacity:0}47%{${go(stops[0])};opacity:1}50%{${go(stops[0])}}${stops
      .slice(1)
      .map((q, i) => `${times[i]}%{${go(q)}}${i < 3 ? `${times[i] + (i ? 1 : 3)}%{${go(q)}}` : ''}`)
      .join('')}92%,100%{transform:none;opacity:1}}` +
    `.new{animation:new 14s linear infinite}@keyframes new{0%,42%{opacity:1}44%,59%{opacity:0}61%,100%{opacity:1}}` +
    `.left{animation:left 14s cubic-bezier(.3,1.5,.6,1) infinite}@keyframes left{0%,42%{transform:none}44%,55%{transform:rotate(${-drop}deg)}60%,100%{transform:none}}` +
    `.right{animation:right 14s cubic-bezier(.3,1.5,.6,1) infinite}@keyframes right{0%,42%{transform:none}44%,55%{transform:rotate(${n(drop * 1.25)}deg)}60%,100%{transform:none}}` +
    `.up{animation:up 14s ease-in-out infinite}@keyframes up{0%,51%{transform:none}53%{transform:rotate(9deg)}55%{transform:rotate(-13deg)}59%,100%{transform:none}}.down{animation:down 14s ease-in-out infinite}@keyframes down{0%,51%{transform:none}53%{transform:rotate(-9deg)}55%{transform:rotate(13deg)}59%,100%{transform:none}}`;
  p.save(body);
}

// ---------- squeeze it ----------

function squeeze(phone) {
  const texts = [
    ['aaaaaaaabbbbcc', 'aaaaaaaabbbbcc'],
    [
      'the quick brown fox jumps over the lazy dog',
      phone ? 'the quick brown fox jumps over …' : 'the quick brown fox jumps over the lazy dog',
    ],
    ['abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!?', '64 characters, all different'],
  ];
  const [w, h] = phone ? [640, 1036] : [880, 616],
    all = texts.map(([t]) => compress(t));
  const p = new Picture(phone ? 'squeeze-phone' : 'squeeze', w, h, {
    bg: YELLOW,
    radius: phone ? 34 : 26,
    title: `Squeeze it. Three texts drawn as blocks of small squares. Each column is one character and starts as eight bits. Dark squares are the bits that are left after compressing. ${texts.map(([, label], i) => `${label}: from ${all[i].originalBits} bits to ${all[i].compressedBits}, ${Math.round(all[i].ratio)} percent smaller`).join('. ')}.`,
  });
  const body = [],
    m = phone ? 42 : 40,
    cell = phone ? 8.65 : 9.7,
    gap = phone ? 1.3 : 1.5;
  body.push(p.text('Squeeze it.', m - 2, phone ? 132 : 108, phone ? 118 : 98, 'h', INK, { ls: -0.02 }));
  body.push(
    phone
      ? p.lines(
          ['Every column is a character of 8 bits.', 'The dark squares are what is left.'],
          m,
          190,
          28,
          't',
          INK,
          38,
        )
      : p.text(
          'Every column is a character of 8 bits. The dark squares are what is left of it.',
          m + 2,
          148,
          20,
          't',
          INK,
        ),
  );
  p.css = `.gone{animation:gone 12s ease-in-out infinite}@keyframes gone{0%,40%{opacity:.17}44%,54%{opacity:1}66%,100%{opacity:.17}}`;
  texts.forEach(([text, label], i) => {
    const r = all[i],
      y = phone ? 312 + i * 258 : 214 + i * 134,
      kept = [],
      gone = [];
    [...text].forEach((ch, c) => {
      for (let b = 0; b < 8; b++)
        (b < r.codes[ch].length ? kept : gone).push(
          `M${n(m + c * cell)} ${n(y + (7 - b) * cell)}h${n(cell - gap)}v${n(cell - gap)}h${n(gap - cell)}z`,
        );
    });
    body.push(
      p.text(label, m, y - (phone ? 17 : 12), phone ? 25 : 16.5, 'm', INK),
      path(gone.join(''), INK, { class: 'gone', opacity: 0.17 }),
      path(kept.join(''), INK),
    );
    const pct = `${Math.round(r.ratio)}%`;
    if (phone)
      body.push(
        p.text(pct, m, y + 8 * cell + 62, 62, 'h', INK, { ls: -0.02 }),
        p.text(
          `smaller: ${r.originalBits} bits, now ${r.compressedBits}`,
          m + width(pct, 62, 'h', -0.02) + 14,
          y + 8 * cell + 58,
          27,
          't',
          INK,
        ),
      );
    else
      body.push(
        p.text(pct, 700, y + 43, 58, 'h', INK, { ls: -0.02 }),
        p.lines(['smaller:', `${r.originalBits} bits, now ${r.compressedBits}`], 702, y + 65, 15.5, 't', INK, 20),
      );
  });
  p.save(body);
}

// ---------- one door, or all of them ----------

function doors(phone) {
  const keys = [
      'order:7',
      'cart:4',
      'user:1',
      'page:2',
      'order:3',
      'tag:9',
      'cart:1',
      'page:8',
      'order:9',
      'tag:2',
      'page:5',
      'user:2',
      'tag:4',
      'order:1',
      'cart:8',
      'page:3',
      'tag:6',
      'cart:2',
      'order:5',
      'page:9',
      'tag:1',
      'cart:6',
      'order:2',
      'page:6',
    ],
    names = { 'user:1': 'Alice', 'user:2': 'Bob' };
  const hits = keys.filter((k) => k.startsWith('user:')),
    [w, h] = phone ? [640, 1290] : [880, 560],
    cols = 6;
  const p = new Picture(phone ? 'doors-phone' : 'doors', w, h, {
    bg: PINK,
    radius: phone ? 34 : 26,
    title: `One door, or all of them. Two walls of ${keys.length} lockers, one for each stored key. GET user:1 opens a single door, because the key says which one. SCAN user: has to open all ${keys.length} doors to find the ${hits.length} that match, Alice and Bob.`,
  });
  const body = [],
    m = phone ? 42 : 40,
    cw = phone ? 92.6 : 63,
    ch = phone ? 92 : 68;
  body.push(
    phone
      ? p.lines(['One door, or', 'all of them.'], m - 2, 124, 102, 'h', INK, 98, { ls: -0.02 })
      : p.text('One door, or all of them.', m - 2, 108, 84, 'h', INK, { ls: -0.02 }),
  );
  const wall = (x, y, open, cls) =>
    keys
      .map((k, i) => {
        const cx = x + (i % cols) * cw,
          cy = y + Math.floor(i / cols) * ch,
          g0 = 4,
          iw = cw - g0,
          ih = ch - g0,
          hit = names[k] && (cls === 'one' ? k === 'user:1' : true),
          isOpen = open(k);
        const inside = rect(cx, cy, iw, ih, isOpen ? (hit ? YELLOW : '#8f1f49') : WHITE, { rx: 5 }),
          shut =
            rect(cx, cy, iw, ih, WHITE, { rx: 5 }) +
            circle(cx + iw - 11, cy + ih / 2, phone ? 4.6 : 3.4, INK) +
            line(
              `M${n(cx + 12)} ${n(cy + 13)}h${n(iw * 0.34)}M${n(cx + 12)} ${n(cy + 20)}h${n(iw * 0.34)}`,
              '#d9d6e6',
              2.6,
            );
        if (!isOpen) return shut;
        const leaf = path(
          `M${n(cx)} ${n(cy)}l${n(-iw * 0.2)} ${n(ih * 0.1)}v${n(ih * 0.96)}l${n(iw * 0.2)} ${n(-ih * 0.06)}z`,
          '#ffe3ec',
          { stroke: INK, strokeWidth: 1.4, strokeLinejoin: 'round' },
        );
        const what = hit
          ? p.text(names[k], cx + iw * 0.41, cy + ih / 2 + (phone ? 8 : 5.5), phone ? 24 : 15.5, 'b', INK, {
              anchor: 'middle',
            })
          : '';
        const late = `animation-delay:${cls === 'one' ? 0 : n(i * 0.09)}s`;
        return inside + what + g(leaf, { class: 'o', style: late }) + g(shut, { class: 'd', style: late });
      })
      .join('');
  p.css = `.d{opacity:0;animation:d 13s linear infinite}@keyframes d{0%,42%{opacity:0}44%,54%{opacity:1}55%,100%{opacity:0}}.o{animation:o 13s linear infinite}@keyframes o{0%,42%{opacity:1}44%,54%{opacity:0}55%,100%{opacity:1}}`;
  const show = (x, y, cmd, says, open, cls) => {
    body.push(
      rect(x, y, cols * cw - 4, phone ? 58 : 42, INK, { rx: 8 }),
      p.text(`$ ${cmd}`, x + (phone ? 20 : 15), y + (phone ? 38 : 27.5), phone ? 27 : 18, 'm', YELLOW),
    );
    body.push(
      wall(x, y + (phone ? 74 : 56), open, cls),
      p.text(says, x + 1, y + (phone ? 74 : 56) + 4 * ch + (phone ? 32 : 24), phone ? 27 : 18, 't', INK),
    );
  };
  if (phone) {
    show(m, 262, 'GET user:1', 'The key says which door it is.', (k) => k === 'user:1', 'one');
    show(m, 780, 'SCAN user:', `All ${keys.length} doors, to find ${hits.length}.`, () => true, 'all');
  } else {
    show(m, 150, 'GET user:1', 'The key says which door it is.', (k) => k === 'user:1', 'one');
    show(
      840 - cols * cw + 4,
      150,
      'SCAN user:',
      `All ${keys.length} doors, to find ${hits.length}.`,
      () => true,
      'all',
    );
  }
  p.save(body);
}

for (const phone of [false, true]) {
  hero(phone);
  squeeze(phone);
  doors(phone);
}
