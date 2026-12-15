import React, { useState, useEffect, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import { parseCompetitionSnapshot, parseNlDateTime, pickFresherCompetitionPayload } from "./competition-parse.js";

// ── SUPABASE ──────────────────────────────────────────────────────────────────
const SUPABASE_URL = "https://egdsaevqmnwelliroztr.supabase.co";
const SUPABASE_KEY = "sb_publishable_2xhR-vsq212VM6HWTgy6GQ_3nHZs0-h";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const PUBLIC_VOTER_ID = 9999;
// Older votes remain archived in Supabase because public RLS does not allow
// deleting them. Only votes cast after the S41 reset are loaded by the app.
const MOTM_SEASON_RESET_DATE = "2026-12-15";

// ── DEFAULTS ──────────────────────────────────────────────────────────────────
const DEFAULT_DATES = [
  { date: "2026-11-26", match_count: 1 },
  { date: "2026-12-03", match_count: 1 },
  { date: "2026-12-10", match_count: 1 },
  { date: "2026-12-17", match_count: 1 },
  { date: "2027-01-07", match_count: 1 },
  { date: "2027-01-14", match_count: 1 },
  { date: "2027-01-21", match_count: 1 },
  { date: "2027-01-28", match_count: 1 },
  { date: "2027-02-04", match_count: 1 },
  { date: "2027-02-11", match_count: 1 },
  { date: "2027-02-18", match_count: 1 },
  { date: "2027-02-25", match_count: 1 },
  { date: "2027-03-04", match_count: 1 },
  { date: "2027-03-11", match_count: 1 },
];

const DEFAULT_PLAYERS = [
  { id: 1, name: "Phro", role: "keeper", sort_order: 0, injury_status: "fit" },
  { id: 2, name: "Job", role: "veld", sort_order: 1, injury_status: "fit" },
  { id: 3, name: "Robert", role: "veld", sort_order: 2, injury_status: "fit" },
  { id: 4, name: "Dul", role: "veld", sort_order: 3, injury_status: "fit" },
  { id: 5, name: "Jurre", role: "veld", sort_order: 4, injury_status: "fit" },
  { id: 6, name: "Ruben", role: "veld", sort_order: 5, injury_status: "fit" },
  { id: 7, name: "Joenes", role: "veld", sort_order: 6, injury_status: "fit" },
  { id: 8, name: "Jelle", role: "veld", sort_order: 7, injury_status: "fit" },
  { id: 1776068330436, name: "Thomas", role: "veld", sort_order: 8, injury_status: "fit" },
  { id: 1776068333612, name: "Joery", role: "veld", sort_order: 9, injury_status: "fit" },
];

const COMPETITION_INFO = {
  sourceUrl: "https://www.powerleague.com/nl/competitie?league_id=ca7237ec-9b74-7096-fb14-3d6298549998&division_id=ca7237ec-9b74-7096-fb14-3d62e80b9c98",
  leagueName: "Thursday Late League S41",
  city: "Amsterdam",
  venue: "Sportspark Olympiaplein",
  format: "Men's 5s",
  gameDay: "Donderdag",
  gamePrice: "EUR 57.00 per game",
  updatedLabel: "Bijgewerkt op 15-12-2026",
  topTeams: [
    { pos: 1, club: "De Meer", played: 4, won: 3, points: 9 },
    { pos: 2, club: "Los Fuegos", played: 2, won: 2, points: 6 },
    { pos: 3, club: "F.C. F.P.", played: 3, won: 2, points: 6 },
  ],
  standings: [
    { pos: 1, club: "De Meer", played: 4, won: 3, drawn: 0, lost: 1, gf: 36, ga: 20, gd: 16, points: 9 },
    { pos: 2, club: "Los Fuegos", played: 2, won: 2, drawn: 0, lost: 0, gf: 18, ga: 7, gd: 11, points: 6 },
    { pos: 3, club: "F.C. F.P.", played: 3, won: 2, drawn: 0, lost: 1, gf: 28, ga: 29, gd: -1, points: 6 },
    { pos: 4, club: "Tetterode", played: 2, won: 1, drawn: 0, lost: 1, gf: 14, ga: 11, gd: 3, points: 3 },
    { pos: 5, club: "The Mohicans", played: 3, won: 1, drawn: 0, lost: 2, gf: 24, ga: 22, gd: 2, points: 3 },
    { pos: 6, club: "Glory Boyz FC", played: 3, won: 1, drawn: 0, lost: 2, gf: 17, ga: 22, gd: -5, points: 3 },
    { pos: 7, club: "Fiorentina Turner", played: 3, won: 1, drawn: 0, lost: 2, gf: 25, ga: 31, gd: -6, points: 3 },
    { pos: 8, club: "Random City 2", played: 2, won: 0, drawn: 0, lost: 2, gf: 0, ga: 20, gd: -20, points: 0 },
  ],
  nextGames: [
    { date: "17/12/2026", time: "21:00", home: "Glory Boyz FC", away: "Tetterode" },
    { date: "07/01/2027", time: "20:00", home: "Random City 2", away: "Glory Boyz FC" },
    { date: "14/01/2027", time: "21:00", home: "Glory Boyz FC", away: "Fiorentina Turner" },
    { date: "21/01/2027", time: "17:00", home: "Glory Boyz FC", away: "The Mohicans" },
    { date: "28/01/2027", time: "19:00", home: "F.C. F.P.", away: "Glory Boyz FC" },
    { date: "04/02/2027", time: "20:00", home: "Glory Boyz FC", away: "Los Fuegos" },
    { date: "11/02/2027", time: "21:00", home: "Glory Boyz FC", away: "De Meer" },
    { date: "18/02/2027", time: "16:00", home: "Tetterode", away: "Glory Boyz FC" },
    { date: "25/02/2027", time: "17:00", home: "Glory Boyz FC", away: "Random City 2" },
    { date: "04/03/2027", time: "19:00", home: "Fiorentina Turner", away: "Glory Boyz FC" },
    { date: "11/03/2027", time: "20:00", home: "The Mohicans", away: "Glory Boyz FC" },
  ],
  lastRoundLabel: "10/12/2026",
  lastRoundResults: [
    { home: "De Meer", homeScore: 6, awayScore: 8, away: "Glory Boyz FC" },
    { home: "The Mohicans", homeScore: 4, awayScore: 10, away: "Los Fuegos" },
    { home: "Tetterode", homeScore: 10, awayScore: 0, away: "Random City 2" },
    { home: "Fiorentina Turner", homeScore: 9, awayScore: 16, away: "F.C. F.P." },
  ],
};
const COMPETITION_FEED_PATH = `${import.meta.env.BASE_URL}competition-live.json`;
const COMPETITION_AUTO_REFRESH_MS = 60 * 60 * 1000;

async function fetchCompetitionSnapshot(sourceUrl) {
  const proxyUrl = "https://r.jina.ai/http://" + sourceUrl.replace(/^https?:\/\//, "");
  const allOriginsUrl = "https://api.allorigins.win/raw?url=" + encodeURIComponent(sourceUrl);
  const urls = [proxyUrl, allOriginsUrl, sourceUrl];
  let lastError = null;

  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (text && (text.includes("Current standings") || text.includes("| Pos | Club |"))) {
        return text;
      }
      throw new Error("Unexpected response format");
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Could not load competition snapshot");
}

async function fetchCompetitionFromFeed() {
  const url = `${COMPETITION_FEED_PATH}?ts=${Date.now()}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Feed HTTP ${res.status}`);
  const data = await res.json();
  if (!data || !Array.isArray(data.standings) || !Array.isArray(data.nextGames) || !Array.isArray(data.lastRoundResults)) {
    throw new Error("Invalid competition feed format");
  }
  if (data.standings.length < 6 || data.nextGames.length < 1) {
    throw new Error("Competition feed incomplete");
  }
  return data;
}
// ── HELPERS ───────────────────────────────────────────────────────────────────
function fmtDate(d) {
  return new Date(d + "T00:00:00").toLocaleDateString("nl-NL", {
    weekday: "short", day: "numeric", month: "short"
  });
}

function normalizeMatchDateKey(rawDate) {
  if (!rawDate) return rawDate;
  let date = rawDate;
  if (rawDate.startsWith("2025-")) {
      const old = new Date(rawDate + "T12:00:00");
      old.setDate(old.getDate() + 364);
      date = old.toISOString().slice(0, 10);
  }
  return date === "2026-07-17" ? "2026-07-16" : date;
}

function normalizeMatchDates(dates = []) {
  const corrected = new Map();
  dates.forEach(item => {
    const rawDate = typeof item === "string" ? item : item.date;
    if (!rawDate) return;
    const date = normalizeMatchDateKey(rawDate);
    const suppliedCount = typeof item === "string" ? 1 : Math.max(1, Number(item.match_count) || 1);
    const matchCount = date === "2026-05-28" ? Math.max(2, suppliedCount) : suppliedCount;
    const previous = corrected.get(date);
    corrected.set(date, { date, match_count: Math.max(previous?.match_count || 0, matchCount) });
  });
  return [...corrected.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function replaceStoredMatchDates(dates) {
  await db.from("match_dates").delete().neq("date", "____");
  const rows = dates.map((d, i) => ({
    date: d.date,
    match_count: d.match_count || 1,
    sort_order: i,
  }));
  const { error } = await db.from("match_dates").insert(rows);
  if (error?.message?.includes("match_count")) {
    return db.from("match_dates").insert(
      rows.map(({ date, sort_order }) => ({ date, sort_order }))
    );
  }
  return { error };
}

function getThursdayRoundKey(baseDate = new Date()) {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun, 4=Thu
  const diffSinceThursday = (day - 4 + 7) % 7;
  d.setDate(d.getDate() - diffSinceThursday);
  return d.toISOString().slice(0, 10);
}

function getRoundWinnerId(votesForRound = {}) {
  const counts = {};
  Object.values(votesForRound).forEach(targetId => {
    counts[targetId] = (counts[targetId] || 0) + 1;
  });
  const winnerId = Object.keys(counts).sort((a, b) => {
    const byVotes = counts[b] - counts[a];
    if (byVotes !== 0) return byVotes;
    return Number(a) - Number(b);
  })[0];
  return winnerId ? String(winnerId) : null;
}

function getMotmWeekLabel(roundKey) {
  if (!roundKey) return "";
  const start = new Date(roundKey + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const endKey = end.toISOString().slice(0, 10);
  return `${fmtDate(roundKey)} t/m ${fmtDate(endKey)}`;
}

// ── SCHEDULING ────────────────────────────────────────────────────────────────
function buildSchedule(players, availability, matchDates, cancelledDates = new Set()) {
  const allFitPlayers = players.filter(p => p.injury_status !== "injured");
  const field = allFitPlayers.filter(p => p.role === "veld");
  const keeper = allFitPlayers.find(p => p.role === "keeper");
  const MAX_FIELD = 7;
  const plays = {};
  field.forEach(p => { plays[p.id] = 0; });
  const sched = {};

  matchDates.forEach((dateObj, di) => {
    const date = typeof dateObj === "string" ? dateObj : dateObj.date;
    const matchCount = typeof dateObj === "string" ? 1 : Math.max(1, Number(dateObj.match_count) || 1);
    if (cancelledDates.has(date)) {
      sched[date] = {
        date,
        di,
        matchCount,
        cancelled: true,
        keeper: null,
        players: [],
        skipped: [],
        requestedFreeIds: [],
        wantFreeCount: 0,
        forcedFreePlayerIds: [],
        honored: 0,
        missed: 0,
      };
      return;
    }
    const toPlay = Math.min(MAX_FIELD, field.length);
    const toSkip = field.length - toPlay;
    const wantFree = field.filter(p => availability[p.id]?.[date]);
    const wantFreeIds = new Set(wantFree.map(p => p.id));
    let skipped = [];

    if (toSkip > 0) {
      const sortedFree = [...wantFree].sort((a, b) => plays[b.id] - plays[a.id]);
      let i = 0;
      while (skipped.length < toSkip && i < sortedFree.length) skipped.push(sortedFree[i++]);
      if (skipped.length < toSkip) {
        const usedIds = new Set(skipped.map(p => p.id));
        const rest = field.filter(p => !usedIds.has(p.id)).sort((a, b) => plays[b.id] - plays[a.id]);
        let j = 0;
        while (skipped.length < toSkip && j < rest.length) skipped.push(rest[j++]);
      }
    }

    const skippedIds = new Set(skipped.map(p => p.id));
    const playing = field.filter(p => !skippedIds.has(p.id));
    const forcedFreePlayers = playing.filter(p => wantFreeIds.has(p.id));
    playing.forEach(p => { plays[p.id] += matchCount; });
    const keeperOut = keeper ? !!(availability[keeper.id]?.[date]) : false;

    sched[date] = {
      date, di, matchCount,
      keeper: keeper && !keeperOut ? keeper : null,
      players: playing, skipped,
      requestedFreeIds: wantFree.map(p => String(p.id)).sort(),
      wantFreeCount: wantFree.length,
      forcedFreePlayerIds: forcedFreePlayers.map(p => p.id),
      honored: skipped.filter(p => wantFree.some(w => w.id === p.id)).length,
      missed: wantFree.filter(p => !skippedIds.has(p.id)).length,
    };
  });
  return sched;
}

/** Aantal spelers op het veld bij een volledige opstelling (zelfde logica als buildSchedule). */
function idealRosterHeadcount(players, availability, date) {
  const allFitPlayers = players.filter(p => p.injury_status !== "injured");
  const field = allFitPlayers.filter(p => p.role === "veld");
  const keeper = allFitPlayers.find(p => p.role === "keeper");
  const MAX_FIELD = 7;
  const fieldOnPitch = Math.min(MAX_FIELD, field.length);
  const keeperOut = keeper ? !!(availability[keeper.id]?.[date]) : false;
  return (keeper && !keeperOut ? 1 : 0) + fieldOnPitch;
}

/** Spelers die op het rooster staan voor deze speeldag (keeper + veld). */
function rosterPlayerIdsFromEntry(entry) {
  if (!entry) return [];
  const ids = [];
  if (entry.keeper?.id != null) ids.push(entry.keeper.id);
  (entry.players || []).forEach(p => {
    if (p?.id != null) ids.push(p.id);
  });
  return ids;
}

/** Eerstvolgende speeldag (vanaf vandaag) waar een rooster-entry met opstelling bestaat. */
function getNextRosterMatch(matchDates, sched) {
  if (!sched || !matchDates?.length) return null;
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  for (const dateObj of matchDates) {
    const date = typeof dateObj === "string" ? dateObj : dateObj.date;
    const d = new Date(date + "T12:00:00");
    if (Number.isNaN(d.getTime()) || d < startToday) continue;
    const entry = sched[date];
    if (!entry) continue;
    const hasSquad = !!(entry.keeper || (entry.players && entry.players.length > 0));
    if (!hasSquad) continue;
    return { date, entry };
  }
  return null;
}

/** Genereer matchDates uit PowerLeague competition data (nextGames). Groepeert meerdere matches per dag. */
function generateMatchDatesFromCompetition(competitionData, teamName = "Glory Boyz FC") {
  if (!competitionData?.nextGames || competitionData.nextGames.length === 0) return [];
  
  const dateMap = {};
  competitionData.nextGames.forEach(game => {
    if (!game.date) return;
    if (game.home !== teamName && game.away !== teamName) return;
    const [day, month, year] = game.date.split("/");
    if (!day || !month || !year) return;
    const isoDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    if (!dateMap[isoDate]) dateMap[isoDate] = { date: isoDate, match_count: 0 };
    dateMap[isoDate].match_count++;
  });
  
  const dates = Object.keys(dateMap).sort();
  return dates.map(d => dateMap[d]);
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const G = {
  bg: "#11141c",
  paper: "#1d2432",
  paperSoft: "#243044",
  ink: "#f4efe3",
  line: "#3b475d",
  gold: "#d7ad5b",
  red: "#d45a4a",
  green: "#43b97b",
  blue: "#4f9fe0",
  brown: "#cbb08f",
  orange: "#d98a3b",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Bangers&family=Bebas+Neue&family=Source+Sans+3:wght@400;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${G.bg}; color: ${G.ink}; font-family: 'Source Sans 3', sans-serif; }
  input, button { font-family: 'Source Sans 3', sans-serif; }
  .htbg {
    background-color: ${G.bg};
    background-image:
      radial-gradient(1000px 440px at 12% -8%, rgba(79, 159, 224, 0.14), transparent 72%),
      radial-gradient(860px 420px at 88% -2%, rgba(215, 173, 91, 0.12), transparent 68%),
      radial-gradient(760px 360px at 52% 106%, rgba(67, 185, 123, 0.10), transparent 72%),
      radial-gradient(rgba(255,255,255,0.045) 1px, transparent 1px);
    background-size: 100% 100%, 100% 100%, 100% 100%, 18px 18px;
  }
  @keyframes kapow {
    0%   { transform: scale(0) rotate(-15deg); opacity: 0; }
    60%  { transform: scale(1.2) rotate(5deg);  opacity: 1; }
    80%  { transform: scale(0.95) rotate(-2deg); }
    100% { transform: scale(1) rotate(0deg); opacity: 1; }
  }
  @keyframes boing {
    0%   { transform: scale(1); }
    30%  { transform: scale(1.12) rotate(-3deg); }
    60%  { transform: scale(0.95) rotate(2deg); }
    100% { transform: scale(1) rotate(0deg); }
  }
  @keyframes slidein {
    from { transform: translateY(-18px); opacity: 0; }
    to   { transform: translateY(0);     opacity: 1; }
  }
  @keyframes shake {
    0%,100% { transform: translateX(0); }
    20%     { transform: translateX(-8px) rotate(-2deg); }
    40%     { transform: translateX(8px)  rotate(2deg); }
    60%     { transform: translateX(-5px); }
    80%     { transform: translateX(5px); }
  }
  @keyframes popIn {
    0%   { transform: scale(0.5); opacity: 0; }
    70%  { transform: scale(1.1); opacity: 1; }
    100% { transform: scale(1); }
  }
  @keyframes floatUp {
    0%   { transform: translateY(0) scale(1);   opacity: 1; }
    100% { transform: translateY(-60px) scale(1.4); opacity: 0; }
  }
  @keyframes pulse {
    0%,100% { transform: scale(1); }
    50%     { transform: scale(1.06); }
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  .anim-kapow   { animation: kapow 0.5s cubic-bezier(.36,.07,.19,.97) both; }
  .anim-boing   { animation: boing 0.4s ease both; }
  .anim-slidein { animation: slidein 0.3s ease both; }
  .anim-shake   { animation: shake 0.4s ease both; }
  .anim-popin   { animation: popIn 0.35s cubic-bezier(.36,.07,.19,.97) both; }
  .anim-pulse   { animation: pulse 1.4s ease-in-out infinite; }
  .btn-press:active { transform: translate(2px,2px) scale(0.97); box-shadow: 1px 1px 0 #1a0a00 !important; }
  .card-hover { transition: transform 0.13s, box-shadow 0.13s; }
  .card-hover:hover { transform: translate(-2px,-2px); box-shadow: 6px 6px 0 #1a0a00 !important; }
  .comic-panel-head {
    background-image:
      radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px),
      linear-gradient(135deg, rgba(255,255,255,0.22), rgba(255,255,255,0));
    background-size: 8px 8px, 100% 100%;
  }
  .comic-tile {
    position: relative;
    overflow: hidden;
    border-radius: 14px;
    border: 2px solid #0d1118 !important;
    box-shadow: 0 10px 20px rgba(0,0,0,0.30), 3px 3px 0 #0d1118 !important;
  }
  .comic-tile::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px);
    background-size: 9px 9px;
    opacity: 0.65;
    pointer-events: none;
  }
  .comic-tile > * { position: relative; z-index: 1; }
  .player-overview {
    display: grid;
    grid-template-columns: minmax(220px, auto) auto;
    align-items: center;
    gap: 16px;
  }
  .player-stats-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(84px, 1fr));
    gap: 10px;
  }
  .admin-tabs {
    display: flex;
    gap: 8px;
    margin-bottom: 18px;
    flex-wrap: wrap;
  }
  .players-admin-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }
  .players-admin-name {
    flex: 1;
    min-width: 160px;
  }
  .players-admin-stats {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-left: 8px;
  }
  .players-admin-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .home-player-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
  }
  @media (max-width: 760px) {
    .player-overview {
      grid-template-columns: 1fr;
      gap: 12px;
    }
    .player-stats-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: 100%;
    }
    .player-stat-card {
      min-height: 82px;
    }
    .admin-tabs > button {
      flex: 1 1 calc(50% - 8px);
      min-width: 0;
      text-align: center;
      font-size: 20px !important;
      letter-spacing: 0.9px !important;
      padding: 8px 12px !important;
    }
    .admin-tabs > button.long-tab {
      font-size: 17px !important;
      letter-spacing: 0.55px !important;
    }
    .players-admin-row {
      align-items: flex-start;
      gap: 8px;
    }
    .players-admin-name {
      flex-basis: calc(100% - 44px);
      min-width: 0;
      line-height: 1.1;
    }
    .players-admin-stats {
      margin-left: 0;
      width: 100%;
      justify-content: flex-start;
    }
    .players-admin-actions {
      width: 100%;
    }
    .home-player-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .nav-kapow:active {
    animation: boing 0.35s ease both;
  }
  .kapow-wrap {
    position: relative;
    display: inline-block;
    padding: 18px 34px;
    margin: 2px 0 4px;
  }
  .kapow-shape {
    position: absolute;
    inset: 0;
    border: 4px solid #0d1118;
    background:
      radial-gradient(circle at 30% 30%, #f7ff7a 0%, #f0e84a 55%, #dfcf33 100%);
    box-shadow: 0 10px 18px rgba(0,0,0,0.35);
    clip-path: polygon(
      50% 0%, 58% 14%, 73% 4%, 75% 20%, 91% 12%, 84% 31%,
      100% 35%, 87% 47%, 100% 60%, 82% 64%, 88% 82%, 70% 75%,
      63% 96%, 50% 83%, 37% 96%, 30% 75%, 12% 82%, 18% 64%,
      0% 60%, 13% 47%, 0% 35%, 16% 31%, 9% 12%, 25% 20%,
      27% 4%, 42% 14%
    );
    z-index: 0;
  }
  .kapow-text {
    position: relative;
    z-index: 1;
    font-family: 'Bangers', cursive;
    font-size: clamp(64px, 16vw, 112px);
    letter-spacing: 4px;
    line-height: 1;
    color: #ff3b31;
    transform: rotate(-7deg);
    text-shadow:
      -2px -2px 0 #0d1118,
       2px -2px 0 #0d1118,
      -2px  2px 0 #0d1118,
       2px  2px 0 #0d1118,
       4px  6px 0 rgba(0,0,0,0.25);
  }
`;

// ── PRIMITIVES ────────────────────────────────────────────────────────────────
function Card({ children, color, style = {}, className = "" }) {
  return (
    <div className={className} style={{
      background: G.paper, border: "1.5px solid " + G.line, borderRadius: 12,
      boxShadow: "0 8px 24px rgba(0, 0, 0, 0.28)",
      borderLeft: color ? "1.5px solid " + color : undefined, ...style
    }}>
      {children}
    </div>
  );
}

function Panel({ title, color, icon, children }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <div style={{
        background: color || G.blue, color: "white", padding: "8px 16px",
        borderRadius: "12px 12px 0 0", border: "1.5px solid " + G.line, borderBottom: "none",
        display: "flex", alignItems: "center", gap: 10,
      }} className="comic-panel-head">
        {icon && <span style={{ fontSize: 18 }}>{icon}</span>}
        <span style={{ fontFamily: "Bangers, cursive", fontSize: 24, letterSpacing: 1.5 }}>{title}</span>
      </div>
      <div style={{
        background: G.paper, border: "1.5px solid " + G.line, borderTop: "none",
        borderRadius: "0 0 12px 12px", padding: "16px 18px", boxShadow: "0 10px 24px rgba(0,0,0,0.30)",
      }}>
        {children}
      </div>
    </div>
  );
}

function Btn({ children, onClick, bg, outline, small, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} className={disabled ? "" : "btn-press"} style={{
      padding: small ? "6px 12px" : "10px 20px",
      border: "1.5px solid " + G.line, borderRadius: 10,
      background: disabled ? "#ccc" : outline ? G.paper : (bg || G.blue),
      color: outline ? G.ink : disabled ? "#888" : "white",
      fontFamily: "'Bebas Neue', sans-serif", fontSize: small ? 14 : 18, letterSpacing: 1,
      cursor: disabled ? "not-allowed" : "pointer",
      boxShadow: disabled ? "none" : "0 8px 16px rgba(0, 0, 0, 0.28)",
    }}>
      {children}
    </button>
  );
}

function Tag({ children, bg, textColor }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "4px 10px", border: "1.5px solid " + G.line, borderRadius: 999,
      background: bg || G.blue, color: textColor || "white",
      fontFamily: "'Bebas Neue', sans-serif", fontSize: 14, letterSpacing: 0.6,
      boxShadow: "0 5px 14px rgba(0, 0, 0, 0.24)",
    }}>
      {children}
    </span>
  );
}

// ── COMIC POP EFFECT ─────────────────────────────────────────────────────────
function ComicPop({ word, color, style = {} }) {
  const colors = {
    kapow:  { bg: G.red,    rot: "-4deg" },
    pow:    { bg: G.orange, rot: "3deg"  },
    bam:    { bg: G.blue,   rot: "-3deg" },
    yes:    { bg: G.green,  rot: "2deg"  },
    zap:    { bg: "#9b27af", rot: "-5deg" },
  };
  const c = colors[word?.toLowerCase()] || { bg: G.gold, rot: "0deg" };
  const spikes = 12;
  const cx = 60, cy = 60, r1 = 52, r2 = 44;
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? r1 : r2;
    pts.push(`${cx + r * Math.cos(angle - Math.PI/2)},${cy + r * Math.sin(angle - Math.PI/2)}`);
  }
  return (
    <div className="anim-kapow" style={{ display:"inline-block", position:"relative", ...style }}>
      <svg width="120" height="120" viewBox="0 0 120 120">
        <polygon points={pts.join(" ")} fill={c.bg} stroke={G.ink} strokeWidth="3"/>
      </svg>
      <div style={{
        position:"absolute", top:"50%", left:"50%",
        transform:`translate(-50%,-50%) rotate(${c.rot})`,
        fontFamily:"Bangers, cursive", fontSize: word && word.length > 4 ? 18 : 22,
        letterSpacing: 2, color:"white",
        textShadow:"2px 2px 0 "+G.ink,
        whiteSpace:"nowrap",
      }}>{word?.toUpperCase()}</div>
    </div>
  );
}

// ── FLOATING TEXT ─────────────────────────────────────────────────────────────
function FloatText({ text, color }) {
  return (
    <div style={{
      position:"fixed", top:"40%", left:"50%", transform:"translateX(-50%)",
      fontFamily:"Bangers, cursive", fontSize:48, letterSpacing:4,
      color: color || G.gold, textShadow:"4px 4px 0 "+G.ink,
      animation:"floatUp 1s ease forwards",
      zIndex:9998, pointerEvents:"none", whiteSpace:"nowrap",
    }}>{text}</div>
  );
}

// ── LOADING SCREEN ────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: G.bg }}>
      <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 36, letterSpacing: 3, marginTop: 16, color: G.ink }}>RONGOE</div>
      <div style={{ fontSize: 14, color: G.brown, marginTop: 8 }}>Laden...</div>
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("home");
  const [players, setPlayers] = useState([]);
  const [matchDates, setMatchDates] = useState(DEFAULT_DATES);
  const [avail, setAvail] = useState({});
  const [sched, setSched] = useState(null);
  const [activePlayer, setActivePlayer] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [toast, setToast] = useState(null);
  const [adminTab, setAdminTab] = useState("schedule");
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPwInput, setAdminPwInput] = useState("");
  const [adminPwError, setAdminPwError] = useState(false);
  const [floatText, setFloatText] = useState(null);
  const [playerStats, setPlayerStats] = useState({});
  const [comicBursts, setComicBursts] = useState([]);
  const [competitionData, setCompetitionData] = useState(COMPETITION_INFO);
  const [competitionRefreshing, setCompetitionRefreshing] = useState(false);
  const [motmVotes, setMotmVotes] = useState({});
  /** match_date -> { [playerId string]: true } */
  const [matchPresence, setMatchPresence] = useState({});
  const [datesNeedSchedule, setDatesNeedSchedule] = useState(false);

  function showFloat(text, color) {
    setFloatText({ text, color });
    setTimeout(() => setFloatText(null), 1000);
  }

  function handlePlayerTileClick(player) {
    if ((player?.name || "").trim().toLowerCase() === "jurre") {
      showFloat("67!", G.gold);
    }
  }

  function buildCompetitionPatch(parsed, refreshedAt, sourceKind) {
    const topTeams = (parsed.topTeams || []).length
      ? parsed.topTeams
      : parsed.standings.slice(0, 3).map(t => ({ pos: t.pos, club: t.club, played: t.played, won: t.won, points: t.points }));
    const prefix = sourceKind === "live" ? "Live van Powerleague · " : "Uit cache · ";
    return {
      standings: parsed.standings,
      topTeams,
      nextGames: parsed.nextGames,
      lastRoundLabel: parsed.lastRoundLabel,
      lastRoundResults: parsed.lastRoundResults,
      updatedLabel: prefix + refreshedAt,
    };
  }

  async function refreshCompetitionData({ silent = false } = {}) {
    if (competitionRefreshing) return;
    setCompetitionRefreshing(true);
    const refreshedAt = new Date().toLocaleString("nl-NL");
    const sourceUrl = competitionData.sourceUrl;

    try {
      let liveParsed = null;
      let feedParsed = null;
      let liveErr = null;
      let feedErr = null;

      const livePromise = fetchCompetitionSnapshot(sourceUrl)
        .then(text => parseCompetitionSnapshot(text))
        .catch(err => {
          liveErr = err;
          return null;
        });

      const feedPromise = fetchCompetitionFromFeed().catch(err => {
        feedErr = err;
        return null;
      });

      if (silent) {
        [liveParsed, feedParsed] = await Promise.all([livePromise, feedPromise]);
      } else {
        liveParsed = await livePromise;
        if (!liveParsed || liveParsed.standings.length < 6 || liveParsed.nextGames.length < 1) {
          feedParsed = await feedPromise;
        }
      }

      const { payload, source } = pickFresherCompetitionPayload(liveParsed, feedParsed);
      if (!payload || payload.standings.length < 6 || payload.nextGames.length < 1) {
        throw liveErr || feedErr || new Error("Geen geldige competitiedata");
      }

      setCompetitionData(prev => ({
        ...prev,
        ...buildCompetitionPatch(payload, refreshedAt, source),
      }));

      if (!silent) {
        if (source === "live") notify("Competitiedata ververst van Powerleague!");
        else notify("Competitie geladen uit cache (live bron niet bereikbaar).");
      }
    } catch (err) {
      console.error("Competition refresh error:", err);
      if (!silent) notify("Verversen mislukt. Check je internet en probeer opnieuw.", true);
    } finally {
      setCompetitionRefreshing(false);
    }
  }

  useEffect(() => {
    refreshCompetitionData({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      refreshCompetitionData({ silent: true });
    }, COMPETITION_AUTO_REFRESH_MS);
    function refreshWhenActive() {
      if (document.visibilityState === "visible") {
        refreshCompetitionData({ silent: true });
      }
    }
    document.addEventListener("visibilitychange", refreshWhenActive);
    window.addEventListener("focus", refreshWhenActive);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshWhenActive);
      window.removeEventListener("focus", refreshWhenActive);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loading) return;
    const scrapedDates = generateMatchDatesFromCompetition(competitionData);
    if (!scrapedDates.length) return;
    const todayKey = new Date().toISOString().slice(0, 10);
    // A new Powerleague season starts with a clean roster calendar. Keep the
    // already-played dates from this season, rather than carrying S38 dates
    // forward from Supabase, and combine them with the live future fixtures.
    const historicalDates = DEFAULT_DATES.filter(dateObj => {
      const date = typeof dateObj === "string" ? dateObj : dateObj.date;
      return date < todayKey;
    });
    const futureScrapedDates = scrapedDates.filter(dateObj => dateObj.date >= todayKey);
    if (!futureScrapedDates.length) return;
    const merged = [...historicalDates, ...futureScrapedDates]
      .filter((item, index, all) => {
        const date = typeof item === "string" ? item : item.date;
        return all.findIndex(candidate => (typeof candidate === "string" ? candidate : candidate.date) === date) === index;
      })
      .sort((a, b) => (typeof a === "string" ? a : a.date).localeCompare(typeof b === "string" ? b : b.date));
    const signature = item => {
      const date = typeof item === "string" ? item : item.date;
      const count = typeof item === "string" ? 1 : (item.match_count || 1);
      return `${date}:${count}`;
    };
    const currentSignature = matchDates.map(signature).join(",");
    const mergedSignature = merged.map(signature).join(",");
    if (currentSignature !== mergedSignature) {
      saveMatchDates(merged).then(() => notify("Nieuwe Powerleague-speeldata automatisch gesynchroniseerd."));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, competitionData.updatedLabel]);

  async function castMotmVote(voterId, targetId) {
    if (!voterId || !targetId || voterId === targetId) return;
    const roundKey = getThursdayRoundKey();
    const { error } = await db.from("motm_votes").upsert(
      {
        round_key: roundKey,
        voter_player_id: voterId,
        target_player_id: targetId,
      },
      { onConflict: "round_key,voter_player_id" }
    );
    if (error) {
      console.error("MOTM save error:", error);
      notify("Kon MOTM stem niet opslaan.", true);
      return;
    }
    setMotmVotes(prev => ({
      ...prev,
      [roundKey]: {
        ...(prev[roundKey] || {}),
        [voterId]: targetId,
      },
    }));
    notify("MOTM stem opgeslagen!");
  }

  function castPublicMotmVote(targetId) {
    return castMotmVote(PUBLIC_VOTER_ID, targetId);
  }

  const competitionUnlocked = true;
  const motmRoundKey = getThursdayRoundKey();
  const motmWeekLabel = getMotmWeekLabel(motmRoundKey);
  const motmVotesForRound = motmVotes[motmRoundKey] || {};
  const motmCountMap = Object.values(motmVotesForRound).reduce((acc, targetId) => {
    acc[targetId] = (acc[targetId] || 0) + 1;
    return acc;
  }, {});
  const motmRoundLeaderboard = Object.entries(motmCountMap)
    .sort((a, b) => b[1] - a[1])
    .map(([playerId, votes]) => ({
      player: players.find(p => String(p.id) === String(playerId)),
      votes,
    }))
    .filter(row => row.player);
  const motmWinnerId = Object.keys(motmCountMap).sort((a, b) => motmCountMap[b] - motmCountMap[a])[0];
  const motmWinner = players.find(p => String(p.id) === String(motmWinnerId)) || null;
  const motmWinsByPlayer = Object.entries(motmVotes).reduce((acc, [, votesForRound]) => {
    const winnerId = getRoundWinnerId(votesForRound);
    if (!winnerId) return acc;
    acc[winnerId] = (acc[winnerId] || 0) + 1;
    return acc;
  }, {});
  const motmSeasonTop3 = Object.entries(motmWinsByPlayer)
    .sort((a, b) => b[1] - a[1])
    .map(([playerId, wins]) => ({
      player: players.find(p => String(p.id) === String(playerId)),
      wins,
    }))
    .filter(row => row.player)
    .slice(0, 3);
  const motmSeasonLeaderId = Object.keys(motmWinsByPlayer).sort((a, b) => motmWinsByPlayer[b] - motmWinsByPlayer[a])[0];
  const motmSeasonLeader = players.find(p => String(p.id) === String(motmSeasonLeaderId)) || null;

  function showComicBurst(words = ["BAM"]) {
    const burstId = Date.now() + Math.random();
    const normalized = words.filter(Boolean).slice(0, 3);
    const items = normalized.map((word, idx) => ({
      word,
      x: 18 + Math.random() * 64,
      y: 18 + Math.random() * 58,
      offset: idx * 110,
      scale: 0.82 + Math.random() * 0.36,
    }));
    setComicBursts(prev => [...prev, { id: burstId, items }]);
    setTimeout(() => {
      setComicBursts(prev => prev.filter(b => b.id !== burstId));
    }, 1200);
  }

  const ADMIN_PASSWORD = "gloryboyz";

  // ── LOAD ALL DATA FROM SUPABASE ──────────────────────────────────────────────
  useEffect(() => {
    // Supabase may be paused or temporarily unreachable. Never keep the app on
    // the splash screen indefinitely: after four seconds, open with the local
    // S41 players, dates and competition feed. Live database data can still
    // replace these defaults if the request completes later.
    const fallbackTimer = setTimeout(() => {
      setPlayers(current => current.length ? current : DEFAULT_PLAYERS);
      setLoading(false);
    }, 4000);

    async function loadAll() {
      try {
        // Load players
        const { data: pData } = await db.from("players").select("*").order("sort_order");
        if (pData && pData.length > 0) {
          setPlayers(pData);
        } else {
          // First run: seed default players
          await db.from("players").insert(DEFAULT_PLAYERS);
          setPlayers(DEFAULT_PLAYERS);
        }

        // Load match dates
        const { data: dData } = await db.from("match_dates").select("*").order("sort_order");
        let loadedDates = [];
        if (dData && dData.length > 0) {
          const rawDates = dData.map(d => ({ date: d.date, match_count: d.match_count || 1 }));
          loadedDates = normalizeMatchDates(rawDates);
          setMatchDates(loadedDates);
          const rawSignature = rawDates.map(d => `${d.date}:${d.match_count}`).join(",");
          const normalizedSignature = loadedDates.map(d => `${d.date}:${d.match_count}`).join(",");
          if (rawSignature !== normalizedSignature) {
            await replaceStoredMatchDates(loadedDates);
          }
        } else {
          // Seed default dates
          await replaceStoredMatchDates(DEFAULT_DATES);
          loadedDates = DEFAULT_DATES;
          setMatchDates(DEFAULT_DATES);
        }

        // Load availability
        const { data: aData } = await db.from("availability").select("*");
        if (aData && aData.length > 0) {
          const availObj = {};
          aData.forEach(row => {
            if (!availObj[row.player_id]) availObj[row.player_id] = {};
            // Support both old (date_index) and new (date_string) formats
            let key = row.date_string;
            if (!key && typeof row.date_index === 'number' && loadedDates[row.date_index]) {
              key = loadedDates[row.date_index].date;
            }
            if (!key) {
              key = String(row.date_index);
            }
            if (/^\d{4}-\d{2}-\d{2}$/.test(key)) key = normalizeMatchDateKey(key);
            availObj[row.player_id][key] = row.is_free;
          });
          setAvail(availObj);
        }

        // Load schedule
        const { data: sData } = await db.from("schedule").select("*");
        if (sData && sData.length > 0) {
          const schedObj = {};
          let scheduleWasCorrected = false;
          sData.forEach(row => {
            const date = normalizeMatchDateKey(row.date);
            if (date !== row.date) scheduleWasCorrected = true;
            schedObj[date] = { ...row.data, date };
          });
          setSched(schedObj);
          if (scheduleWasCorrected) {
            await db.from("schedule").delete().neq("date", "____");
            await db.from("schedule").insert(
              Object.entries(schedObj).map(([date, data]) => ({ date, data }))
            );
          }
        }

        // Load player stats (shared cross-device via Supabase)
        const { data: psData, error: psErr } = await db.from("player_stats").select("*");
        if (!psErr && psData) {
          const statsObj = {};
          psData.forEach(row => {
            statsObj[row.player_id] = {
              goals: row.goals || 0,
              assists: row.assists || 0,
            };
          });
          setPlayerStats(statsObj);
        }

        // Load MOTM votes (shared cross-device via Supabase)
        const { data: mvData, error: mvErr } = await db
          .from("motm_votes")
          .select("round_key,voter_player_id,target_player_id")
          .gte("round_key", MOTM_SEASON_RESET_DATE);
        if (!mvErr && mvData) {
          const votesObj = {};
          mvData.forEach(row => {
            const round = row.round_key;
            if (!votesObj[round]) votesObj[round] = {};
            votesObj[round][row.voter_player_id] = row.target_player_id;
          });
          setMotmVotes(votesObj);
        }

        const { data: mpData, error: mpErr } = await db.from("match_presence").select("match_date,player_id");
        if (!mpErr && Array.isArray(mpData)) {
          const mp = {};
          mpData.forEach(row => {
            const d = normalizeMatchDateKey(row.match_date);
            const pid = String(row.player_id);
            if (!mp[d]) mp[d] = {};
            mp[d][pid] = true;
          });
          setMatchPresence(mp);
        } else if (mpErr) {
          console.warn("match_presence niet geladen (optionele tabel):", mpErr.message || mpErr);
        }
      } catch (e) {
        console.error("Load error:", e);
      }
      setLoading(false);
    }
    loadAll().finally(() => clearTimeout(fallbackTimer));
    return () => clearTimeout(fallbackTimer);
  }, []);

  function notify(msg, err) {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 3000);
  }

  function tryAdminLogin() {
    if (adminPwInput === ADMIN_PASSWORD) {
      setAdminUnlocked(true);
      setAdminPwError(false);
      setAdminPwInput("");
      setView("admin");
    } else {
      setAdminPwError(true);
      setTimeout(() => setAdminPwError(false), 1500);
      setAdminPwInput("");
    }
  }

  function handleNavClick(id) {
    if (id === "admin" && !adminUnlocked) {
      setView("adminlogin");
    } else {
      setView(id);
    }
  }

  // ── TOGGLE AVAILABILITY ──────────────────────────────────────────────────────
  async function toggleAvail(pid, date) {
    const newVal = !avail[pid]?.[date];
    setAvail(prev => ({
      ...prev,
      [pid]: { ...(prev[pid] || {}), [date]: newVal }
    }));
    const di = matchDates.findIndex(d => (typeof d === "string" ? d : d.date) === date);
    if (di >= 0) {
      await db.from("availability").upsert({ player_id: pid, date_index: di, is_free: newVal });
    }
    if (sched?.[date] && !sched[date].cancelled) {
      const changedEntry = { ...sched[date], needsRegeneration: true, changedAt: new Date().toISOString() };
      setSched(prev => ({ ...prev, [date]: changedEntry }));
      await db.from("schedule").upsert({ date, data: changedEntry });
    }
    notify("Voorkeur aangepast. De admin ziet dat het rooster vernieuwd moet worden.");
  }

  // ── GENERATE & SAVE SCHEDULE ─────────────────────────────────────────────────
  async function genSchedule(datesOverride) {
    const datesForSchedule = Array.isArray(datesOverride) ? datesOverride : matchDates;
    const cancelledDates = new Set(
      Object.entries(sched || {}).filter(([, entry]) => entry?.cancelled).map(([date]) => date)
    );
    const newSched = buildSchedule(players, avail, datesForSchedule, cancelledDates);
    setSched(newSched);
    setDatesNeedSchedule(false);
    const rows = Object.entries(newSched).map(([date, data]) => ({ date, data }));
    await db.from("schedule").delete().neq("date", "____");
    await db.from("schedule").insert(rows);
    showFloat("KAPOW!", G.red);
    showComicBurst(["RONGOE", "BAM"]);
    notify("RONGOE! Rooster gemaakt!");
  }

  // ── SAVE PLAYER NAME ─────────────────────────────────────────────────────────
  async function savePlayerName(id, name) {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, name } : p));
    if (activePlayer?.id === id) setActivePlayer(prev => ({ ...prev, name }));
    await db.from("players").update({ name }).eq("id", id);
  }

  async function updatePlayerInjuryStatus(id, status) {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, injury_status: status } : p));
    if (activePlayer?.id === id) setActivePlayer(prev => ({ ...prev, injury_status: status }));
    await db.from("players").update({ injury_status: status }).eq("id", id);
    notify(status === "injured" ? "Speler als geblesseerd gemarkeerd" : "Speler is weer fit!", false);
  }

  async function updatePlayerStats(id, goals, assists) {
    const prevGoals = playerStats[id]?.goals || 0;
    const prevAssists = playerStats[id]?.assists || 0;
    const g = Math.max(0, Number(goals) || 0);
    const a = Math.max(0, Number(assists) || 0);
    setPlayerStats(prev => ({ ...prev, [id]: { goals: g, assists: a } }));
    if (g > prevGoals) {
      showFloat("SIUUUUU!!", G.gold);
      showComicBurst(["BAM", "POW"]);
    }
    if (a > prevAssists) {
      showFloat("ASSIST!", G.blue);
      showComicBurst(["ZAP"]);
    }
    await db.from("player_stats").upsert({ player_id: id, goals: g, assists: a });
  }

  // ── ADD PLAYER ───────────────────────────────────────────────────────────────
  async function addPlayer(name, role) {
    const newId = Date.now();
    const newPlayer = { id: newId, name, role, sort_order: players.length };
    setPlayers(prev => [...prev, newPlayer]);
    await db.from("players").insert(newPlayer);
    await db.from("player_stats").upsert({ player_id: newId, goals: 0, assists: 0 });
    showComicBurst(["BAM"]);
  }

  // ── REMOVE PLAYER ────────────────────────────────────────────────────────────
  async function removePlayer(id) {
    setPlayers(prev => prev.filter(p => p.id !== id));
    setAvail(prev => { const n = { ...prev }; delete n[id]; return n; });
    setPlayerStats(prev => { const n = { ...prev }; delete n[id]; return n; });
    await db.from("players").delete().eq("id", id);
    await db.from("availability").delete().eq("player_id", id);
    await db.from("player_stats").delete().eq("player_id", id);
    const { error: mpDelErr } = await db.from("match_presence").delete().eq("player_id", id);
    if (mpDelErr) console.warn("match_presence delete:", mpDelErr);
    showComicBurst(["POW"]);
  }

  // ── SAVE MATCH DATES ─────────────────────────────────────────────────────────
  async function saveMatchDates(dates) {
    const normalizedDates = normalizeMatchDates(dates);
    setMatchDates(normalizedDates);
    setDatesNeedSchedule(true);
    await replaceStoredMatchDates(normalizedDates);
  }

  async function toggleMatchPresence(matchDate, playerId, desiredPresence) {
    const pidStr = String(playerId);
    const wasPresent = !!matchPresence[matchDate]?.[pidStr];
    const willBePresent = typeof desiredPresence === "boolean" ? desiredPresence : !wasPresent;
    setMatchPresence(prev => ({
      ...prev,
      [matchDate]: { ...(prev[matchDate] || {}), [pidStr]: willBePresent },
    }));
    const query = !willBePresent
      ? db.from("match_presence").delete().eq("match_date", matchDate).eq("player_id", playerId)
      : db.from("match_presence").upsert(
        { match_date: matchDate, player_id: playerId },
        { onConflict: "match_date,player_id" }
      );
    const { error } = await query;
    if (error) {
      console.error("match_presence upsert:", error);
      notify("Kon bevestiging niet opslaan. Controleer of de tabel match_presence bestaat in Supabase.", true);
      setMatchPresence(prev => {
        const n = { ...prev };
        const inner = { ...(n[matchDate] || {}) };
        if (wasPresent) inner[pidStr] = true;
        else delete inner[pidStr];
        n[matchDate] = inner;
        return n;
      });
      return;
    }
    showFloat(willBePresent ? "AANWEZIG!" : "AFWEZIG!", willBePresent ? G.green : G.orange);
  }

  function mySchedule(pid) {
    if (!sched) return [];
    return matchDates.map((dateObj, i) => {
      const date = typeof dateObj === "string" ? dateObj : dateObj.date;
      const e = sched[date];
      const playing = e && (e.keeper?.id === pid || e.players?.some(p => p.id === pid));
      const matchCount = typeof dateObj === "string" ? 1 : Math.max(1, Number(dateObj.match_count) || 1);
      return { date, i, playing, cancelled: !!e?.cancelled, matchCount, entry: e };
    });
  }

  const nextRosterInfo = useMemo(() => {
    const nm = getNextRosterMatch(matchDates, sched);
    if (!nm) return null;
    const playerIds = rosterPlayerIdsFromEntry(nm.entry);
    if (!playerIds.length) return null;
    const ideal = idealRosterHeadcount(players, avail, nm.date);
    const entry = nm.entry;
    const matchDateEntry = matchDates.find(item => (typeof item === "string" ? item : item.date) === nm.date);
    const matchCount = typeof matchDateEntry === "string" ? 1 : (matchDateEntry?.match_count || 1);
    const actual = (entry.keeper ? 1 : 0) + (entry.players?.length || 0);
    const shortBy = Math.max(0, ideal - actual);
    return { date: nm.date, playerIds, shortBy, ideal, actual, matchCount };
  }, [matchDates, sched, players, avail]);

  const availabilityChanges = useMemo(() => {
    if (!sched) return [];
    return matchDates.filter(dateObj => {
      const date = typeof dateObj === "string" ? dateObj : dateObj.date;
      const entry = sched[date];
      if (!entry || entry.cancelled) return false;
      if (entry.needsRegeneration) return true;
      if (!Array.isArray(entry.requestedFreeIds)) return false;
      const current = players
        .filter(player => !!avail[player.id]?.[date])
        .map(player => String(player.id))
        .sort();
      return current.join(",") !== entry.requestedFreeIds.join(",");
    }).map(dateObj => typeof dateObj === "string" ? dateObj : dateObj.date);
  }, [sched, matchDates, players, avail]);
  const scheduleDatesMismatch = !!sched && matchDates.some(dateObj => {
    const date = typeof dateObj === "string" ? dateObj : dateObj.date;
    return !sched[date];
  });
  const rosterNeedsRegeneration = datesNeedSchedule || scheduleDatesMismatch || availabilityChanges.length > 0;

  async function toggleCancelledMatch(date) {
    const alreadyCancelled = !!sched?.[date]?.cancelled;
    const existingCancelledDate = Object.entries(sched || {}).find(([d, entry]) => d !== date && entry?.cancelled)?.[0];
    if (!alreadyCancelled && existingCancelledDate) {
      notify(`De baaldag is al ingezet op ${fmtDate(existingCancelledDate)}.`, true);
      return;
    }
    const cancelledDates = new Set(
      Object.entries(sched || {}).filter(([, entry]) => entry?.cancelled).map(([d]) => d)
    );
    if (alreadyCancelled) cancelledDates.delete(date);
    else cancelledDates.add(date);
    const newSched = buildSchedule(players, avail, matchDates, cancelledDates);
    setSched(newSched);
    const rows = Object.entries(newSched).map(([matchDate, data]) => ({ date: matchDate, data }));
    await db.from("schedule").delete().neq("date", "____");
    await db.from("schedule").insert(rows);
    notify(alreadyCancelled ? "Baaldag teruggedraaid; verdeling opnieuw berekend." : "Baaldag ingezet; skips eerlijk herverdeeld.");
  }

  const navItems = [
    { id: "home",   label: "SPELERS", icon: "" },
    { id: "roster", label: "ROOSTER", icon: "" },
    { id: "competition", label: "COMPETITIE", icon: "" },
  ];

  if (loading) return <><style>{css}</style><LoadingScreen /></>;

  return (
    <>
      <style>{css}</style>
      <div className="htbg" style={{ minHeight: "100vh" }}>
        {floatText && <FloatText text={floatText.text} color={floatText.color} />}
        {comicBursts.map(burst => (
          <div key={burst.id} style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9996 }}>
            {burst.items.map((item, idx) => (
              <ComicPop
                key={item.word + idx}
                word={item.word}
                style={{
                  position: "absolute",
                  left: item.x + "%",
                  top: item.y + "%",
                  transform: "translate(-50%, -50%) scale(" + item.scale + ")",
                  animationDelay: item.offset + "ms",
                }}
              />
            ))}
          </div>
        ))}
        {toast && (
          <div className="anim-kapow" style={{
            position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
            background: toast.err ? G.red : G.gold, color: G.ink,
            padding: "10px 28px", border: "3px solid " + G.ink, borderRadius: 10,
            fontFamily: "Bangers, cursive", fontSize: 20, letterSpacing: 2,
            boxShadow: "0 10px 24px rgba(0,0,0,0.35)", zIndex: 9999, whiteSpace: "nowrap",
          }}>{toast.msg}</div>
        )}

        <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 14px 100px" }}>
          {/* HEADER */}
          <header style={{ textAlign: "center", padding: "28px 0 18px" }}>
            <div style={{ display: "inline-flex", flexDirection:"column", alignItems: "center", gap: 6, position: "relative" }}>
              <div style={{
                fontFamily:"Bangers, cursive",
                fontSize:28,
                letterSpacing:2,
                color:"#f5d48e",
                textTransform:"uppercase",
                textShadow:"-1px -1px 0 #0d1118, 1px -1px 0 #0d1118, -1px 1px 0 #0d1118, 1px 1px 0 #0d1118",
                lineHeight:1
              }}>GLORYBOYZ FC</div>
              <div className="kapow-wrap anim-popin">
                <span className="kapow-shape" />
                <span className="kapow-text">RONGOE!</span>
              </div>
              <div style={{
                fontFamily:"'Bebas Neue', sans-serif",
                fontSize:22,
                letterSpacing:4,
                color:"#ffe9bf",
                textTransform:"uppercase",
                textShadow:"0 2px 8px rgba(0,0,0,0.45)",
                lineHeight:1
              }}>SPEELROOSTER APP</div>
            </div>
          </header>

          {/* NAV */}
          <div style={{ display:"flex", flexDirection:"column", gap:4, marginBottom:24 }}>
            <div style={{ display:"flex", gap:8, justifyContent:"center", flexWrap:"wrap" }}>
            {navItems.map(n => {
              const isAdminBtn = n.id === "admin";
              const isActive = view === n.id || (n.id === "admin" && view === "adminlogin");
              return (
                <button key={n.id} onClick={() => handleNavClick(n.id)} style={{
                  fontFamily:"Bangers, cursive", fontSize:27, letterSpacing:1.1,
                  padding:"9px 20px", borderRadius:10,
                  border:"2px solid "+(isAdminBtn && !adminUnlocked ? "#999" : G.ink),
                  background: isActive ? G.gold : G.paperSoft,
                  boxShadow: isActive ? "0 4px 12px rgba(37, 23, 15, 0.22)" : "0 3px 9px rgba(37, 23, 15, 0.14)",
                  cursor:"pointer", opacity: isAdminBtn && !adminUnlocked ? 0.75 : 1,
                  display:"flex", alignItems:"center", gap:6,
                  color: isActive ? "#121722" : "#f2f5ff",
                }} className="nav-kapow">
                  {isAdminBtn && !adminUnlocked && <span>●</span>}
                  <span>{n.label}</span>
                </button>
              );
            })}
            {activePlayer && (
              <button onClick={() => setView("player")} style={{
                fontFamily:"Bangers, cursive", fontSize:27, letterSpacing:1.1,
                padding:"9px 20px", borderRadius:10, border:"2px solid "+G.green,
                background: view==="player" ? "rgba(63,218,139,0.25)" : G.paperSoft,
                boxShadow:"0 4px 12px rgba(49, 92, 68, 0.24)", cursor:"pointer",
                display:"flex", alignItems:"center", gap:6,
                color:"#f2f5ff",
              }} className="nav-kapow">
                <span style={{ maxWidth:90, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                  {activePlayer.name.toUpperCase()}
                </span>
              </button>
            )}
            </div>
            <div style={{ display:"flex", justifyContent:"flex-end" }}>
              <button
                onClick={() => handleNavClick("admin")}
                style={{
                  background:"transparent",
                  border:"none",
                  padding:0,
                  fontSize:11,
                  color:"#6c7b96",
                  textDecoration:"underline",
                  cursor:"pointer",
                  opacity:0.7,
                }}
              >
                admin
              </button>
            </div>
          </div>

          {/* VIEWS */}
          {view === "home" && (
            <HomeView
              players={players} setView={setView} setActivePlayer={setActivePlayer}
              avail={avail} sched={sched} matchDates={matchDates} playerStats={playerStats}
              onPlayerTileClick={handlePlayerTileClick}
              competitionData={competitionData}
              motmWeekLabel={motmWeekLabel}
              motmWinner={motmWinner}
              motmWinnerVotes={motmWinnerId ? motmCountMap[motmWinnerId] : 0}
              motmSeasonLeader={motmSeasonLeader}
              motmSeasonLeaderWins={motmSeasonLeaderId ? motmWinsByPlayer[motmSeasonLeaderId] : 0}
              motmSeasonTop3={motmSeasonTop3}
              motmVotesForRound={motmVotesForRound}
              onCastPublicMotmVote={castPublicMotmVote}
              nextRosterInfo={nextRosterInfo}
              matchPresence={matchPresence}
              onTogglePresence={toggleMatchPresence}
            />
          )}
          {view === "roster" && (
            <RosterView players={players} sched={sched} avail={avail} matchDates={matchDates} />
          )}
          {view === "competition" && (
            <CompetitionView
              competitionData={competitionData}
              competitionUnlocked={competitionUnlocked}
              refreshCompetitionData={refreshCompetitionData}
              competitionRefreshing={competitionRefreshing}
            />
          )}
          {view === "adminlogin" && (
            <AdminLogin adminPwInput={adminPwInput} setAdminPwInput={setAdminPwInput} adminPwError={adminPwError} tryAdminLogin={tryAdminLogin} />
          )}
          {view === "admin" && (
            <AdminView
              players={players} sched={sched} avail={avail} matchDates={matchDates}
              toggleAvail={toggleAvail} genSchedule={genSchedule}
              adminTab={adminTab} setAdminTab={setAdminTab}
              saveMatchDates={saveMatchDates}
              addPlayer={addPlayer} removePlayer={removePlayer} savePlayerName={savePlayerName}
              playerStats={playerStats} updatePlayerStats={updatePlayerStats}
              updatePlayerInjuryStatus={updatePlayerInjuryStatus}
              motmWeekLabel={motmWeekLabel}
              motmRoundVotesTotal={Object.values(motmVotesForRound).length}
              motmRoundLeaderboard={motmRoundLeaderboard}
              motmSeasonTop3={motmSeasonTop3}
              rosterNeedsRegeneration={rosterNeedsRegeneration}
              availabilityChanges={availabilityChanges}
              toggleCancelledMatch={toggleCancelledMatch}
              competitionData={competitionData}
              refreshCompetitionData={refreshCompetitionData}
              competitionRefreshing={competitionRefreshing}
            />
          )}
          {view === "player" && activePlayer && (
            <PlayerView
              player={activePlayer} players={players} sched={sched} avail={avail}
              matchDates={matchDates} toggleAvail={toggleAvail} mySchedule={mySchedule}
              playerStats={playerStats}
              competitionData={competitionData}
              competitionUnlocked={competitionUnlocked}
              motmWeekLabel={motmWeekLabel}
              motmVotesForRound={motmVotesForRound}
              motmWinner={motmWinner}
              motmWinnerVotes={motmWinnerId ? motmCountMap[motmWinnerId] : 0}
              motmSeasonLeader={motmSeasonLeader}
              motmSeasonLeaderWins={motmSeasonLeaderId ? motmWinsByPlayer[motmSeasonLeaderId] : 0}
              onCastMotmVote={castMotmVote}
            />
          )}
        </div>
      </div>
    </>
  );
}

// ── HOME VIEW ─────────────────────────────────────────────────────────────────
function HomeView({ players, setView, setActivePlayer, avail, sched, matchDates, playerStats, onPlayerTileClick, competitionData, motmWeekLabel, motmWinner, motmWinnerVotes, motmSeasonLeader, motmSeasonLeaderWins, motmSeasonTop3, motmVotesForRound, onCastPublicMotmVote, nextRosterInfo, matchPresence, onTogglePresence }) {
  const comicTileGradients = [
    "linear-gradient(160deg, #57b8ff, #318fdb)",
    "linear-gradient(160deg, #ffb347, #f48a1f)",
    "linear-gradient(160deg, #7a6bff, #5646e8)",
    "linear-gradient(160deg, #ff7a6b, #e55143)",
    "linear-gradient(160deg, #4edb9a, #2faa76)",
    "linear-gradient(160deg, #f06de0, #cb4fbc)",
  ];
  const topGoalsPlayer = [...players].sort((a, b) => (playerStats[b.id]?.goals || 0) - (playerStats[a.id]?.goals || 0))[0];
  const topAssistsPlayer = [...players].sort((a, b) => (playerStats[b.id]?.assists || 0) - (playerStats[a.id]?.assists || 0))[0];
  const topGoals = [...players]
    .map(p => ({ ...p, value: playerStats[p.id]?.goals || 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const topAssists = [...players]
    .map(p => ({ ...p, value: playerStats[p.id]?.assists || 0 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const [publicChoice, setPublicChoice] = useState("");
  const [publicVoteOpen, setPublicVoteOpen] = useState(false);
  const publicCurrentVote = motmVotesForRound?.[PUBLIC_VOTER_ID] || "";
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const upcomingClubMatches = (competitionData?.nextGames || [])
    ?.filter(m => m.home === "Glory Boyz FC" || m.away === "Glory Boyz FC")
    .filter(m => {
      const dt = parseNlDateTime(m.date, m.time);
      return dt ? dt >= todayStart : false;
    })
    .sort((a, b) => {
      const ta = parseNlDateTime(a.date, a.time)?.getTime() || 0;
      const tb = parseNlDateTime(b.date, b.time)?.getTime() || 0;
      return ta - tb;
    });
  const nextMatchDay = upcomingClubMatches[0]?.date || null;
  const nextClubMatches = nextMatchDay
    ? upcomingClubMatches.filter(match => match.date === nextMatchDay)
    : [];
  const lastGbResult = competitionData?.lastRoundResults?.find(
    r => r.home === "Glory Boyz FC" || r.away === "Glory Boyz FC"
  );
  const motmOpponent = lastGbResult
    ? (lastGbResult.home === "Glory Boyz FC" ? lastGbResult.away : lastGbResult.home)
    : null;

  return (
    <div>
      {nextClubMatches.length > 0 && (
        <Panel title={nextClubMatches.length > 1 ? "AANKOMENDE WEDSTRIJDEN" : "AANKOMENDE WEDSTRIJD"} color={G.green} icon="📅">
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {nextClubMatches.map((match, index) => {
              const opponent = match.home === "Glory Boyz FC" ? match.away : match.home;
              return (
                <Card key={`${match.date}-${match.time}-${match.home}-${match.away}`} style={{ padding:"12px 14px", background:G.paperSoft, boxShadow:"none" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                    <div>
                      {nextClubMatches.length > 1 && (
                        <div style={{ fontSize: 10, color: G.gold, fontWeight: 800, letterSpacing: 1, marginBottom: 3 }}>
                          WEDSTRIJD {index + 1} VAN {nextClubMatches.length}
                        </div>
                      )}
                      <div style={{ fontFamily:"Bangers, cursive", fontSize:24, letterSpacing:0.8 }}>
                        Glory Boyz FC <span style={{ fontWeight:700 }}>VS</span> {opponent}
                      </div>
                    </div>
                    <Tag bg={G.green}>{match.date} {match.time}</Tag>
                  </div>
                </Card>
              );
            })}
          </div>
          <div style={{ marginTop: 8, fontSize: 10, color: "#8fa3c2", textAlign: "right" }}>
            {competitionData.updatedLabel} · automatisch elk uur
          </div>
        </Panel>
      )}
      <PresenceSection
        players={players}
        nextRosterInfo={nextRosterInfo}
        matchPresence={matchPresence}
        onTogglePresence={onTogglePresence}
      />
      <Panel title="WIE BEN JIJ?" color={G.blue} icon="👤">
        {nextRosterInfo && sched && nextRosterInfo.shortBy > 0 && (
          <div
            style={{
              marginBottom: 10,
              padding: "8px 11px",
              borderRadius: 8,
              border: "1px solid rgba(212, 90, 74, 0.28)",
              background: "rgba(212, 90, 74, 0.06)",
              fontSize: 12,
              lineHeight: 1.55,
              color: "#b9a9a3",
            }}
          >
            Let op: volgens het rooster staan er nu <strong style={{ color: "#c9a89e" }}>{nextRosterInfo.actual}</strong> spelers voor{" "}
            <strong style={{ color: "#c9a89e" }}>{fmtDate(nextRosterInfo.date)}</strong> op de lijst; bij een volle opstelling zouden dat{" "}
            <strong style={{ color: "#c9a89e" }}>{nextRosterInfo.ideal}</strong> zijn ({nextRosterInfo.shortBy === 1 ? "1 iemand" : `${nextRosterInfo.shortBy} mensen`} te weinig).
          </div>
        )}
        <div className="home-player-grid">
          {players.map((p, i) => {
            const tileBg = comicTileGradients[i % comicTileGradients.length];
            return (
              <button key={p.id} onClick={() => { onPlayerTileClick?.(p); setActivePlayer(p); setView("player"); }} className="card-hover btn-press anim-slidein comic-tile" style={{ animationDelay:(i*0.06)+"s",
                width:"100%",
                background: tileBg, border:"2px solid #0d1118", borderRadius:14,
                boxShadow:"0 10px 20px rgba(0,0,0,0.30), 3px 3px 0 #0d1118", padding:"12px 8px", cursor:"pointer",
                display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6,
                aspectRatio:"1 / 1",
              }}>
                <span style={{
                  display:"inline-flex", alignItems:"center", justifyContent:"center",
                  minWidth:62, height:30, padding:"0 9px",
                  border:"2px solid #0d1118", borderRadius:999,
                  background:"rgba(255,255,255,0.35)",
                  fontFamily:"Bangers, cursive", fontSize:15, letterSpacing:0.6, color:"#0d1118",
                  boxShadow:"2px 2px 0 #0d1118"
                }}>{p.role === "keeper" ? "KEEPER" : "VELD"}</span>
                <span style={{
                  fontFamily:"Bangers, cursive", fontSize:29, letterSpacing:0.6, lineHeight:1,
                  textAlign:"center", color:"#f9fbff", textShadow:"0 2px 6px rgba(0,0,0,0.35)"
                }}>{p.name}</span>
              </button>
            );
          })}
        </div>
        <div style={{ marginTop:10 }}>
          <button
            onClick={() => setPublicVoteOpen(v => !v)}
            className="card-hover btn-press anim-slidein comic-tile"
            style={{
              width:"100%",
              background:"linear-gradient(160deg, #8893a7, #616e86)",
              border:"2px solid #0d1118",
              borderRadius:14,
              boxShadow:"0 10px 20px rgba(0,0,0,0.30), 3px 3px 0 #0d1118",
              padding:"14px 12px",
              cursor:"pointer",
              display:"flex",
              flexDirection:"column",
              alignItems:"stretch",
              gap:10,
              textAlign:"center"
            }}
          >
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ fontFamily:"Bangers, cursive", fontSize:30, letterSpacing:1, color:"#f9fbff" }}>PUBLIEK</span>
            </div>
            {publicVoteOpen && (
              <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                <select
                  value={publicChoice}
                  onChange={e => setPublicChoice(e.target.value)}
                  onClick={e => e.stopPropagation()}
                  style={{ border:"1.5px solid "+G.line, borderRadius:8, background:G.paperSoft, color:G.ink, padding:"6px 8px", fontSize:12, minWidth:190 }}
                >
                  <option value="">Kies MOTM (publiek)...</option>
                  {players.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <Btn
                  small
                  bg={G.blue}
                  disabled={!publicChoice}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!publicChoice) return;
                    onCastPublicMotmVote(Number(publicChoice));
                    setPublicChoice("");
                    setPublicVoteOpen(false);
                  }}
                >
                  STEM ALS PUBLIEK
                </Btn>
                {publicCurrentVote && (
                  <span style={{ fontSize:11, color:"#9fd0ff" }}>
                    Publiek stem: {players.find(p => String(p.id) === String(publicCurrentVote))?.name || "onbekend"}
                  </span>
                )}
              </div>
            )}
          </button>
        </div>
      </Panel>

      <Panel title="BESCHIKBAARHEID" color={G.red} icon="🗓️">
        <Card style={{ padding:"12px 14px", background:G.paperSoft, boxShadow:"none" }}>
          <p style={{ fontSize:13, lineHeight:1.7 }}>
            Selecteer jouw profiel hierboven om je <strong>vrije-dag voorkeuren</strong> in te geven.
            De admin verwerkt dit in het rooster.
            {sched ? " ✅ Er is al een rooster!" : " ⏳ Nog geen rooster."}
          </p>
        </Card>
      </Panel>

      <Panel title="TOPSTATS" color={G.orange} icon="🏆">
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))", gap:10 }}>
          <Card color={G.blue} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(79,159,224,0.22), rgba(79,159,224,0.08))" }}>
            <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#cfe8ff", fontWeight:800 }}>Topscorer</div>
            <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
              {topGoals.map((p, idx) => (
                <div key={p.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                  <span style={{ fontFamily:"Bangers, cursive", fontSize:20, lineHeight:1 }}><span style={{ color:"#9ec9f7", marginRight:6 }}>#{idx+1}</span>{p.name}</span>
                  <span style={{ fontWeight:800, color:"#d9ecff" }}>{p.value}</span>
                </div>
              ))}
              {topGoals.length === 0 && <div style={{ marginTop:4, fontWeight:700, color:"#9ec9f7" }}>Nog geen data</div>}
            </div>
          </Card>
          <Card color={G.gold} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(215,173,91,0.24), rgba(215,173,91,0.10))" }}>
            <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#ffe8b8", fontWeight:800 }}>Assistkoning</div>
            <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
              {topAssists.map((p, idx) => (
                <div key={p.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                  <span style={{ fontFamily:"Bangers, cursive", fontSize:20, lineHeight:1 }}><span style={{ color:"#ffe1a0", marginRight:6 }}>#{idx+1}</span>{p.name}</span>
                  <span style={{ fontWeight:800, color:"#fff3d5" }}>{p.value}</span>
                </div>
              ))}
              {topAssists.length === 0 && <div style={{ marginTop:4, fontWeight:700, color:"#ffe1a0" }}>Nog geen data</div>}
            </div>
          </Card>
        </div>
      </Panel>

      <Panel title="MOTM" color={G.purple || G.blue} icon="⭐">
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))", gap:10 }}>
          <Card color={G.green} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(67,185,123,0.24), rgba(67,185,123,0.10))" }}>
            <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#d8ffe9", fontWeight:800 }}>
              {motmOpponent ? `Man of the Match vs ${motmOpponent}` : `Man of the Match (${motmWeekLabel})`}
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                <span style={{ fontFamily:"Bangers, cursive", fontSize:20, lineHeight:1, color:"#effff6" }}>
                  {motmWinner ? `#1 ${motmWinner.name}` : "Nog geen stemmen"}
                </span>
                <span style={{ fontWeight:800, color:"#d8ffe9" }}>
                  {motmWinner ? `${motmWinnerVotes}` : "-"}
                </span>
              </div>
            </div>
          </Card>

          <Card color={G.gold} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(215,173,91,0.24), rgba(215,173,91,0.10))" }}>
            <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#ffe8b8", fontWeight:800 }}>
              MVP stand
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
              {motmSeasonTop3.map((row, idx) => (
                <div key={row.player.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                  <span style={{ fontFamily:"Bangers, cursive", fontSize:20, lineHeight:1, color:"#fff3d5" }}>
                    <span style={{ color:"#ffe1a0", marginRight:6 }}>#{idx+1}</span>{row.player.name}
                  </span>
                  <span style={{ fontWeight:800, color:"#fff3d5" }}>{row.wins}x</span>
                </div>
              ))}
              {motmSeasonTop3.length === 0 && (
                <div style={{ marginTop:4, fontWeight:700, color:"#ffe1a0" }}>Nog geen leider</div>
              )}
            </div>
          </Card>
        </div>
      </Panel>
    </div>
  );
}

// ── PRESENCE VIEW ─────────────────────────────────────────────────────────────
function PresenceSection({ players, nextRosterInfo, matchPresence, onTogglePresence }) {
  if (!nextRosterInfo) return null;

  const presencePlayers = players;
  const presentCount = presencePlayers.filter(player =>
    matchPresence[nextRosterInfo.date]?.[String(player.id)] === true
  ).length;

  return (
    <Panel title="AANWEZIGHEID" color={G.green} icon="✅">
      <div style={{ display:"flex", justifyContent:"space-between", gap:8, alignItems:"center", marginBottom:10, flexWrap:"wrap" }}>
        <strong>{fmtDate(nextRosterInfo.date)}</strong>
        <span style={{ fontSize:11, color:"#9fb2ce" }}>{presentCount} van {presencePlayers.length} aanwezig</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
        {presencePlayers.map(player => {
          const isPresent = matchPresence[nextRosterInfo.date]?.[String(player.id)] === true;
          return (
            <Card key={player.id} style={{ padding:"8px 10px", background:G.paperSoft, boxShadow:"none" }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, flexWrap:"wrap" }}>
                <span style={{ fontFamily:"Bangers, cursive", fontSize:20, letterSpacing:.5 }}>{player.name}</span>
                <div style={{ display:"flex", gap:5 }}>
                  <button type="button" onClick={() => onTogglePresence(nextRosterInfo.date, player.id, true)} style={{
                    border:"1.5px solid "+G.green, borderRadius:7, padding:"6px 9px", cursor:"pointer",
                    background:isPresent ? G.green : "transparent", color:isPresent ? "#101820" : "#b8e8cc", fontWeight:800,
                  }}>✓ AANWEZIG</button>
                  <button type="button" onClick={() => onTogglePresence(nextRosterInfo.date, player.id, false)} style={{
                    border:"1.5px solid "+G.red, borderRadius:7, padding:"6px 9px", cursor:"pointer",
                    background:!isPresent ? G.red : "transparent", color:"#fff", fontWeight:800,
                  }}>✕ AFWEZIG</button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </Panel>
  );
}

// ── ROSTER VIEW ───────────────────────────────────────────────────────────────
function RosterView({ players, sched, avail, matchDates }) {
  const [openDate, setOpenDate] = useState(null);
  const today = new Date();
  const fieldPlayers = players.filter(p => p.role === "veld");

  if (!sched || Object.keys(sched).length === 0) return (
    <div style={{ textAlign:"center", padding:"60px 0" }}>
      <div style={{ fontFamily:"Bangers, cursive", fontSize:28, letterSpacing:3, marginTop:12, color:G.brown }}>NOG GEEN ROOSTER!</div>
      <div style={{ fontSize:14, marginTop:6 }}>De admin moet eerst een rooster genereren.</div>
    </div>
  );

  return (
    <div>
      <Panel title="WIE SPEELT WANNEER?" color={G.green} icon="📋">
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {matchDates.map((dateObj, i) => {
            const date = typeof dateObj === "string" ? dateObj : dateObj.date;
            const matchCount = typeof dateObj === "string" ? 1 : (dateObj.match_count || 1);
            const entry = sched[date];
            if (!entry) return null;
            const isOpen = openDate === date;
            const isPast = new Date(date+"T00:00:00") < today;
            const present = [entry.keeper,...(entry.players||[])].filter(Boolean);

            return (
              <button key={date} onClick={() => setOpenDate(isOpen ? null : date)} style={{
                width:"100%", textAlign:"left", cursor:"pointer",
                background: isOpen ? "rgba(255,154,61,0.14)" : G.paperSoft,
                border:"3px solid "+(isOpen ? G.orange : G.ink),
                borderRadius:10, boxShadow:"4px 4px 0 "+(isOpen ? G.orange : G.ink),
                padding:"12px 14px", opacity: isPast ? 0.65 : 1, color: G.ink,
              }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                    <div style={{
                      width:38, height:38, borderRadius:8, flexShrink:0,
                      background: isOpen ? G.gold : G.blue, border:"2.5px solid "+G.ink,
                      boxShadow:"2px 2px 0 "+G.ink, display:"flex", alignItems:"center", justifyContent:"center",
                      fontFamily:"Bangers, cursive", fontSize:20, color: isOpen ? G.ink : "white",
                    }}>{i+1}</div>
                    <div>
                      <div style={{ fontFamily:"Bangers, cursive", fontSize:18, letterSpacing:1 }}>{fmtDate(date)}</div>
                      <div style={{ fontSize:12, color: entry.cancelled ? G.red : "#c6d7ef", marginTop:1, fontWeight:600 }}>
                        {entry.cancelled ? "BAALDAG · WEDSTRIJD VERVALLEN" : `${matchCount} wedstrijd${matchCount === 1 ? "" : "en"} · ${present.length} aanwezig · ${entry.skipped?.length || 0} skippen`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <div style={{ display:"flex", gap:3 }}>
                      {fieldPlayers.map(p => (
                        <div key={p.id} title={p.name} style={{
                          width:9, height:9, borderRadius:"50%",
                          background: entry.players?.some(fp => fp.id===p.id) ? G.green : "#ddd",
                          border:"1.5px solid #999",
                        }}/>
                      ))}
                    </div>
                    <span style={{ fontFamily:"Bangers, cursive", fontSize:16, color:"#dbe7fa" }}>{isOpen?"▲":"▼"}</span>
                  </div>
                </div>
                {isOpen && entry.cancelled && (
                  <div style={{ marginTop:14, paddingTop:12, borderTop:"2px dashed "+G.line }}>
                    Deze ronde telt niet mee als gespeelde wedstrijd of als skip.
                  </div>
                )}
                {isOpen && !entry.cancelled && (
                  <div style={{ marginTop:14, paddingTop:12, borderTop:"2px dashed "+G.line }}>
                    <div style={{ marginBottom:10 }}>
                      <div style={{ fontFamily:"Bangers, cursive", fontSize:15, letterSpacing:1, color:G.green, marginBottom:7 }}>✓ AANWEZIG</div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                        {entry.keeper && <Tag bg={G.orange}>🧤 {entry.keeper.name}</Tag>}
                        {entry.players?.map(p => {
                          const forcedFree = entry.wantFreeCount >= 3 && entry.forcedFreePlayerIds?.includes(p.id);
                          return <Tag key={p.id} bg={forcedFree ? G.red : G.green}>⚽ {p.name}{forcedFree ? " ⚠️" : ""}</Tag>;
                        })}
                      </div>
                    </div>
                    {entry.skipped?.length > 0 && (
                      <div>
                        <div style={{ fontFamily:"Bangers, cursive", fontSize:15, letterSpacing:1, color:"#c7d5eb", marginBottom:7 }}>— SKIPT</div>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                          {entry.skipped.map(p => {
                            const had = avail[p.id]?.[date];
                            return <Tag key={p.id} bg={had?G.brown:"#aaa"}>{p.name}{had?" ⭐":""}</Tag>;
                          })}
                        </div>
                        <div style={{ fontSize:11, color:"#b7c6de", marginTop:6, fontStyle:"italic" }}>⭐ had voorkeur vrij · geen ster = aan de beurt</div>
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="AANWEZIGHEID OVERZICHT" color={G.brown} icon="📊">
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {players.map(p => {
            const activeDates = matchDates.filter(dateObj => {
              const date = typeof dateObj === "string" ? dateObj : dateObj.date;
              return sched[date] && !sched[date].cancelled;
            });
            const pc = activeDates.reduce((total, dateObj) => {
              const date = typeof dateObj === "string" ? dateObj : dateObj.date;
              const e = sched[date];
              const plays = e && (e.keeper?.id===p.id || e.players?.some(fp => fp.id===p.id));
              const count = typeof dateObj === "string" ? 1 : Math.max(1, Number(dateObj.match_count) || 1);
              return total + (plays ? count : 0);
            }, 0);
            const totalMatches = activeDates.reduce((total, dateObj) =>
              total + (typeof dateObj === "string" ? 1 : Math.max(1, Number(dateObj.match_count) || 1)), 0);
            const sc = totalMatches - pc;
            const pct = totalMatches ? Math.round((pc/totalMatches)*100) : 0;
            return (
              <Card key={p.id} style={{ padding:"10px 14px" }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span style={{ fontSize:16 }}>{p.role==="keeper"?"🧤":"⚽"}</span>
                    <span style={{ fontFamily:"Bangers, cursive", fontSize:17, letterSpacing:1 }}>{p.name}</span>
                  </div>
                  <div style={{ fontSize:13, fontWeight:700 }}>
                    <span style={{ color:G.green }}>{pc}×</span>
                    <span style={{ color:"#6f7a90" }}> / </span>
                    <span style={{ color:G.red }}>{sc}× skipt</span>
                  </div>
                </div>
                <div style={{ height:8, background:"#0f141f", borderRadius:4, border:"1.5px solid "+G.line, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:pct+"%", background:G.green, borderRadius:4 }}/>
                </div>
              </Card>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

// ── COMPETITION VIEW ──────────────────────────────────────────────────────────
function CompetitionView({ competitionData, competitionUnlocked, refreshCompetitionData, competitionRefreshing }) {
  const gb = competitionData.standings.find(t => t.club === "Glory Boyz FC");
  return (
    <div>
      <Panel title="COMPETITIE INFO" color={G.blue} icon="🏆">
        <Card style={{ padding: "12px 14px", background: G.paperSoft, boxShadow: "none" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
            <Tag bg={G.green}>ACTIEF</Tag>
            <Btn small bg={G.blue} onClick={refreshCompetitionData} disabled={competitionRefreshing}>
              {competitionRefreshing ? "⏳ VERVERSEN..." : "🔄 VERVERS COMPETITIEDATA"}
            </Btn>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            <div><strong>League:</strong> {competitionData.leagueName}</div>
            <div><strong>Locatie:</strong> {competitionData.city}</div>
            <div><strong>Veld:</strong> {competitionData.venue}</div>
            <div><strong>Format:</strong> {competitionData.format}</div>
            <div><strong>Speeldag:</strong> {competitionData.gameDay}</div>
            <div><strong>Kosten:</strong> {competitionData.gamePrice}</div>
          </div>
          <div style={{ marginTop: 10, fontSize: 12, color: "#b7c6de" }}>
            {competitionData.updatedLabel} · bron: <a href={competitionData.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "#9ec9f7" }}>Powerleague</a>
          </div>
        </Card>
      </Panel>

      {competitionUnlocked && <Panel title="GLORY BOYZ STATUS" color={G.orange} icon="⚽">
        <Card style={{ padding: "12px 14px", background: "linear-gradient(160deg, rgba(79,159,224,0.20), rgba(215,173,91,0.10))" }}>
          {gb ? (
            <>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                <Tag bg={G.blue}>Positie #{gb.pos}</Tag>
                <Tag bg={G.green}>Punten {gb.points}</Tag>
                <Tag bg={G.orange}>Doelsaldo {gb.gd}</Tag>
                <Tag bg={G.red}>W-G-V: {gb.won}-{gb.drawn}-{gb.lost}</Tag>
              </div>
              {(gb.pos === 1 || gb.pos === 8) && (
                <div style={{ marginTop: 4 }}>
                  {gb.pos === 1 && <Tag bg={G.green}>⬆ PROMOTIE</Tag>}
                  {gb.pos === 8 && <Tag bg={G.red}>⬇ DEGRADATIE</Tag>}
                </div>
              )}
            </>
          ) : (
            <div>Glory Boyz FC niet gevonden in de huidige stand.</div>
          )}
        </Card>
      </Panel>}

      {competitionUnlocked && <Panel title="VOLGENDE WEDSTRIJDEN" color={G.green} icon="📅">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {competitionData.nextGames.map((m, i) => (
            <Card key={m.date + m.time + i} style={{ padding: "10px 12px", background: G.paperSoft }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start" }}>
                <div style={{ fontFamily: "Bangers, cursive", fontSize: 18, letterSpacing: 0.6, fontWeight: 500, lineHeight: 1.3 }}>
                  <span style={{ fontWeight: 500 }}>{m.home}</span>
                  <span style={{ fontWeight: 700 }}> VS </span>
                  <span style={{ fontWeight: 500 }}>{m.away}</span>
                </div>
                <Tag bg={G.green}>{m.date} {m.time}</Tag>
              </div>
            </Card>
          ))}
        </div>
      </Panel>}

      {competitionUnlocked && <Panel title="STAND" color={G.brown} icon="📊">
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
            <thead>
              <tr>
                {["#", "Club", "P", "W", "G", "V", "GF", "GA", "GD", "Pts"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "7px 8px", fontFamily: "Bangers, cursive", fontSize: 16, letterSpacing: 1, borderBottom: "2px solid " + G.line }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {competitionData.standings.map(row => {
                const isGb = row.club === "Glory Boyz FC";
                return (
                  <tr key={row.club} style={{ background: isGb ? "rgba(79,159,224,0.14)" : "transparent", borderTop: "1px solid " + G.line }}>
                    <td style={{ padding: "6px 8px", fontWeight: 800 }}>{row.pos}</td>
                    <td style={{ padding: "6px 8px", fontWeight: isGb ? 800 : 600 }}>{row.club}</td>
                    <td style={{ padding: "6px 8px" }}>{row.played}</td>
                    <td style={{ padding: "6px 8px" }}>{row.won}</td>
                    <td style={{ padding: "6px 8px" }}>{row.drawn}</td>
                    <td style={{ padding: "6px 8px" }}>{row.lost}</td>
                    <td style={{ padding: "6px 8px" }}>{row.gf}</td>
                    <td style={{ padding: "6px 8px" }}>{row.ga}</td>
                    <td style={{ padding: "6px 8px" }}>{row.gd}</td>
                    <td style={{ padding: "6px 8px", fontWeight: 800 }}>{row.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>}

      {competitionUnlocked && <Panel title="LAATSTE SPEELRONDE" color={G.red} icon="🔥">
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 12, color: "#b7c6de", marginBottom: 2 }}>
            Laatste ronde: <strong>{competitionData.lastRoundLabel}</strong>
          </div>
          {competitionData.lastRoundResults.map((r, i) => {
            return (
              <Card key={`${r.home}-${r.away}-${i}`} style={{ padding: "10px 12px", background: G.paperSoft }}>
                <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                  <div style={{ display: "inline-flex", flexWrap: "nowrap", alignItems: "center", gap: "8px 10px", whiteSpace: "nowrap", lineHeight: 1.35, minHeight: "2.25rem" }}>
                    <span style={{ fontFamily: "Bangers, cursive", fontSize: 18, letterSpacing: 0.6, fontWeight: 500, flexShrink: 0 }}>{r.home}</span>
                    <span
                      style={{
                        fontFamily: "'Bebas Neue', sans-serif",
                        fontSize: 26,
                        letterSpacing: "0.16em",
                        fontWeight: 700,
                        padding: "4px 12px",
                        borderRadius: 8,
                        border: "2.5px solid " + G.ink,
                        boxShadow: "2px 2px 0 " + G.ink,
                        background: "rgba(244,239,227,0.10)",
                        fontVariantNumeric: "tabular-nums",
                        lineHeight: 1,
                        color: G.ink,
                        flexShrink: 0,
                      }}
                      aria-label={`Eindstand ${r.homeScore} tegen ${r.awayScore}`}
                    >
                      {r.homeScore} – {r.awayScore}
                    </span>
                    <span style={{ fontFamily: "Bangers, cursive", fontSize: 18, letterSpacing: 0.6, fontWeight: 500, flexShrink: 0 }}>{r.away}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </Panel>}
    </div>
  );
}

// ── ADMIN LOGIN ───────────────────────────────────────────────────────────────
function AdminLogin({ adminPwInput, setAdminPwInput, adminPwError, tryAdminLogin }) {
  return (
    <div style={{ maxWidth:400, margin:"0 auto" }}>
      <Panel title="ADMIN TOEGANG" color={G.red} icon="🔒">
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <Card style={{ padding:"12px 14px", background:G.paperSoft, boxShadow:"none" }}>
            <p style={{ fontSize:13, lineHeight:1.7, textAlign:"center" }}>Voer het wachtwoord in om verder te gaan.</p>
          </Card>
          <input type="password" value={adminPwInput}
            onChange={e => setAdminPwInput(e.target.value)}
            onKeyDown={e => e.key==="Enter" && tryAdminLogin()}
            placeholder="Wachtwoord..." autoFocus
            style={{
              border:"3px solid "+(adminPwError ? G.red : G.ink), borderRadius:8,
              padding:"12px 16px", fontSize:18, background: adminPwError ? "rgba(255,93,77,0.18)" : "#111722", color: G.ink,
              boxShadow:"3px 3px 0 "+(adminPwError ? G.red : G.ink),
              textAlign:"center", letterSpacing:4,
            }}/>
          {adminPwError && <div style={{ fontFamily:"Bangers, cursive", fontSize:18, letterSpacing:2, color:G.red, textAlign:"center" }}>❌ FOUT WACHTWOORD!</div>}
          <Btn bg={G.red} onClick={tryAdminLogin}>🔓 INLOGGEN</Btn>
        </div>
      </Panel>
    </div>
  );
}

// ── ADMIN VIEW ────────────────────────────────────────────────────────────────
function AdminView({ players, sched, avail, matchDates, toggleAvail, genSchedule, adminTab, setAdminTab, saveMatchDates, addPlayer, removePlayer, savePlayerName, playerStats, updatePlayerStats, motmWeekLabel, motmRoundVotesTotal, motmRoundLeaderboard, motmSeasonTop3, updatePlayerInjuryStatus, competitionData, refreshCompetitionData, competitionRefreshing, rosterNeedsRegeneration, availabilityChanges, toggleCancelledMatch }) {
  return (
    <div>
      <div className="admin-tabs">
        {[["schedule","ROOSTER"],["availability","BESCHIKBAARHEID"],["dates","SPEELDATA"],["players","SPELERS"],["motm","MOTM"]].map(([t,label]) => (
          (() => {
            const isLongTab = label.length > 10;
            return (
          <button key={t} onClick={() => setAdminTab(t)} className={`nav-kapow ${isLongTab ? "long-tab" : ""}`} style={{
            fontFamily:"Bangers, cursive", fontSize:24, letterSpacing:1.2,
            padding:"8px 18px", borderRadius:8, border:"2.5px solid "+G.ink,
            background: adminTab===t ? G.gold : G.paperSoft,
            boxShadow: adminTab===t ? "0 8px 16px rgba(0,0,0,0.35)" : "0 6px 14px rgba(0,0,0,0.26)",
            cursor:"pointer",
            color: adminTab===t ? "#121722" : "#f2f5ff",
          }}>{label}</button>
            );
          })()
        ))}
      </div>

      {adminTab === "schedule" && (
        <Panel title="BEHEER ROOSTER" color={G.red} icon="⚙️">
          {rosterNeedsRegeneration && (
            <Card style={{ padding: "14px 16px", marginBottom: 14, background: "rgba(212,90,74,0.18)", borderColor: G.red }}>
              <div style={{ fontFamily: "Bangers, cursive", color: G.red, fontSize: 22, letterSpacing: 1 }}>
                ⚠ ROOSTER IS VEROUDERD
              </div>
              <p style={{ fontSize: 13, marginTop: 5, lineHeight: 1.55 }}>
                {availabilityChanges.length > 0
                  ? `Beschikbaarheid gewijzigd voor ${availabilityChanges.map(fmtDate).join(", ")}.`
                  : "De Powerleague-speeldata zijn gewijzigd."} Genereer het rooster opnieuw.
              </p>
            </Card>
          )}
          <div style={{ marginBottom:14, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
            <Btn bg={G.red} onClick={genSchedule}>🔄 GENEREER ROOSTER</Btn>
            <span style={{ fontSize:12, color:"#666", fontStyle:"italic" }}>Eerlijk algoritme + voorkeuren</span>
          </div>
          {!sched || Object.keys(sched).length===0 ? (
            <Card style={{ padding:30, textAlign:"center", color:"#888" }}>Nog geen rooster.</Card>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {matchDates.map((dateObj, i) => {
                const date = typeof dateObj === "string" ? dateObj : dateObj.date;
                const entry = sched[date];
                if (!entry) return null;
                return (
                  <Card key={date} style={{ padding:"12px 14px", opacity: entry.cancelled ? 0.72 : 1, background: entry.cancelled ? "rgba(212,90,74,0.10)" : G.paper }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                      <div>
                        <span style={{ fontFamily:"Bangers, cursive", fontSize:18, letterSpacing:1 }}>RONDE {i+1}</span>
                        <span style={{ marginLeft:10, fontSize:12, color:"#666" }}>{fmtDate(date)}</span>
                      </div>
                      <div style={{ fontSize:11, display:"flex", gap:8 }}>
                        <Btn small bg={entry.cancelled ? G.green : G.red} onClick={() => toggleCancelledMatch(date)}>
                          {entry.cancelled ? "BAALDAG TERUGDRAAIEN" : "BAALDAG"}
                        </Btn>
                        {entry.honored>0 && <span style={{ color:G.green, fontWeight:700 }}>✓ {entry.honored} voorkeur ok</span>}
                        {entry.missed>0 && <span style={{ color:G.orange, fontWeight:700 }}>⚡ {entry.missed} kon niet</span>}
                      </div>
                    </div>
                    {entry.cancelled && <Tag bg={G.red}>WEDSTRIJD VERVALLEN — TELT NIET ALS SKIP</Tag>}
                    {!entry.cancelled && (
                      <>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:entry.skipped?.length?8:0 }}>
                      {entry.keeper && <Tag bg={G.orange}>🧤 {entry.keeper.name}</Tag>}
                      {entry.players?.map(p => {
                        const forcedFree = entry.wantFreeCount >= 3 && entry.forcedFreePlayerIds?.includes(p.id);
                        return <Tag key={p.id} bg={forcedFree ? G.red : G.green}>⚽ {p.name}{forcedFree ? " ⚠️" : ""}</Tag>;
                      })}
                    </div>
                    {entry.skipped?.length>0 && (
                      <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                        {entry.skipped.map(p => {
                          const had = avail[p.id]?.[date];
                          return <Tag key={p.id} bg={had?G.brown:"#bbb"}>{p.name}{had?" ⭐":""}</Tag>;
                        })}
                      </div>
                    )}
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </Panel>
      )}

      {adminTab === "availability" && (
        <Panel title="BESCHIKBAARHEID" color={G.blue} icon="📅">
          <p style={{ fontSize:12, color:"#555", marginBottom:12, fontStyle:"italic" }}>✓ = beschikbaar · ✕ = voorkeur vrij</p>
          <div style={{ overflowX:"auto" }}>
            <table style={{ borderCollapse:"collapse", fontSize:12 }}>
              <thead>
                <tr>
                  <th style={{ textAlign:"left", padding:"6px 10px", fontFamily:"Bangers, cursive", fontSize:14, letterSpacing:1 }}>SPELER</th>
                  {matchDates.map((d,i) => (
                    <th key={d} style={{ padding:"5px 3px", textAlign:"center", fontSize:10, fontWeight:700, color:"#555", minWidth:28 }}>R{i+1}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {players.map(p => (
                  <tr key={p.id} style={{ borderTop:"1.5px solid "+G.line }}>
                    <td style={{ padding:"6px 10px", fontWeight:700, whiteSpace:"nowrap" }}>{p.role==="keeper"?"🧤":"⚽"} {p.name}</td>
                    {matchDates.map((d,i) => {
                      const date = typeof d === "string" ? d : d.date;
                      const free = avail[p.id]?.[date];
                      return (
                        <td key={date} style={{ textAlign:"center", padding:3 }}>
                          <button onClick={() => toggleAvail(p.id, date)} style={{
                            width:26, height:26, borderRadius:5, border:"2px solid "+G.ink,
                            background: free ? G.red : "rgba(63,218,139,0.25)",
                            color: free ? "white" : G.green,
                            cursor:"pointer", fontSize:13, fontWeight:900,
                            boxShadow:"1px 1px 0 "+G.ink,
                          }}>{free?"✕":"✓"}</button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {adminTab === "dates" && (
        <CompetitionProvider value={{ competitionData, refreshCompetitionData, competitionRefreshing }}>
          <DatesView matchDates={matchDates} saveMatchDates={saveMatchDates} genSchedule={genSchedule} />
        </CompetitionProvider>
      )}

      {adminTab === "players" && (
        <PlayersAdmin
          players={players}
          addPlayer={addPlayer}
          removePlayer={removePlayer}
          savePlayerName={savePlayerName}
          playerStats={playerStats}
          updatePlayerStats={updatePlayerStats}
          updatePlayerInjuryStatus={updatePlayerInjuryStatus}
        />
      )}

      {adminTab === "motm" && (
        <Panel title="MOTM STEMMEN" color={G.gold} icon="🗳️">
          <Card style={{ padding:"12px 14px", marginBottom:10, background:G.paperSoft, boxShadow:"none" }}>
            <div style={{ fontSize:12, color:"#b7c6de" }}>
              Week: <strong>{motmWeekLabel}</strong> · Totaal stemmen: <strong>{motmRoundVotesTotal}</strong>
            </div>
          </Card>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(230px, 1fr))", gap:10 }}>
            <Card color={G.green} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(67,185,123,0.24), rgba(67,185,123,0.10))" }}>
              <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#d8ffe9", fontWeight:800 }}>Stemmen deze week</div>
              <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
                {motmRoundLeaderboard.map((row, idx) => (
                  <div key={row.player.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                    <span style={{ fontFamily:"Bangers, cursive", fontSize:19, lineHeight:1 }}><span style={{ color:"#b8ffd4", marginRight:6 }}>#{idx+1}</span>{row.player.name}</span>
                    <span style={{ fontWeight:800, color:"#d8ffe9" }}>{row.votes}</span>
                  </div>
                ))}
                {motmRoundLeaderboard.length === 0 && <div style={{ marginTop:4, fontWeight:700, color:"#b8ffd4" }}>Nog geen stemmen</div>}
              </div>
            </Card>
            <Card color={G.gold} style={{ padding:"12px 14px", background:"linear-gradient(160deg, rgba(215,173,91,0.24), rgba(215,173,91,0.10))" }}>
              <div style={{ fontSize:11, letterSpacing:1.2, textTransform:"uppercase", color:"#ffe8b8", fontWeight:800 }}>MVP stand (top 3)</div>
              <div style={{ display:"flex", flexDirection:"column", gap:4, marginTop:8 }}>
                {motmSeasonTop3.map((row, idx) => (
                  <div key={row.player.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(0,0,0,0.14)", border:"1px solid rgba(255,255,255,0.18)", borderRadius:8, padding:"6px 8px" }}>
                    <span style={{ fontFamily:"Bangers, cursive", fontSize:19, lineHeight:1 }}><span style={{ color:"#ffe1a0", marginRight:6 }}>#{idx+1}</span>{row.player.name}</span>
                    <span style={{ fontWeight:800, color:"#fff3d5" }}>{row.wins}x</span>
                  </div>
                ))}
                {motmSeasonTop3.length === 0 && <div style={{ marginTop:4, fontWeight:700, color:"#ffe1a0" }}>Nog geen data</div>}
              </div>
            </Card>
          </div>
        </Panel>
      )}
    </div>
  );
}

// ── DATES VIEW ────────────────────────────────────────────────────────────────
function DatesView({ matchDates, saveMatchDates, genSchedule }) {
  const { competitionData, refreshCompetitionData, competitionRefreshing } = useCompetitionContext();
  const [dates, setDates] = useState(matchDates.map(item => typeof item === "string" ? item : item.date));
  const [saved, setSaved] = useState(false);

  function updateDate(i, val) {
    const nd = [...dates]; nd[i] = val; setDates(nd); setSaved(false);
  }
  function addDate() { setDates(prev => [...prev, ""]); setSaved(false); }
  function removeDate(i) { setDates(prev => prev.filter((_,idx) => idx!==i)); setSaved(false); }

  async function doSave() {
    const valid = dates.filter(d => d && d.length===10).sort();
    await saveMatchDates(valid);
    setDates(valid);
    setSaved(true);
    genSchedule(valid);
  }

  async function importFromCompetition() {
    await refreshCompetitionData({ silent: false });
    const competitionDates = generateMatchDatesFromCompetition(competitionData);
    if (competitionDates.length > 0) {
      setDates(competitionDates.map(item => item.date));
      await saveMatchDates(competitionDates);
      setSaved(true);
      genSchedule(competitionDates);
    }
  }

  return (
    <Panel title="SPEELDATA BEHEREN" color={G.blue} icon="📆">
      <Card style={{ padding:"12px 14px", marginBottom:14, background:G.paperSoft, boxShadow:"none" }}>
        <p style={{ fontSize:13, lineHeight:1.7 }}>
          Speeldata worden automatisch uit de Powerleague-competitie opgehaald. Handmatig aanpassen blijft beschikbaar als noodoptie.
        </p>
        <Btn bg={G.orange} onClick={importFromCompetition} disabled={competitionRefreshing}>
          {competitionRefreshing ? "⏳ VERVERSEN..." : "📅 IMPORT VANUIT COMPETITIE"}
        </Btn>
      </Card>
      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:16 }}>
        {dates.map((date, i) => (
          <Card key={i} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px" }}>
            <div style={{
              width:32, height:32, borderRadius:6, flexShrink:0,
              background:G.blue, border:"2px solid "+G.ink,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontFamily:"Bangers, cursive", fontSize:16, color:"white",
            }}>{i + 1}</div>
            <input type="date" value={date} onChange={e => updateDate(i, e.target.value)}
              style={{
                flex:1, border:"2.5px solid "+(date?G.ink:G.red), borderRadius:8,
                padding:"7px 10px", fontSize:14, background:"#111722", color:G.ink,
                boxShadow:"2px 2px 0 "+G.ink,
              }}/>
            <span style={{ fontSize:13, color:"#666", minWidth:40 }}>
              {date ? new Date(date+"T00:00:00").toLocaleDateString("nl-NL",{weekday:"short"}) : ""}
            </span>
            <Btn small bg={G.red} onClick={() => removeDate(i)}>🗑</Btn>
          </Card>
        ))}
      </div>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap", alignItems:"center" }}>
        <Btn bg={G.green} onClick={addDate}>➕ DATUM TOEVOEGEN</Btn>
        <Btn bg={G.red} onClick={doSave}>💾 OPSLAAN & ROOSTER MAKEN</Btn>
        {saved && <Tag bg={G.green}>✅ OPGESLAGEN!</Tag>}
      </div>
    </Panel>
  );
}

const CompetitionContext = React.createContext(null);

function useCompetitionContext() {
  const context = React.useContext(CompetitionContext);
  if (!context) {
    throw new Error("useCompetitionContext must be used within a CompetitionProvider");
  }
  return context;
}

function CompetitionProvider({ children, value }) {
  return <CompetitionContext.Provider value={value}>{children}</CompetitionContext.Provider>;
}

// ── PLAYER VIEW ───────────────────────────────────────────────────────────────
function PlayerView({ player, players, sched, avail, matchDates, toggleAvail, mySchedule, playerStats, competitionData, competitionUnlocked, motmWeekLabel, motmVotesForRound, motmWinner, motmWinnerVotes, motmSeasonLeader, motmSeasonLeaderWins, onCastMotmVote }) {
  const schedule = mySchedule(player.id);
  const playCount = schedule.reduce((total, item) => total + (item.playing && !item.cancelled ? item.matchCount : 0), 0);
  const skipCount = schedule.reduce((total, item) => total + (!item.playing && !item.cancelled ? item.matchCount : 0), 0);
  const goals = playerStats[player.id]?.goals || 0;
  const assists = playerStats[player.id]?.assists || 0;
  const [motmChoice, setMotmChoice] = useState("");
  const motmRoundDateKey = (() => {
    const label = competitionData?.lastRoundLabel;
    if (!label) return null;
    const [dd, mm, yyyy] = label.split("/");
    if (!dd || !mm || !yyyy) return null;
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  })();
  const motmRoundEntry = motmRoundDateKey && sched ? sched[motmRoundDateKey] : null;
  const motmEligibleIds = new Set(
    motmRoundEntry
      ? [motmRoundEntry.keeper, ...(motmRoundEntry.players || [])].filter(Boolean).map(p => p.id)
      : []
  );
  const motmVotingLockedToRoster = !!motmRoundEntry;
  const motmEligiblePlayers = players.filter(p =>
    p.id !== player.id && (motmVotingLockedToRoster ? motmEligibleIds.has(p.id) : true)
  );

  useEffect(() => {
    if (!motmChoice) return;
    if (!motmEligiblePlayers.some(p => String(p.id) === String(motmChoice))) {
      setMotmChoice("");
    }
  }, [motmChoice, motmEligiblePlayers]);

  let nextClubMatch = null;
  if (competitionUnlocked && competitionData?.nextGames?.length) {
    const now = new Date();
    nextClubMatch = competitionData.nextGames
      .filter(m => m.home === "Glory Boyz FC" || m.away === "Glory Boyz FC")
      .filter(m => {
        const dt = parseNlDateTime(m.date, m.time);
        return dt ? dt >= now : false;
      })
      .sort((a, b) => {
        const ta = parseNlDateTime(a.date, a.time)?.getTime() || 0;
        const tb = parseNlDateTime(b.date, b.time)?.getTime() || 0;
        return ta - tb;
      })[0] || null;
  }

  return (
    <div>
      <Card style={{ padding:"18px 20px", marginBottom:20, background:G.paperSoft }}>
        <div className="player-overview">
          <div style={{ display:"flex", flexDirection:"column", justifyContent:"center", gap:6 }}>
            <div style={{ fontFamily:"Bangers, cursive", fontSize:26, letterSpacing:1, lineHeight:1 }}>{player.name.toUpperCase()}</div>
            <div style={{ fontSize:12, color:"#b9c6de", textTransform:"uppercase", letterSpacing:2, fontWeight:700 }}>{player.role}</div>
            {nextClubMatch && (
              <div style={{ marginTop:4 }}>
                <Tag bg={G.green}>
                  Volgende wedstrijd: {nextClubMatch.date.slice(0,5)} – {nextClubMatch.time} vs{" "}
                  {nextClubMatch.home === "Glory Boyz FC" ? nextClubMatch.away : nextClubMatch.home}
                </Tag>
              </div>
            )}
          </div>
          <div className="player-stats-grid">
            <Card color={G.green} style={{ padding:"10px 14px", textAlign:"center", background:"rgba(63,218,139,0.18)", boxShadow:"0 8px 16px rgba(63,218,139,0.20)", borderColor:G.green }} className="player-stat-card">
              <div style={{ fontFamily:"Bangers, cursive", fontSize:32, color:G.green, lineHeight:1 }}>{playCount}</div>
              <div style={{ fontSize:11, fontWeight:700 }}>SPEELT</div>
            </Card>
            <Card color={G.red} style={{ padding:"10px 14px", textAlign:"center", background:"rgba(255,93,77,0.16)", boxShadow:"0 8px 16px rgba(255,93,77,0.18)", borderColor:G.red }} className="player-stat-card">
              <div style={{ fontFamily:"Bangers, cursive", fontSize:32, color:G.red, lineHeight:1 }}>{skipCount}</div>
              <div style={{ fontSize:11, fontWeight:700 }}>SKIPT</div>
            </Card>
            <Card color={G.blue} style={{ padding:"10px 14px", textAlign:"center", background:"linear-gradient(160deg, rgba(79,159,224,0.26), rgba(79,159,224,0.08))", boxShadow:"0 8px 16px rgba(79,159,224,0.20)", borderColor:G.blue }} className="player-stat-card">
              <div style={{ fontFamily:"'Bebas Neue', sans-serif", fontSize:34, color:"#84c5ff", lineHeight:1, letterSpacing:1 }}>{goals}</div>
              <div style={{ fontSize:10, fontWeight:800, letterSpacing:1.1, color:"#cfe8ff", textTransform:"uppercase" }}>Doelpunten</div>
            </Card>
            <Card color={G.gold} style={{ padding:"10px 14px", textAlign:"center", background:"linear-gradient(160deg, rgba(215,173,91,0.28), rgba(215,173,91,0.10))", boxShadow:"0 8px 16px rgba(215,173,91,0.20)", borderColor:G.gold }} className="player-stat-card">
              <div style={{ fontFamily:"'Bebas Neue', sans-serif", fontSize:34, color:"#ffe2a8", lineHeight:1, letterSpacing:1 }}>{assists}</div>
              <div style={{ fontSize:10, fontWeight:800, letterSpacing:1.1, color:"#fff0cd", textTransform:"uppercase" }}>Assists</div>
            </Card>
          </div>
        </div>
      </Card>

      <Panel title="MIJN SPEELSCHEMA" color={G.green} icon="📅">
        {!sched || Object.keys(sched).length===0 ? (
          <div style={{ fontSize:14, color:"#888", fontStyle:"italic", padding:"16px 0" }}>Nog geen rooster. Vraag de admin.</div>
        ) : (
          <>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {schedule.map(({ date, i, playing, cancelled, matchCount, entry }) => {
                const isFree = avail[player.id]?.[date];
                const teammates = entry ? [entry.keeper,...(entry.players||[])].filter(p => p && p.id!==player.id) : [];

                return (
                  <Card key={date} color={playing?G.green:undefined}
                    style={{ padding:"10px 13px", background:playing?"rgba(63,218,139,0.12)":G.paperSoft }}>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <div style={{ width:8, height:8, borderRadius:"50%", flexShrink:0, background:playing?G.green:"#6f7a90", border:"2px solid "+G.line }}/>
                        <div>
                          <div style={{ fontFamily:"Bangers, cursive", fontSize:17, letterSpacing:1 }}>RONDE {i+1} — {fmtDate(date)}</div>
                          {matchCount > 1 && <div style={{ fontSize: 10, color: G.orange, fontWeight: 800 }}>{matchCount} WEDSTRIJDEN</div>}
                          {playing && teammates.length>0 && (
                            <div style={{ fontSize:11, color:"#d7e3f7", marginTop:1 }}>Met: {teammates.map(p=>p.name).join(", ")}</div>
                          )}
                        </div>
                      </div>
                      <div style={{ display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" }}>
                        {cancelled ? (
                          <Tag bg={G.red}>BAALDAG · VERVALT</Tag>
                        ) : playing ? (
                          <Tag bg={G.green}>✓ SPEELT</Tag>
                        ) : (
                          <Tag bg="#aaa">— SKIPT</Tag>
                        )}
                        <button onClick={() => toggleAvail(player.id, date)} style={{
                          fontFamily:"Bangers, cursive", fontSize:12, letterSpacing:0.5,
                          padding:"4px 10px", borderRadius:6,
                          border:"1.5px solid "+(isFree?G.red:G.line),
                          background:isFree?"rgba(255,93,77,0.18)":G.paperSoft,
                          color:isFree?G.red:"#e5ecfa",
                          cursor:"pointer", boxShadow:"0 6px 12px rgba(0,0,0,0.28)",
                        }}>
                          {isFree?"⭐ VOORKEUR VRIJ":"☆ VRIJ?"}
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </Panel>

      <Panel title="MIJN VRIJE-DAG VOORKEUR" color={G.blue} icon="🗓️">
        <Card style={{ padding:"11px 14px", marginBottom:14, background:"#2b3d61", boxShadow:"none", borderColor:"#3f5788" }}>
          <p style={{ fontSize:13, lineHeight:1.7 }}>
            Geef aan wanneer je <strong>liever vrij bent</strong>. Het rooster houdt hier zoveel mogelijk rekening mee, maar een eerlijke verdeling gaat altijd voor!
          </p>
        </Card>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(108px, 1fr))", gap:8, background:"#253758", border:"1.5px solid #3a527f", borderRadius:12, padding:10 }}>
          {matchDates.map((dateObj, i) => {
            const date = typeof dateObj === "string" ? dateObj : dateObj.date;
            const isFree = avail[player.id]?.[date];
            const isCancelled = !!sched?.[date]?.cancelled;
            const isPlaying = sched ? (sched[date]?.keeper?.id===player.id || sched[date]?.players?.some(p=>p.id===player.id)) : null;
            return (
              <button key={date} onClick={() => toggleAvail(player.id, date)} style={{
                padding:"10px 6px", borderRadius:10,
                border:"3px solid "+(isFree?G.red:G.ink),
                background:isFree?"#5f2f37":"#2d4168",
                boxShadow:"3px 3px 0 "+(isFree?G.red:G.ink),
                cursor:"pointer", textAlign:"center",
              }}>
                <div style={{ fontSize:10, color:"#d7e3f7", marginBottom:2 }}>Ronde {i+1}</div>
                <div style={{ fontFamily:"Bangers, cursive", fontSize:14, letterSpacing:0.5, color:"#f7fbff" }}>{fmtDate(date)}</div>
                {isFree && <div style={{ fontSize:10, marginTop:4, fontWeight:900, color:G.red }}>VOORKEUR VRIJ!</div>}
                {isCancelled ? (
                  <div style={{ fontSize:10, marginTop:3, color:G.red, fontWeight:700 }}>baaldag · vervalt</div>
                ) : sched && isPlaying!==null && (
                  <div style={{ fontSize:10, marginTop:3, color:isPlaying?G.green:"#d7e3f7", fontWeight:700 }}>
                    {isPlaying?"↗ speelt":"↘ skipt"}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel title="MAN OF THE MATCH" color={G.gold} icon="🗳️">
        <Card style={{ padding:"10px 12px", background:"rgba(255,255,255,0.04)", boxShadow:"none" }}>
          <div style={{ fontSize:12, color:"#b7c6de", marginBottom:8 }}>
            Week ({motmWeekLabel}):{" "}
            {motmWinner ? `${motmWinner.name} (${motmWinnerVotes} stem${motmWinnerVotes === 1 ? "" : "men"})` : "nog geen stemmen"}
          </div>
          <div style={{ fontSize:11, color:"#9fb2ce", marginBottom:8 }}>
            MVP stand: {motmSeasonLeader ? `${motmSeasonLeader.name} (${motmSeasonLeaderWins}x MOTM)` : "nog geen leider"}
          </div>
          <div style={{ fontSize:11, color:"#9fb2ce", marginBottom:8 }}>
            {motmVotingLockedToRoster
              ? `Stemmen op basis van rooster op ${competitionData?.lastRoundLabel || "laatste speelronde"}.`
              : "Geen rooster voor deze datum: stemmen op alle spelers is toegestaan."}
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <span style={{ fontSize:11, color:"#8fa3c2" }}>Optioneel:</span>
            <select
              value={motmChoice}
              onChange={e => setMotmChoice(e.target.value)}
              style={{ border:"1.5px solid "+G.line, borderRadius:8, background:G.paperSoft, color:G.ink, padding:"6px 8px", fontSize:12, minWidth:180 }}
            >
              <option value="">Kies MOTM...</option>
              {motmEligiblePlayers.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <Btn
              small
              bg={G.blue}
              disabled={!motmChoice}
              onClick={() => {
                if (!motmChoice) return;
                onCastMotmVote(player.id, Number(motmChoice));
                setMotmChoice("");
              }}
            >
              STEMMEN
            </Btn>
            {motmVotesForRound[player.id] && (
              <span style={{ fontSize:11, color:"#9fd0ff" }}>
                Jouw stem: {players.find(p => String(p.id) === String(motmVotesForRound[player.id]))?.name || "onbekend"}
              </span>
            )}
          </div>
        </Card>
      </Panel>
    </div>
  );
}

// ── PLAYERS ADMIN ─────────────────────────────────────────────────────────────
function PlayersAdmin({ players, addPlayer, removePlayer, savePlayerName, playerStats, updatePlayerStats, updatePlayerInjuryStatus }) {
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("veld");
  const [added, setAdded] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const hasKeeper = players.some(p => p.role === "keeper");

  async function doAdd() {
    const name = newName.trim();
    if (!name) return;
    await addPlayer(name, newRole);
    setAdded(name);
    setNewName("");
    setTimeout(() => setAdded(null), 1500);
  }

  async function doSaveName(id) {
    const name = editName.trim();
    await savePlayerName(id, name || players.find(p => p.id === id)?.name || "");
    setEditId(null);
    setEditName("");
  }

  return (
    <Panel title="SPELERS BEHEREN" color={G.green} icon="👥">
      {added && <ComicPop word="BAM" style={{ position:"fixed", top:"30%", left:"50%", transform:"translateX(-50%)", zIndex:9997 }} />}

      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:20 }}>
        {players.map((p, i) => (
          <div key={p.id} className="anim-slidein card-hover" style={{
            background:G.paperSoft, border:"1.5px solid "+G.line, borderRadius:10,
            boxShadow:"0 8px 18px rgba(0,0,0,0.30)", padding:"8px 12px",
            animationDelay: (i * 0.05) + "s",
          }}>
            <div className="players-admin-row">
            <span style={{ fontSize:22 }}>{p.role==="keeper"?"🧤":"⚽"}</span>
            {editId === p.id ? (
              <input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                onKeyDown={e => e.key==="Enter" && doSaveName(p.id)}
                autoFocus
                className="players-admin-name"
                style={{ border:"1.5px solid "+G.line, borderRadius:8, padding:"7px 10px", fontSize:14, background:"#111722", color:G.ink }}
              />
            ) : (
              <span className="players-admin-name" style={{ fontFamily:"Bangers, cursive", fontSize:18, letterSpacing:1 }}>{p.name}</span>
            )}
            <span style={{ fontSize:10, color:G.brown, textTransform:"uppercase", letterSpacing:1 }}>{p.role}</span>
            <div className="players-admin-stats">
              <span style={{ fontSize:11, color:"#d0dccf", fontWeight:700, marginRight:4 }}>
                G+A: {(playerStats[p.id]?.goals ?? 0) + (playerStats[p.id]?.assists ?? 0)}
              </span>
              <label style={{ fontSize:10, color:"#b7c5dd", fontWeight:700 }}>G</label>
              <button
                className="btn-press"
                onClick={() => updatePlayerStats(p.id, Math.max(0, (playerStats[p.id]?.goals ?? 0) - 1), playerStats[p.id]?.assists ?? 0)}
                style={{ width:24, height:24, border:"1.5px solid "+G.line, borderRadius:6, background:G.paperSoft, color:G.ink, fontWeight:900, cursor:"pointer" }}
              >
                -
              </button>
              <span style={{ width:28, textAlign:"center", fontSize:12, fontWeight:800, color:G.ink }}>
                {playerStats[p.id]?.goals ?? 0}
              </span>
              <button
                className="btn-press"
                onClick={() => updatePlayerStats(p.id, (playerStats[p.id]?.goals ?? 0) + 1, playerStats[p.id]?.assists ?? 0)}
                style={{ width:24, height:24, border:"1.5px solid "+G.line, borderRadius:6, background:G.paperSoft, color:G.ink, fontWeight:900, cursor:"pointer" }}
              >
                +
              </button>
              <label style={{ fontSize:10, color:"#b7c5dd", fontWeight:700 }}>A</label>
              <button
                className="btn-press"
                onClick={() => updatePlayerStats(p.id, playerStats[p.id]?.goals ?? 0, Math.max(0, (playerStats[p.id]?.assists ?? 0) - 1))}
                style={{ width:24, height:24, border:"1.5px solid "+G.line, borderRadius:6, background:G.paperSoft, color:G.ink, fontWeight:900, cursor:"pointer" }}
              >
                -
              </button>
              <span style={{ width:28, textAlign:"center", fontSize:12, fontWeight:800, color:G.ink }}>
                {playerStats[p.id]?.assists ?? 0}
              </span>
              <button
                className="btn-press"
                onClick={() => updatePlayerStats(p.id, playerStats[p.id]?.goals ?? 0, (playerStats[p.id]?.assists ?? 0) + 1)}
                style={{ width:24, height:24, border:"1.5px solid "+G.line, borderRadius:6, background:G.paperSoft, color:G.ink, fontWeight:900, cursor:"pointer" }}
              >
                +
              </button>
            </div>
            <div className="players-admin-actions">
              {editId === p.id ? (
                <>
                <Btn small bg={G.green} onClick={() => doSaveName(p.id)}>OPSLAAN</Btn>
                <Btn small outline onClick={() => { setEditId(null); setEditName(""); }}>ANNULEREN</Btn>
                </>
              ) : (
                <>
                <Btn small bg={G.orange} onClick={() => { setEditId(p.id); setEditName(p.name); }}>BEWERK</Btn>
                <Btn small bg={p.injury_status === "injured" ? G.green : G.red} onClick={() => updatePlayerInjuryStatus(p.id, p.injury_status === "injured" ? "fit" : "injured")}>
                  {p.injury_status === "injured" ? "✓ FIT" : "🤕 BLESS"}
                </Btn>
                <Btn small bg={G.red} onClick={() => removePlayer(p.id)}>VERWIJDER</Btn>
                </>
              )}
            </div>
            </div>
          </div>
        ))}
      </div>

      <Card style={{ padding:"16px", background:"rgba(63,218,139,0.10)", borderColor:G.green }}>
        <div style={{ fontFamily:"Bangers, cursive", fontSize:18, letterSpacing:1, marginBottom:12, color:G.green }}>➕ NIEUWE SPELER</div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <input value={newName} onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key==="Enter" && doAdd()}
            placeholder="Naam nieuwe speler…"
            style={{ border:"1.5px solid "+G.line, borderRadius:8, padding:"10px 14px", fontSize:14, background:"#111722", color:G.ink, boxShadow:"0 6px 14px rgba(0,0,0,0.22)" }} />
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <span style={{ fontFamily:"Bangers, cursive", fontSize:15, letterSpacing:1 }}>POSITIE:</span>
            {["veld","keeper"].map(r => {
              const dis = r==="keeper" && hasKeeper;
              return (
                <button key={r} onClick={() => !dis && setNewRole(r)} disabled={dis} className={dis?"":"btn-press"} style={{
                  fontFamily:"Bangers, cursive", fontSize:15, letterSpacing:1,
                  padding:"6px 14px", borderRadius:8, border:"2.5px solid "+G.ink,
                  background: newRole===r ? G.gold : G.paperSoft,
                  boxShadow: newRole===r ? "0 8px 14px rgba(0,0,0,0.34)" : "0 6px 12px rgba(0,0,0,0.26)",
                  cursor: dis ? "not-allowed" : "pointer", opacity: dis ? 0.4 : 1,
                }}>{r==="keeper"?"🧤 KEEPER":"⚽ VELD"}</button>
              );
            })}
          </div>
          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            <Btn bg={G.green} onClick={doAdd}>➕ TOEVOEGEN</Btn>
            <span style={{ fontSize:13, color:"#666", fontWeight:700 }}>{players.length} spelers totaal</span>
          </div>
        </div>
      </Card>
    </Panel>
  );
}
