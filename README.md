<p align="center">
  <a href="https://janat-yasser.github.io/sysplay/">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/pictures/hero-phone.svg">
    <img src="docs/pictures/hero.svg" width="880" alt="Systems Playground. Go on, break it. A small network of routers joined by thick cables. A packet is on its way from A to the server S when a pair of scissors cuts the cable between two routers. The cable falls apart, and the packet takes another way: A, R1, R2, R4, S. Three real systems, running in your browser.">
  </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/Janat-Yasser/sysplay/actions/workflows/ci.yml"><img src="https://github.com/Janat-Yasser/sysplay/actions/workflows/ci.yml/badge.svg" alt="Tests"></a>
</p>

<p align="center">
  <a href="https://janat-yasser.github.io/sysplay/"><b>Play with it</b></a> &nbsp;&nbsp;
  <a href="#1-cut-a-cable">The network</a> &nbsp;&nbsp;
  <a href="#2-squeeze-a-text">The compressor</a> &nbsp;&nbsp;
  <a href="#3-search-a-store">The database</a> &nbsp;&nbsp;
  <a href="#run-it-yourself">Run it yourself</a>
</p>

A network, a compressor and a database, each small enough to understand and real enough to break. You learn what a system does by watching it work. You learn why it's built that way by breaking it.

## 1. Cut a cable

[![Packets cross a network of routers. A cable is cut, the packet on its way takes another route, and then ten packets are sent while one in four gets lost](docs/network.gif)](https://janat-yasser.github.io/sysplay/network/mesh/)

Every router knows the cheapest way to everywhere (Dijkstra's algorithm finds it). When you cut a cable, those ways are worked out again. A packet that's already travelling finds out at the next router, and turns off there. If no way is left, it's dropped.

> **Break it.** Open the [mesh network](https://janat-yasser.github.io/sysplay/network/mesh/), send a packet from A to the server, and click the cable between R1 and R4 while it's on its way. Then set the packet loss to 25% and send ten at once. Then try the *TTL 2 probe*, which gives up after two hops. That's the trick behind `traceroute`.

## 2. Squeeze a text

<p align="center">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/pictures/squeeze-phone.svg">
    <img src="docs/pictures/squeeze.svg" width="880" alt="Squeeze it. Every column is a character of 8 bits, and the dark squares are what is left of it. aaaaaaaabbbbcc: 82 percent smaller, 112 bits, now 20. The quick brown fox jumps over the lazy dog: 44 percent smaller, 344 bits, now 192. 64 characters, all different: 25 percent smaller, 512 bits, now 384.">
  </picture>
</p>

Normally every character takes 8 bits. Huffman's idea is to give the common ones short codes and the rare ones long codes. That works well when some characters are much more common than others. When all of them are equally common, there's nothing to gain from short codes. The last text only shrinks because 64 different characters fit into 6 bits.

> **Break it.** [Type your own text](https://janat-yasser.github.io/sysplay/compression/) and watch the tree being built, two smallest numbers at a time. Can you find a text it can't make smaller?

![The tree half built, with the waiting numbers in a row above it](docs/compression.png)

## 3. Search a store

<p align="center">
  <picture>
    <source media="(max-width: 640px)" srcset="docs/pictures/doors-phone.svg">
    <img src="docs/pictures/doors.svg" width="880" alt="One door, or all of them. Two walls of 24 lockers, one for each stored key. GET user:1 opens a single door: the key says which door it is. SCAN user: opens all 24 doors, to find 2.">
  </picture>
</p>

The database is a key-value store with a terminal: `PUT`, `GET`, `DELETE`, `SCAN`, `STATS`. Getting one key is quick, because the key itself says where to look. Finding all keys that start with `user:` is slow, because the store keeps no order and has to look at every single one. That's why real databases keep sorted indexes, such as B-trees.

> **Break it.** In the [terminal](https://janat-yasser.github.io/sysplay/database/), type `PUT user:1 Alice`, `PUT user:2 Bob` and `PUT order:9 tea`. Then `SCAN user:`.

![The terminal after a few commands, with the stored records and a log of every operation](docs/database.png)

## How real is it?

- **The network is simulated.** Routes, cuts, lost packets and hop limits follow the real rules, but nothing leaves the page.
- **The compressor does the real work, but only shows it.** You see the codes and the bits, and there's no compressed file to download.
- **The database is a toy.** It really stores your data, in one JSON file, and it reads and writes the whole file every time.

## Run it yourself

```bash
npm install
npm start               # http://localhost:3000
npm test                # 5 tests
npm run build:static    # the version on GitHub Pages, in dist/
```

<details>
<summary><b>How it runs without a server</b></summary>

<br>

The network, the compressor and the store are plain Node modules in `models/`. On your computer, Express renders the pages and calls them. GitHub Pages has no server, so `npm run build:static` renders every page with the real app, and then wraps the *same, unchanged* files for the browser:

- the store keeps its "file" in `localStorage`,
- the compressor renders the same template inside the page,
- your text goes into the address, so you can share a result.

You get the same bits online as from the server. The tests check that every text survives the round trip, and that no code is the start of another one.

</details>

<details>
<summary><b>The pictures on this page</b></summary>

<br>

`docs/draw/draw.mjs` draws them. The network is the app's own mesh network from `models/network.js`, and every square in the second picture was counted with `models/huffman.js`.

</details>

**Next:** a cache that forgets what it hasn't used for longest (LRU), an index so that `SCAN` gets fast, and a TCP handshake with a congestion window.

© 2026 Janat Yasser. All rights reserved. See [LICENSE](LICENSE).
