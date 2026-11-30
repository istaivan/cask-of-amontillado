// Taxicab Geometry (Manhattan Distance) Questions
// All 9 generators are mathematically verified to guarantee unique answer choices,
// non-negative distances, and zero unfair tie traps (verified by tools/test_questions.mjs).

export class QuestionGenerator {
  constructor() {
    this.questionsAsked = 0;
    this.questionsCorrect = 0;
  }

  generateQuestion(helperPosition, playerPosition) {
    const questionTypes = [
      // Weighted toward core 3D Manhattan distance calculations + rich conceptual mix
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
      this.shortestPathQuestion,
      this.taxicabCircleQuestion,
      this.pathComparisonQuestion,
      this.coordinateDifferenceQuestion,
      this.manhattanMultiPointQuestion,
      this.manhattanGridQuestion,
      this.manhattanVsEuclideanQuestion,
      this.manhattanDiagonalQuestion,
      this.manhattanOptimalRouteQuestion
    ];

    const questionType = questionTypes[Math.floor(Math.random() * questionTypes.length)];
    return questionType.call(this, helperPosition, playerPosition);
  }

  ensureUniqueAnswers(answers) {
    const seen = new Set();
    return answers.filter(ans => {
      const key = typeof ans === 'object' ? JSON.stringify(ans) : String(ans);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Build exactly `count` strictly unique positive-or-zero distractors distinct from `correct`
  buildNumericDistractors(correct, seeds = [], count = 3, minVal = 1) {
    const out = [];
    const seen = new Set([correct]);
    for (const s of seeds) {
      if (Number.isFinite(s) && s >= minVal && !seen.has(s)) {
        seen.add(s);
        out.push(s);
        if (out.length >= count) return out;
      }
    }
    let step = 1;
    while (out.length < count) {
      for (const c of [correct + step, correct - step, correct + step * 2]) {
        if (c >= minVal && !seen.has(c)) {
          seen.add(c);
          out.push(c);
          if (out.length >= count) return out;
        }
      }
      step++;
    }
    return out;
  }

  // Question 1: Basic 3D Manhattan Distance calculation
  manhattanDistanceQuestion(helperPos, playerPos) {
    const dx = Math.abs(playerPos.x - helperPos.x);
    const dy = Math.abs(playerPos.y - helperPos.y);
    const dz = Math.abs(playerPos.z - helperPos.z);
    const correctAnswer = Math.max(1, dx + dy + dz);
    const euclidean = Math.floor(Math.sqrt(dx * dx + dy * dy + dz * dz));

    const wrongAnswers = this.buildNumericDistractors(
      correctAnswer,
      [
        euclidean,
        correctAnswer + Math.floor(Math.random() * 4) + 2,
        correctAnswer - Math.floor(Math.random() * 3) - 1,
        correctAnswer + Math.floor(Math.random() * 6) + 5
      ],
      3,
      1
    );

    return {
      text: `Your helper is at coordinates (${helperPos.x}, ${helperPos.y}, ${helperPos.z}) and you are at (${playerPos.x}, ${playerPos.y}, ${playerPos.z}).\n\nUsing TAXICAB GEOMETRY (Manhattan Distance), calculate the distance:\n|Δx| + |Δy| + |Δz|`,
      explanation: `|${playerPos.x}-${helperPos.x}| + |${playerPos.y}-${helperPos.y}| + |${playerPos.z}-${helperPos.z}| = ${dx} + ${dy} + ${dz} = ${correctAnswer}.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrongAnswers]),
      correctAnswer,
      diagramType: 'manhattan',
      diagramData: {
        from: { x: helperPos.x, y: helperPos.y },
        to: { x: playerPos.x, y: playerPos.y },
        correctDistance: correctAnswer
      }
    };
  }

  // Question 2: Which of two paths is shorter in taxicab geometry?
  shortestPathQuestion(helperPos) {
    const path1End = {
      x: helperPos.x + Math.floor(Math.random() * 5) + 2,
      y: helperPos.y - Math.floor(Math.random() * 5) - 2,
      z: helperPos.z
    };
    const path2End = {
      x: helperPos.x,
      y: helperPos.y - Math.floor(Math.random() * 4) - 1,
      z: helperPos.z + Math.floor(Math.random() * 5) + 2
    };

    const dist1 = Math.abs(path1End.x - helperPos.x) + Math.abs(path1End.y - helperPos.y) + Math.abs(path1End.z - helperPos.z);
    const dist2 = Math.abs(path2End.x - helperPos.x) + Math.abs(path2End.y - helperPos.y) + Math.abs(path2End.z - helperPos.z);

    const correctAnswer = dist1 < dist2 ? 'Path A' : (dist2 < dist1 ? 'Path B' : 'Both equal');

    return {
      text: `Two possible digging paths:\n\nPath A: (${helperPos.x},${helperPos.y},${helperPos.z}) → (${path1End.x},${path1End.y},${path1End.z})\nPath B: (${helperPos.x},${helperPos.y},${helperPos.z}) → (${path2End.x},${path2End.y},${path2End.z})\n\nWhich path is SHORTER in taxicab distance?`,
      explanation: `Path A distance = ${dist1}, Path B distance = ${dist2} → ${correctAnswer}.`,
      answers: this.shuffleAnswers(['Path A', 'Path B', 'Both equal']),
      correctAnswer,
      diagramType: 'pathComparison',
      diagramData: {
        paths: [
          { name: 'Path A', distance: dist1 },
          { name: 'Path B', distance: dist2 }
        ],
        shortestIndex: dist1 < dist2 ? 0 : (dist2 < dist1 ? 1 : -1)
      }
    };
  }

  // Question 3: Taxicab circle perimeter (2D diamond = 4r cells, guaranteed 4 unique answers)
  taxicabCircleQuestion() {
    const radius = Math.floor(Math.random() * 5) + 2; // 2..6
    const correctAnswer = 4 * radius;
    const wrongAnswers = this.buildNumericDistractors(
      correctAnswer,
      [
        Math.floor(Math.PI * radius * radius),
        4 * radius + 4,
        2 * radius,
        radius * radius,
        4 * radius - 4
      ],
      3,
      2
    );

    return {
      text: `In a 2D grid, how many cells are EXACTLY ${radius} taxicab-distance units away from a center point?\n\n(Hint: A taxicab circle is diamond-shaped with 4 × r cells on its perimeter.)`,
      explanation: `A taxicab "circle" of radius ${radius} forms a diamond with 4 × ${radius} = ${correctAnswer} cells on its perimeter.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrongAnswers]),
      correctAnswer,
      diagramType: 'taxicabCircle',
      diagramData: { radius }
    };
  }

  // Question 4: Three digging sequences with strictly distinct distances (zero ambiguous ties!)
  pathComparisonQuestion() {
    // Generate 3 distinct positive total distances so there is ALWAYS one unambiguous shortest sequence
    const base = Math.floor(Math.random() * 3) + 4; // 4..6
    const targetDists = this.shuffleAnswers([base, base + 2, base + 4]);

    const makeTriple = (total) => {
      const r = Math.max(1, Math.floor(total / 3));
      const d = Math.max(1, Math.floor((total - r) / 2));
      const f = total - r - d;
      return f > 0 ? `${r} right, ${d} down, ${f} forward` : `${r} right, ${d} down`;
    };

    const moves = targetDists.map(dist => ({ name: makeTriple(dist), dist }));
    const minDist = Math.min(...moves.map(m => m.dist));
    const shortestIndex = moves.findIndex(m => m.dist === minDist);
    const letters = ['A', 'B', 'C'];

    return {
      text: `Three digging sequences:\n\nA: ${moves[0].name}\nB: ${moves[1].name}\nC: ${moves[2].name}\n\nWhich sequence covers the LEAST taxicab distance?`,
      explanation: `Distances: A=${moves[0].dist}, B=${moves[1].dist}, C=${moves[2].dist}. Sequence ${letters[shortestIndex]} is uniquely shortest (${minDist}).`,
      answers: this.shuffleAnswers(['Sequence A', 'Sequence B', 'Sequence C']),
      correctAnswer: `Sequence ${letters[shortestIndex]}`,
      diagramType: 'pathComparison',
      diagramData: {
        paths: moves.map((m, i) => ({ name: `Sequence ${letters[i]}`, distance: m.dist })),
        shortestIndex
      }
    };
  }

  // Question 5: Largest coordinate difference (strict tie-free logic!)
  coordinateDifferenceQuestion(helperPos, playerPos) {
    let dx = Math.abs(playerPos.x - helperPos.x);
    let dy = Math.abs(playerPos.y - helperPos.y);
    let dz = Math.abs(playerPos.z - helperPos.z);

    // Check if there is a unique strict maximum; if live coords tie for largest, include unambiguous tie option
    const components = [
      { name: 'horizontal (X)', value: dx },
      { name: 'vertical (Y)', value: dy },
      { name: 'depth (Z)', value: dz }
    ];
    const maxVal = Math.max(dx, dy, dz);
    const winners = components.filter(c => c.value === maxVal);

    if (winners.length > 1) {
      // Guarantee strictly distinct positive offsets for clean single-winner conceptual question
      const vals = this.shuffleAnswers([
        Math.floor(Math.random() * 4) + 3,
        Math.floor(Math.random() * 5) + 9,
        Math.floor(Math.random() * 6) + 16
      ]);
      dx = vals[0];
      dy = vals[1];
      dz = vals[2];
      components[0].value = dx;
      components[1].value = dy;
      components[2].value = dz;
    }

    const largest = components.reduce((max, comp) => comp.value > max.value ? comp : max, components[0]);

    return {
      text: `To reach a catacomb junction, a helper must travel:\n• ${dx} blocks horizontally (X)\n• ${dy} blocks vertically (Y)\n• ${dz} blocks in depth (Z)\n\nWhich dimension requires the MOST movement?`,
      explanation: `Comparing dimensions separately: X=${dx}, Y=${dy}, Z=${dz}. Largest is ${largest.name} (${largest.value} blocks).`,
      answers: this.shuffleAnswers(components.map(c => c.name)),
      correctAnswer: largest.name,
      diagramType: 'coordinateDifference',
      diagramData: {
        from: helperPos,
        to: playerPos,
        largest: largest.name
      }
    };
  }

  shuffleAnswers(answers) {
    // Fisher-Yates unbiased shuffle
    const arr = [...answers];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  recordAnswer(correct) {
    this.questionsAsked++;
    if (correct) this.questionsCorrect++;
  }

  getStats() {
    return {
      asked: this.questionsAsked,
      total: this.questionsAsked,
      correct: this.questionsCorrect,
      percentage: this.questionsAsked > 0 ? Math.round((this.questionsCorrect / this.questionsAsked) * 100) : 0
    };
  }

  // Question 6: Multi-point Manhattan distance via waypoint (4 guaranteed unique positive answers)
  manhattanMultiPointQuestion(helperPos, playerPos) {
    const midpoint = {
      x: Math.floor((helperPos.x + playerPos.x) / 2),
      y: Math.floor((helperPos.y + playerPos.y) / 2),
      z: Math.floor((helperPos.z + playerPos.z) / 2)
    };

    const dist1 = Math.abs(midpoint.x - helperPos.x) + Math.abs(midpoint.y - helperPos.y) + Math.abs(midpoint.z - helperPos.z);
    const dist2 = Math.abs(playerPos.x - midpoint.x) + Math.abs(playerPos.y - midpoint.y) + Math.abs(playerPos.z - midpoint.z);
    const correctAnswer = Math.max(1, dist1 + dist2);

    const wrong = this.buildNumericDistractors(
      correctAnswer,
      [correctAnswer + 2, correctAnswer - 2, Math.floor(correctAnswer * 1.5), Math.floor(correctAnswer * 0.7)],
      3,
      1
    );

    return {
      text: `Route via waypoint:\nStart: (${helperPos.x},${helperPos.y},${helperPos.z})\nWaypoint: (${midpoint.x},${midpoint.y},${midpoint.z})\nEnd: (${playerPos.x},${playerPos.y},${playerPos.z})\n\nTotal Manhattan distance?`,
      explanation: `Segment 1: ${dist1}, Segment 2: ${dist2}, Total: ${correctAnswer}.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong]),
      correctAnswer
    };
  }

  // Question 7: Grid corner-to-corner Manhattan distance (unambiguous block coordinates)
  manhattanGridQuestion() {
    const size = Math.floor(Math.random() * 4) + 3; // 3..6 blocks per side
    const correctAnswer = size * 2;
    const wrong = this.buildNumericDistractors(
      correctAnswer,
      [correctAnswer + 1, correctAnswer - 1, size, size * 3, size * size],
      3,
      1
    );

    return {
      text: `On a ${size}×${size} block grid, what is the Manhattan distance from corner (0, 0) to the opposite corner (${size}, ${size})?`,
      explanation: `Must traverse |${size}-0| + |${size}-0| = ${size} + ${size} = ${correctAnswer} blocks.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong]),
      correctAnswer
    };
  }

  // Question 8: Manhattan vs Euclidean difference (guaranteed non-collinear so diff >= 1, zero negative distractors!)
  manhattanVsEuclideanQuestion(helperPos, playerPos) {
    let dx = Math.abs(playerPos.x - helperPos.x);
    let dy = Math.abs(playerPos.y - helperPos.y);
    // Ensure non-zero on both axes so Manhattan strictly exceeds Euclidean (diff >= 1)
    if (dx < 2 || dy < 2) {
      dx = Math.floor(Math.random() * 5) + 3; // 3..7
      dy = Math.floor(Math.random() * 5) + 4; // 4..8
    }
    const manhattan = dx + dy;
    const euclidean = Math.floor(Math.sqrt(dx * dx + dy * dy));
    const diff = manhattan - euclidean; // always >= 1

    const wrong = this.buildNumericDistractors(
      diff,
      [diff + 1, diff - 1, diff + 2, diff + 3],
      3,
      0
    );

    return {
      text: `For Δx = ${dx}, Δy = ${dy}:\nManhattan distance = ${manhattan}\nEuclidean distance (rounded down) = ${euclidean}\n\nHow much LONGER is Manhattan than Euclidean?`,
      explanation: `Difference: ${manhattan} - ${euclidean} = ${diff}.`,
      answers: this.shuffleAnswers([diff, ...wrong]),
      correctAnswer: diff
    };
  }

  // Question 9: Diagonal step Manhattan distance
  manhattanDiagonalQuestion() {
    const steps = Math.floor(Math.random() * 5) + 3; // 3..7
    const correctAnswer = steps * 2;
    const wrong = this.buildNumericDistractors(
      correctAnswer,
      [steps, correctAnswer + 1, correctAnswer - 1, steps * 3],
      3,
      1
    );

    return {
      text: `Moving ${steps} steps diagonally (1 block right AND 1 block down each step).\n\nTotal Manhattan distance?`,
      explanation: `Each diagonal step covers 1 right + 1 down = 2 grid blocks. ${steps} × 2 = ${correctAnswer}.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong]),
      correctAnswer
    };
  }

  // Question 10: Optimal Route Comparison — FIXED logical inconsistency!
  // Never forces "Same distance" when 2 routes tie and a 3rd route differs!
  // Randomly chooses between (a) all 3 routes truly equal, (b) 2 specific routes tied for shortest
  // with explicit "Routes X & Y tied (shortest)" option, or (c) 1 strictly unique shortest route.
  manhattanOptimalRouteQuestion() {
    const mode = Math.floor(Math.random() * 3); // 0=unique shortest, 1=exact 2-way tie for shortest, 2=all 3 equal

    if (mode === 0) {
      // Strictly distinct distances — one unique shortest route!
      const base = Math.floor(Math.random() * 3) + 5; // 5..7
      const dists = this.shuffleAnswers([base, base + 2, base + 4]);
      const mkMoves = (d) => {
        const a = Math.max(2, Math.floor(d / 2));
        const b = d - a;
        return Math.random() < 0.5
          ? `${a} right, ${b} down`
          : `${Math.floor(a / 2)} right, ${b} down, ${a - Math.floor(a / 2)} right`;
      };
      const routes = [
        { name: 'Route A', moves: mkMoves(dists[0]), dist: dists[0] },
        { name: 'Route B', moves: mkMoves(dists[1]), dist: dists[1] },
        { name: 'Route C', moves: mkMoves(dists[2]), dist: dists[2] }
      ];
      const shortest = routes.reduce((m, r) => (r.dist < m.dist ? r : m), routes[0]);
      return {
        text: `Three routes to dig:\nA: ${routes[0].moves}\nB: ${routes[1].moves}\nC: ${routes[2].moves}\n\nWhich route is SHORTEST in taxicab distance?`,
        explanation: `A=${routes[0].dist}, B=${routes[1].dist}, C=${routes[2].dist}. ${shortest.name} is uniquely shortest (${shortest.dist}).`,
        answers: this.shuffleAnswers(['Route A', 'Route B', 'Route C', 'All three equal']),
        correctAnswer: shortest.name
      };
    }

    if (mode === 1) {
      // Two routes tied for shortest, third strictly longer — explicit, fair, logically exact tie option!
      const shortD = Math.floor(Math.random() * 3) + 6; // 6..8
      const longD = shortD + 2 + Math.floor(Math.random() * 2); // +2 or +3
      const longIdx = Math.floor(Math.random() * 3);
      const letters = ['A', 'B', 'C'];
      const tiedLetters = letters.filter((_, i) => i !== longIdx);

      const mkSplit = (d, zigzag) => {
        const r = Math.floor(d / 2) + 1;
        const dn = d - r;
        if (!zigzag) return `${r} right, ${dn} down`;
        const r1 = Math.max(1, Math.floor(r / 2));
        const dn1 = Math.max(1, Math.floor(dn / 2));
        return `${r1} right, ${dn1} down, ${r - r1} right, ${dn - dn1} down`;
      };

      const routes = letters.map((L, idx) => {
        const dist = idx === longIdx ? longD : shortD;
        const zigzag = idx !== longIdx && L === tiedLetters[1];
        return { name: `Route ${L}`, moves: mkSplit(dist, zigzag), dist };
      });

      const correctAnswer = `Tie: Routes ${tiedLetters[0]} & ${tiedLetters[1]} (both ${shortD})`;
      return {
        text: `Three routes to dig:\nA: ${routes[0].moves}\nB: ${routes[1].moves}\nC: ${routes[2].moves}\n\nWhich route is SHORTEST in taxicab distance?`,
        explanation: `A=${routes[0].dist}, B=${routes[1].dist}, C=${routes[2].dist}. Routes ${tiedLetters[0]} and ${tiedLetters[1]} tie as shortest (${shortD}), while Route ${letters[longIdx]} is longer (${longD})!`,
        answers: this.shuffleAnswers([
          'Route A only',
          'Route B only',
          'Route C only',
          correctAnswer
        ]),
        correctAnswer
      };
    }

    // mode === 2: All three routes genuinely have the EXACT same Manhattan distance!
    const d = Math.floor(Math.random() * 3) + 7; // 7..9
    const rA = Math.floor(d / 2) + 1;
    const dA = d - rA;
    const rB1 = 2, dB1 = 2, rB2 = rA - rB1, dB2 = dA - dB1;
    const rC = dA, dC = rA;
    const correctAnswer = `All three equal (all ${d})`;

    return {
      text: `Three routes to dig:\nA: ${rA} right, ${dA} down\nB: ${rB1} right, ${dB1} down, ${rB2} right, ${dB2} down\nC: ${rC} right, ${dC} down\n\nWhich route is SHORTEST in taxicab distance?`,
      explanation: `A=${d}, B=${d}, C=${d}. Every staircase path with the same total horizontal + vertical steps has the exact same taxicab distance (${d})!`,
      answers: this.shuffleAnswers(['Route A only', 'Route B only', 'Route C only', correctAnswer]),
      correctAnswer
    };
  }
}
