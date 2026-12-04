#!/usr/bin/env node
// Prints the chess-board grid HTML used on the Instagram post cards (Design canvas),
// built from the plies in index.html's OPENINGS[N], so the card's board always matches the tracker.
// Usage: node tools/card-board.js <game> [plies=all] [cell=56]
//   cell 56 → 448px board (opening cards), cell 60 → 480px board (result cards).
// Last move is outlined in red. Prints the HTML, then a line "<!-- after: <SAN> -->" on stderr.
const fs = require("fs");
const path = require("path");

//    or: node tools/card-board.js --fen "<FEN>" [cell=60] [highlight squares, e.g. f3,c6] [label]
//   draws any position (e.g. a key moment or the final position) from a FEN a source reports.
const argv = process.argv.slice(2);
if (argv[0] === "--fen") {
  const [, fen, cellF, hlF, labelF] = argv;
  const rows = fen.split(" ")[0].split("/");
  if (rows.length !== 8) throw new Error("bad FEN");
  const brd = {};
  rows.forEach((row, ri) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { brd["abcdefgh"[f] + (8 - ri)] = (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase(); f++; } } if (f !== 8) throw new Error("bad FEN rank " + (8 - ri)); });
  process.stdout.write(render(brd, (hlF || "").split(",").filter(Boolean), +(cellF || 60), labelF || "the key moment") + "\n");
  process.exit(0);
}
const [game, plyArg, cellArg] = argv;
if (!game) { console.error("usage: node tools/card-board.js <game> [plies] [cell] | --fen <FEN> [cell] [hl] [label]"); process.exit(1); }
const src = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const start = src.indexOf("const OPENINGS = {");
if (start < 0) throw new Error("OPENINGS not found");
let i = src.indexOf("{", start), depth = 0, q = null;
for (; i < src.length; i++) {
  const c = src[i];
  if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
  if (c === '"' || c === "'" || c === "`") q = c;
  else if (c === "{") depth++;
  else if (c === "}" && --depth === 0) break;
}
const OPENINGS = new Function("return " + src.slice(src.indexOf("{", start), i + 1))();
const entry = OPENINGS[game];
if (!entry) throw new Error("No OPENINGS entry for game " + game);
const plies = entry.plies.slice(0, plyArg && plyArg !== "all" ? +plyArg : entry.plies.length);

// board[sq] = "wK" etc.
const files = "abcdefgh", board = {};
const back = "RNBQKBNR";
for (let f = 0; f < 8; f++) {
  board[files[f] + "1"] = "w" + back[f]; board[files[f] + "2"] = "wP";
  board[files[f] + "7"] = "bP"; board[files[f] + "8"] = "b" + back[f];
}
let last = null;
plies.forEach((p, n) => {
  const [san, from, to, , rook] = p;
  const pc = board[from];
  if (!pc) throw new Error(`Ply ${n + 1} (${san}): no piece on ${from}`);
  if (pc[1] === "P" && from[0] !== to[0] && !board[to]) delete board[to[0] + from[1]]; // en passant
  delete board[from];
  board[to] = pc;
  const promo = /=([QRBN])/.exec(san);
  if (promo) board[to] = pc[0] + promo[1];
  if (rook) { board[rook[1]] = board[rook[0]]; delete board[rook[0]]; }
  last = [from, to, san, n];
});

const moveNo = last ? Math.floor(last[3] / 2) + 1 + (last[3] % 2 ? "..." : ".") + last[2] : "start";
process.stdout.write(render(board, last ? [last[0], last[1]] : [], +(cellArg || 56), moveNo) + "\n");
console.error(`<!-- after: ${moveNo} -->`);

function render(board, hlSquares, cell, label) {
const font = cell === 60 ? 46 : Math.round(cell * 0.77);
const glyph = { K: 9818, Q: 9819, R: 9820, B: 9821, N: 9822, P: 9823 };
const pieceStyle = {
  b: "color: #0B1B3F; text-shadow: 0 0 2px rgba(255,255,255,.7)",
  w: "color: #FFFFFF; text-shadow: 0 0 2px #0B1B3F, 0 0 3px #0B1B3F, 0 2px 0 #0B1B3F",
};
let cells = "";
for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
  const sq = "abcdefgh"[f] + (r + 1);
  const bg = (f + r) % 2 ? "#3B67B8" : "#F3DDA0";
  const hl = hlSquares.includes(sq) ? "; box-shadow: inset 0 0 0 4px #FF5A5A" : "";
  const pc = board[sq];
  const span = pc ? `<span style="font-family: 'Segoe UI Symbol', 'DejaVu Sans', 'Noto Sans Symbols 2', serif; font-size: ${font}px; line-height: 1; ${pieceStyle[pc[0]]}">&#${glyph[pc[1]]};&#65038;</span>` : "";
  cells += `<div style="background: ${bg}; display: flex; align-items: center; justify-content: center${hl}">${span}</div>`;
}
const size = cell * 8;
return `<div style="width: ${size}px; height: ${size}px; display: grid; grid-template-columns: repeat(8, ${cell}px); grid-template-rows: repeat(8, ${cell}px); border-radius: 12px; overflow: hidden; border: 3px solid rgba(242,193,78,.7); box-shadow: 0 16px 40px rgba(0,0,0,.45); flex: none" role="img" aria-label="Chess position after ${label}">${cells}</div>`;
}
