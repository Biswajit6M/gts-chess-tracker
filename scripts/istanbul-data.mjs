// Builds data/istanbul.json for the Istanbul (World Rapid & Blitz 2026) tab.
// Source: Lichess broadcast of the FIDE World Rapid & Blitz Championships 2026 (all boards, open API).
// Run: node scripts/istanbul-data.mjs <out-file>   (Node 18+, no packages)
import { writeFileSync, readFileSync, existsSync } from "node:fs";

const OUT = process.argv[2] || "data/istanbul.json";
const API = "https://lichess.org/api/broadcast/";
const UA = { "User-Agent": "gts-chess-tracker data job (GitHub Actions)" };
const GROUP_HINT = "wUgQa6Qd"; // a tour in the event's Lichess broadcast group

// Expected sections; ids are a fallback if the group lookup fails. Names are matched case-insensitively.
const SECTIONS = {
  "rapid-open":  { label: "Rapid · Open",  rounds: 13, match: [/rapid/i, /open/i], ko: null, ids: ["wUgQa6Qd", "TJVFnFcL"],
                   day: { 1: "2026-12-26", 6: "2026-12-27", 10: "2026-12-28" } },
  "rapid-women": { label: "Rapid · Women", rounds: 11, match: [/rapid/i, /women/i], ko: null, ids: ["ZgU5O7qM"],
                   day: { 1: "2026-12-26", 5: "2026-12-27", 9: "2026-12-28" } },
  "blitz-open":  { label: "Blitz · Open",  rounds: 19, match: [/blitz/i, /stage 1/i, /open/i], koMatch: [/blitz/i, /stage 2/i, /open/i], ids: ["6IfWO9Z4", "at3BwiaH"], koIds: ["PVuyLaQd"],
                   day: { 1: "2026-12-29", 14: "2026-12-30" } },
  "blitz-women": { label: "Blitz · Women", rounds: 15, match: [/blitz/i, /stage 1/i, /women/i], koMatch: [/blitz/i, /stage 2/i, /women/i], ids: ["rsPSCskS"], koIds: ["ohoeQnUv"],
                   day: { 1: "2026-12-29", 11: "2026-12-30" } }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path, kind = "json") {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(/^https:/.test(path) ? path : API + path, { headers: { ...UA, Accept: kind === "json" ? "application/json" : "application/x-chess-pgn" } });
    if (r.status === 429) { await sleep(60000); continue; }
    if (!r.ok) throw new Error(path + " -> HTTP " + r.status);
    await sleep(800); // be gentle
    return kind === "json" ? r.json() : r.text();
  }
  throw new Error(path + " -> rate limited");
}

// ---------- PGN ----------
function parsePgn(text) {
  const games = [];
  for (const chunk of text.split(/\n(?=\[Event )/)) {
    if (!chunk.trim()) continue;
    const tags = {};
    for (const m of chunk.matchAll(/^\[(\w+) "((?:[^"\\]|\\.)*)"\]/gm)) tags[m[1]] = m[2].replace(/\\"/g, '"');
    if (!tags.White) continue;
    tags.White = fixName(tags.White); tags.Black = fixName(tags.Black);
    const moves = chunk.replace(/^\[.*\]$/gm, "");
    const bare = moves.replace(/\{[^}]*\}/g, "");
    const nmoves = Math.max(0, ...[...bare.matchAll(/(\d+)\.(?!\.)/g)].map((m) => +m[1]));
    const clk = [...moves.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => +m[1] * 3600 + +m[2] * 60 + Math.round(+m[3]));
    // ply-by-ply: SAN, clock after the move, engine eval if the broadcast includes one
    const plies = [];
    let num = 1, blk = false;
    for (const m of moves.matchAll(/\{([^}]*)\}|(\d+)(\.+)|([KQRBNa-hO][^\s{}]*)/g)) {
      if (m[2]) { num = +m[2]; blk = m[3].length > 1; }
      else if (m[4] && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(m[4])) { plies.push({ san: m[4], label: num + (blk ? "..." : ".") + m[4], b: blk }); blk = !blk; if (!blk) num++; }
      else if (m[1] && plies.length) {
        const c = m[1].match(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/), e = m[1].match(/\[%eval (#?-?[\d.]+)/);
        if (c) plies[plies.length - 1].clk = +c[1] * 3600 + +c[2] * 60 + Math.round(+c[3]);
        if (e) plies[plies.length - 1].ev = e[1].startsWith("#") ? (e[1].includes("-") ? -99 : 99) : +e[1];
      }
    }
    games.push({ tags, clk, nmoves, plies });
  }
  return games;
}
// Lichess writes some names without the FIDE comma; use the official "Surname, Name" form so seeds and lists match.
const ALIAS = { "Nihal Sarin": "Nihal, Sarin", "Erigaisi Arjun": "Erigaisi, Arjun", "Arjun Erigaisi": "Erigaisi, Arjun", "Praggnanandhaa R": "Praggnanandhaa, R",
  "Vantika Agrawal": "Vantika, Agrawal", "Vaishali Rameshbabu": "Vaishali, Rameshbabu", "Harika Dronavalli": "Dronavalli, Harika", "Humpy Koneru": "Koneru, Humpy",
  "Raunak Sadhwani": "Sadhwani, Raunak", "Sadhwani Raunak": "Sadhwani, Raunak", "Gukesh D": "Gukesh, D" };
const fixName = (n) => ALIAS[n] || n;
const roundNo = (t) => parseInt(String(t.Round || "").split(".")[0], 10) || 0;
const key = (name, fide) => (fide && fide !== "0" ? "f" + fide : "n" + String(name).toLowerCase().replace(/[^a-z]/g, ""));
const FINISHED = { "1-0": [1, 0], "0-1": [0, 1], "1/2-1/2": [0.5, 0.5] };
// Fallback when Lichess gives no federation: Indian entries from the official starting lists (chess-results, Dec 24)
const IND_NAMES = new Set(["Erigaisi, Arjun","Praggnanandhaa, R","Nihal, Sarin","Aravindh, Chithambaram Vr.","Sadhwani, Raunak","Pranav, V","Chanda, Sandipan","Pranesh, M","Mendonca, Leon Luke","Karthikeyan, Murali","Adhiban, B.","Mitrabha, Guha","Karthik, Venkataraman","Goutham, Krishna H","Bharath, Subramaniyam H","Aronyak, Ghosh","Pranav, Anand","Aditya, Mittal","Ilamparthi, A R","Aswath, S","Das, Sayantan","Harshavardhan, G B","Dronavalli, Harika","Koneru, Humpy","Vaishali, Rameshbabu","Vantika, Agrawal","Savitha, Shri B","Gomes, Mary Ann","Sahithi, Varshini M","Rakshitta, Ravi","Kalyani, Sirin","Velpula, Sarayu","Charvi, A"].map((n) => n.toLowerCase().replace(/[^a-z]/g, "")));
const opName = (o) => (o || "").split(":")[0].trim();

async function getPlayers(id) {
  for (const path of ["https://lichess.org/broadcast/" + id + "/players", id + "/players"]) {
    try { const p = await get(path); if (Array.isArray(p)) return p; } catch (e) { console.log(id, "players:", e.message); }
  }
  return [];
}

// ---------- discovery ----------
async function discover() {
  const found = {};
  try {
    const t = await get(GROUP_HINT);
    const tours = (t.group && t.group.tours) || [];
    console.log("Group tours:", tours.map((x) => x.id + " " + x.name).join(" | "));
    for (const [k, s] of Object.entries(SECTIONS)) {
      const pick = (re) => tours.filter((x) => re.every((r) => r.test(x.name))).map((x) => x.id);
      const main = pick(s.match).filter((id) => !(s.koMatch && s.koMatch.every((r) => r.test(tours.find((x) => x.id === id).name))));
      found[k] = { ids: main.length ? main : s.ids, koIds: s.koMatch ? (pick(s.koMatch).length ? pick(s.koMatch) : s.koIds) : [] };
    }
  } catch (e) {
    console.log("Group lookup failed, using known ids:", e.message);
  }
  for (const [k, s] of Object.entries(SECTIONS)) if (!found[k]) found[k] = { ids: s.ids, koIds: s.koIds || [] };
  return found;
}

// ---------- build one section ----------
function dayOf(s, r) { let d = null; for (const [from, date] of Object.entries(s.day)) if (r >= +from) d = date; return d; }

function clockStory(g) {
  // seconds left for White and Black after each of their moves, sampled every 5 full moves
  const w = g.clk.filter((_, i) => i % 2 === 0), b = g.clk.filter((_, i) => i % 2 === 1);
  const out = [];
  const n = Math.max(w.length, b.length);
  for (let m = 1; m <= n; m++) if (m === 1 || m % 5 === 0 || m === n) out.push([m, w[m - 1] ?? null, b[m - 1] ?? null]);
  return out;
}

function build(s, games, players) {
  const meta = {};
  for (const p of players) meta[key(p.name, p.fideId)] = p;
  const table = {};
  const rowFor = (name, fide, elo, title) => {
    const k = key(name, fide);
    if (!table[k]) {
      const m = meta[k] || {};
      table[k] = { name, title: title || m.title || "", fed: m.fed || (IND_NAMES.has(String(name).toLowerCase().replace(/[^a-z]/g, "")) ? "IND" : ""), rating: +elo || m.rating || 0, fideId: fide && fide !== "0" ? +fide : (m.fideId || null), pts: 0, games: 0, w: 0, d: 0, l: 0 };
    }
    return table[k];
  };
  let maxRound = 0, live = 0;
  const unfinishedRounds = new Set();
  for (const p of players) rowFor(p.name, p.fideId, p.rating, p.title); // so the field shows before round 1
  for (const g of games) {
    const t = g.tags, r = roundNo(t);
    const W = rowFor(t.White, t.WhiteFideId, t.WhiteElo, t.WhiteTitle), B = rowFor(t.Black, t.BlackFideId, t.BlackElo, t.BlackTitle);
    const res = FINISHED[t.Result];
    if (!res) { live++; unfinishedRounds.add(r); maxRound = Math.max(maxRound, r); continue; }
    maxRound = Math.max(maxRound, r);
    W.pts += res[0]; B.pts += res[1]; W.games++; B.games++;
    if (res[0] === 1) { W.w++; B.l++; } else if (res[0] === 0) { W.l++; B.w++; } else { W.d++; B.d++; }
  }
  // A round counts as complete when all its games are finished, or when a later round already has results
  // (a broadcast board sometimes stays "*" after the game ended).
  const finRounds = games.filter((g) => FINISHED[g.tags.Result]).map((g) => roundNo(g.tags));
  const lastFin = finRounds.length ? Math.max(...finRounds) : 0;
  const complete = unfinishedRounds.has(lastFin) ? lastFin - 1 : lastFin;
  if (!live || maxRound <= complete) maxRound = complete;
  const rows = Object.values(table).sort((a, b) => b.pts - a.pts || b.rating - a.rating || a.name.localeCompare(b.name));
  // shared rank for equal points (official order uses tiebreaks)
  let rank = 0, prev = null;
  rows.forEach((r, i) => { if (r.pts !== prev) { rank = i + 1; prev = r.pts; } r.rank = rank; });
  const top = rows.slice(0, 10);
  const ind = rows.filter((r) => r.fed === "IND").slice(0, 8);

  // "Who can still win" inputs: the score of the leader and of 4th place, plus everyone within reach
  const left = s.rounds - complete;
  const lead = rows.length ? rows[0].pts : 0, fourth = rows[3] ? rows[3].pts : 0;
  const inRace = rows.filter((r) => complete > 0 && r.pts + left >= lead).map((r) => ({ name: r.name, pts: r.pts, fed: r.fed }));
  const inTop4 = rows.filter((r) => complete > 0 && r.pts + left >= fourth).length;

  // Day highlights: latest play day with finished games
  const fin = games.filter((g) => FINISHED[g.tags.Result]);
  const lastDay = fin.length ? fin.map((g) => dayOf(s, roundNo(g.tags))).sort().pop() : null;
  const dayGames = fin.filter((g) => dayOf(s, roundNo(g.tags)) === lastDay);
  let upset = null;
  for (const g of dayGames) {
    const t = g.tags, we = +t.WhiteElo || 0, be = +t.BlackElo || 0;
    if (!we || !be || t.Result === "1/2-1/2" || g.nmoves < 15) continue; // skip forfeits and very short games
    const winW = t.Result === "1-0", gap = winW ? be - we : we - be;
    if (gap > 0 && (!upset || gap > upset.gap)) upset = { gap, g };
  }
  const gameCard = (g, gap) => g && {
    round: roundNo(g.tags), white: g.tags.White, black: g.tags.Black, whiteElo: +g.tags.WhiteElo || null, blackElo: +g.tags.BlackElo || null,
    result: g.tags.Result, gap: gap || null, opening: opName(g.tags.Opening) || null, eco: g.tags.ECO || null,
    moves: g.nmoves || null, url: /^https:\/\/lichess\.org\//.test(g.tags.GameURL || "") ? g.tags.GameURL : null,
    clock: clockStory(g)
  };
  const ops = {};
  for (const g of dayGames) { const o = opName(g.tags.Opening); if (o) ops[o] = (ops[o] || 0) + 1; }
  const opTop = Object.entries(ops).sort((a, b) => b[1] - a[1])[0];
  return {
    label: s.label, rounds: s.rounds, complete, inPlay: maxRound > complete ? maxRound : null, players: rows.length,
    top, indians: ind, race: { left, lead, fourth, leaders: rows.filter((r) => r.pts === lead).length, inRace: inRace.slice(0, 12), inRaceCount: inRace.length, inTop4 },
    day: lastDay, upset: upset ? gameCard(upset.g, upset.gap) : null,
    opening: opTop ? { name: opTop[0], games: opTop[1], of: dayGames.length } : null,
    recap: recap(s, games, lastDay)
  };
}

// Daily recap: board 1 of each round on the latest play day, with facts taken only from the game record.
const fmt = (sec) => Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
function recapFacts(g) {
  const facts = [], p = g.plies || [], inc = +(String(g.tags.TimeControl || "").split("+")[1] || 0);
  const res = g.tags.Result;
  // engine evaluation swing, only when the broadcast carries evals
  let best = null;
  for (let i = 1; i < p.length; i++) if (p[i].ev != null && p[i - 1].ev != null) {
    const d = Math.abs(Math.max(-10, Math.min(10, p[i].ev)) - Math.max(-10, Math.min(10, p[i - 1].ev)));
    if (!best || d > best.d) best = { d, i };
  }
  if (best && best.d >= 2) {
    const lab = p[best.i].label, who = (p[best.i].b ? g.tags.Black : g.tags.White).split(",")[0], clean = lab.replace(/[?!]+$/, "");
    facts.push({ k: "turn", t: /\?\?$/.test(lab) ? who + "'s big mistake: " + clean : /\?$/.test(lab) ? who + "'s mistake: " + clean : "Turning point: " + clean });
  }
  // longest think (clock drop between a player's own moves, plus increment)
  let think = null;
  for (let i = 2; i < p.length; i++) if (p[i].clk != null && p[i - 2].clk != null && p[i].b === p[i - 2].b) {
    const used = p[i - 2].clk + inc - p[i].clk;
    if (!think || used > think.used) think = { used, i };
  }
  if (think && think.used >= 120) facts.push({ k: "think", t: (p[think.i].b ? g.tags.Black : g.tags.White).split(",")[0] + " thought " + fmt(think.used) + " on " + p[think.i].label.replace(/[?!]+$/, "") });
  // time scramble at the end
  const lastW = [...p].reverse().find((x) => !x.b && x.clk != null), lastB = [...p].reverse().find((x) => x.b && x.clk != null);
  const low = [[lastW, g.tags.White], [lastB, g.tags.Black]].filter(([x]) => x && x.clk < 30).map(([x, n]) => n.split(",")[0] + " had " + x.clk + " s left at the end");
  if (low.length && res !== "1/2-1/2") facts.push({ k: "clock", t: low[0] });
  return facts.slice(0, 2).map((f) => f.t);
}
function recap(s, games, day) {
  if (!day) return null;
  const top = games.filter((g) => g.tour === 0 && FINISHED[g.tags.Result] && dayOf(s, roundNo(g.tags)) === day && +(String(g.tags.Round || "").split(".")[1] || 0) === 1)
    .sort((a, b) => roundNo(a.tags) - roundNo(b.tags));
  if (!top.length) return null;
  return { day, games: top.map((g) => ({ round: roundNo(g.tags), white: g.tags.White, black: g.tags.Black, whiteElo: +g.tags.WhiteElo || null, blackElo: +g.tags.BlackElo || null,
    result: g.tags.Result, moves: g.nmoves || null, opening: opName(g.tags.Opening) || null,
    url: /^https:\/\/lichess\.org\//.test(g.tags.GameURL || "") ? g.tags.GameURL : null, facts: recapFacts(g) })) };
}

function knockout(games) {
  const m = {};
  for (const g of games) {
    const t = g.tags, res = FINISHED[t.Result];
    const pair = [t.White, t.Black].sort(), k = pair.join("|");
    if (!m[k]) m[k] = { a: pair[0], b: pair[1], pa: 0, pb: 0, games: 0, live: false, first: roundNo(t) };
    if (!res) { m[k].live = true; continue; }
    const aWhite = t.White === pair[0];
    m[k].pa += aWhite ? res[0] : res[1]; m[k].pb += aWhite ? res[1] : res[0]; m[k].games++;
  }
  const list = Object.values(m).sort((x, y) => x.first - y.first);
  // the final is the match between two players who both played an earlier match
  const seen = new Set();
  return list.map((x) => { const fin = seen.has(x.a) && seen.has(x.b); seen.add(x.a); seen.add(x.b); return { stage: fin ? "Final" : "Semi-final", ...x }; });
}

// ---------- self-test on a finished event (run with ISTANBUL_TEST=<lichess tour id>) ----------
if (process.env.ISTANBUL_TEST) {
  let t = { id: process.env.ISTANBUL_TEST, name: "test tour" };
  if (t.id === "top") { // pick a recently finished broadcast from Lichess's own list
    const top = await get("top");
    const past = ((top.past && top.past.currentPageResults) || []).map((x) => x.tour || x);
    console.log("Past:", past.slice(0, 8).map((x) => x.id + " " + x.name).join(" | "));
    t = past.find((x) => /rapid|blitz/i.test(x.name)) || past[0];
  }
  const games = parsePgn(await get(t.id + ".pgn", "pgn")), players = await getPlayers(t.id);
  console.log("Test tour", t.id, t.name, "games", games.length, "players", players.length, "sample player", JSON.stringify(players[0] || {}));
  console.log("Sample tags", JSON.stringify(games[0] && games[0].tags), "clk", games[0] && games[0].clk.length);
  const sec = build({ label: "test", rounds: 11, day: { 1: "d1", 5: "d2", 9: "d3" } }, games, players);
  console.log(JSON.stringify({ complete: sec.complete, top: sec.top.slice(0, 5), indians: sec.indians.slice(0, 3), race: sec.race, upset: sec.upset, opening: sec.opening }).slice(0, 3000));
  process.exit(0);
}

// ---------- main ----------
const ids = await discover();
const out = { event: "FIDE World Rapid & Blitz Championships 2026", city: "Istanbul", source: "Lichess broadcast of the official boards (all boards)", sourceUrl: "https://lichess.org/broadcast/fide-world-rapid-blitz-championships-2026/fdDPRAhf", official: "https://chess-results.com/tnr1562607.aspx", sections: {} };
for (const [k, s] of Object.entries(SECTIONS)) {
  try {
    let games = [], players = [];
    for (const [ti, id] of ids[k].ids.entries()) {
      games = games.concat(parsePgn(await get(id + ".pgn", "pgn")).map((g) => ({ ...g, tour: ti })));
      players = players.concat(await getPlayers(id));
    }
    // merge players seen in more than one board group (open sections are split 1-30 / 31+)
    const pm = {};
    for (const p of players) p.name = fixName(p.name);
    for (const p of players) pm[key(p.name, p.fideId)] = { ...pm[key(p.name, p.fideId)], ...p };
    const sec = build(s, games, Object.values(pm));
    if (ids[k].koIds.length) {
      let kg = [];
      for (const id of ids[k].koIds) kg = kg.concat(parsePgn(await get(id + ".pgn", "pgn")));
      sec.knockout = knockout(kg);
    }
    out.sections[k] = sec;
    console.log(k, "games", games.length, "players", sec.players, "complete", sec.complete, "inPlay", sec.inPlay);
  } catch (e) {
    console.log(k, "FAILED:", e.message);
  }
}
if (!Object.keys(out.sections).length) { console.log("No section could be read; keeping the old file."); process.exit(0); }

// keep sections that failed this time from the previous file
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
if (prev) for (const k of Object.keys(SECTIONS)) if (!out.sections[k] && prev.sections && prev.sections[k]) out.sections[k] = prev.sections[k];
const same = prev && JSON.stringify({ ...prev, updated: 0 }) === JSON.stringify({ ...out, updated: 0 });
out.updated = same ? prev.updated : new Date().toISOString();
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(same ? "No change." : "Wrote " + OUT);
