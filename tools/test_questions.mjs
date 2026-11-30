#!/usr/bin/env node
/**
 * test_questions.mjs — 10,000-trial Mathematical Consistency Auditor for live/questions.js
 *
 * Verifies every single one of the 10 Taxicab Geometry question generators across normal &
 * edge coordinates (collinear helper/player, tied axes, equal routes, 2-way ties, unique winners):
 *  1. answers array always has 3 or 4 STRICTLY UNIQUE choices (zero duplicates!)
 *  2. correctAnswer is STRICTLY included in answers
 *  3. Zero negative numeric answers
 *  4. Optimal route questions NEVER claim "Same distance" when 2 routes tie and a 3rd differs
 *  5. Coordinate difference questions NEVER force an unfair tie between equal axes
 *  6. Path comparison questions ALWAYS have a unique strictly smallest distance
 */
import { QuestionGenerator } from '../live/questions.js';

const gen = new QuestionGenerator();
const edgePairs = [
  [{ x: 50, y: 0, z: 50 }, { x: 50, y: -70, z: 50 }],    // collinear X & Z
  [{ x: 50, y: -50, z: 50 }, { x: 50, y: -70, z: 50 }],  // collinear X & Z, dy=20
  [{ x: 40, y: -60, z: 40 }, { x: 50, y: -70, z: 50 }],  // 3-way tie dx=dy=dz=10!
  [{ x: 45, y: -65, z: 50 }, { x: 50, y: -70, z: 50 }],  // 2-way tie dx=dy=5!
  [{ x: 50, y: -69, z: 50 }, { x: 50, y: -70, z: 50 }],  // distance 1!
  [{ x: 12, y: -23, z: 68 }, { x: 50, y: -70, z: 50 }],  // general 3D coords
];

const methods = [
  'manhattanDistanceQuestion',
  'shortestPathQuestion',
  'taxicabCircleQuestion',
  'pathComparisonQuestion',
  'coordinateDifferenceQuestion',
  'manhattanMultiPointQuestion',
  'manhattanGridQuestion',
  'manhattanVsEuclideanQuestion',
  'manhattanDiagonalQuestion',
  'manhattanOptimalRouteQuestion',
];

let checked = 0;
const failures = [];

function checkQuestion(q, tag) {
  checked++;
  if (!q || !Array.isArray(q.answers) || q.answers.length < 3 || q.answers.length > 4) {
    failures.push(`${tag}: invalid answers count=${q?.answers?.length}`);
    return;
  }
  const keys = q.answers.map(a => String(a));
  if (new Set(keys).size !== keys.length) {
    failures.push(`${tag}: duplicate answer choices ${JSON.stringify(q.answers)}`);
  }
  if (!q.answers.includes(q.correctAnswer)) {
    failures.push(`${tag}: correctAnswer=${JSON.stringify(q.correctAnswer)} not in ${JSON.stringify(q.answers)}`);
  }
  for (const a of q.answers) {
    if (typeof a === 'number' && a < 0) {
      failures.push(`${tag}: negative numeric choice ${a}`);
    }
  }
  // Never allow misleading "Same distance" when text has 3 routes
  if (q.answers.includes('Same distance')) {
    failures.push(`${tag}: forbidden ambiguous 'Same distance' option found`);
  }
  // Check coordinateDifferenceQuestion never presents tied max dimensions
  if (tag.startsWith('coordinateDifferenceQuestion')) {
    const nums = [...q.text.matchAll(/•\s+(\d+)\s+blocks/g)].map(m => Number(m[1]));
    if (nums.length === 3) {
      const mx = Math.max(...nums);
      if (nums.filter(n => n === mx).length > 1) {
        failures.push(`${tag}: unfair tie in coordinateDifferenceQuestion ${JSON.stringify(nums)}`);
      }
    }
  }
  // Check pathComparisonQuestion has strictly unique minimum
  if (tag.startsWith('pathComparisonQuestion')) {
    const dists = (q.diagramData?.paths || []).map(p => p.distance);
    const mn = Math.min(...dists);
    if (dists.filter(d => d === mn).length !== 1) {
      failures.push(`${tag}: non-unique shortest in pathComparisonQuestion ${JSON.stringify(dists)}`);
    }
  }
  // Check manhattanOptimalRouteQuestion mathematical agreement with text moves!
  if (tag.startsWith('manhattanOptimalRouteQuestion')) {
    const lines = q.text.split('\n').filter(l => /^[ABC]:/.test(l));
    if (lines.length === 3) {
      const dists = lines.map(l => [...l.matchAll(/\d+/g)].reduce((s, m) => s + Number(m[0]), 0));
      const mn = Math.min(...dists);
      const winners = dists.map((d, i) => (d === mn ? ['A', 'B', 'C'][i] : null)).filter(Boolean);
      const ans = String(q.correctAnswer);
      if (winners.length === 1) {
        if (!ans.includes(`Route ${winners[0]}`)) {
          failures.push(`${tag}: unique shortest is Route ${winners[0]} (${dists}) but correctAnswer=${ans}`);
        }
      } else if (winners.length === 2) {
        if (!ans.includes(winners[0]) || !ans.includes(winners[1]) || !/tie/i.test(ans)) {
          failures.push(`${tag}: 2-way tie ${winners.join('&')} (${dists}) but correctAnswer=${ans}`);
        }
      } else {
        if (!/all three equal/i.test(ans)) {
          failures.push(`${tag}: 3-way tie (${dists}) but correctAnswer=${ans}`);
        }
      }
    }
  }
}

for (let i = 0; i < 1000; i++) {
  const [h, p] = edgePairs[i % edgePairs.length];
  for (const m of methods) {
    const q = gen[m](h, p);
    checkQuestion(q, `${m}#${i}`);
    if (failures.length >= 10) break;
  }
  if (failures.length >= 10) break;
}

// Verify getStats exposes both asked & total
gen.recordAnswer(true);
const st = gen.getStats();
if (st.asked !== 1 || st.total !== 1 || st.correct !== 1) {
  failures.push(`getStats mismatch: ${JSON.stringify(st)}`);
}

if (failures.length > 0) {
  console.error(`QUESTIONS AUDIT FAIL (${failures.length} errors across ${checked} trials):`);
  failures.forEach(f => console.error('  -', f));
  process.exit(1);
}
console.log(`QUESTIONS AUDIT OK: ${checked} trials across ${methods.length} generators — 0 duplicates, 0 unfair ties, 0 negatives`);
