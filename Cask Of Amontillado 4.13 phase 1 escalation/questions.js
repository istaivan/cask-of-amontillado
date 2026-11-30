// Taxicab Geometry (Manhattan Distance) Questions
// This obscure mathematical concept measures distance as the sum of absolute differences in coordinates
// Perfect for grid-based digging!

export class QuestionGenerator {
  constructor() {
    this.questionsAsked = 0;
    this.questionsCorrect = 0;
  }

  generateQuestion(helperPosition, playerPosition) {
    const questionTypes = [
      // 10x Manhattan distance variations
      this.manhattanDistanceQuestion,
      this.manhattanDistanceQuestion,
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
    // Ensure all answer values are unique
    const seen = new Set();
    return answers.filter(ans => {
      const key = typeof ans === 'object' ? JSON.stringify(ans) : String(ans);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Question 1: Basic Manhattan Distance calculation
  manhattanDistanceQuestion(helperPos, playerPos) {
    const dx = Math.abs(playerPos.x - helperPos.x);
    const dy = Math.abs(playerPos.y - helperPos.y);
    const dz = Math.abs(playerPos.z - helperPos.z);
    const correctAnswer = dx + dy + dz;
    
    // Generate unique wrong answers
    const wrongAnswers = [];
    const euclidean = Math.floor(Math.sqrt(dx*dx + dy*dy + dz*dz));
    
    // Add variations ensuring uniqueness
    let offset = 1;
    while (wrongAnswers.length < 3) {
      const candidates = [
        correctAnswer + offset,
        correctAnswer - offset,
        euclidean + offset,
        correctAnswer + Math.floor(Math.random() * 5) + 3,
        Math.max(1, correctAnswer - Math.floor(Math.random() * 3) - 2)
      ];
      
      for (const c of candidates) {
        if (c > 0 && c !== correctAnswer && !wrongAnswers.includes(c)) {
          wrongAnswers.push(c);
          if (wrongAnswers.length >= 3) break;
        }
      }
      offset++;
    }
    
    const uniqueAnswers = this.ensureUniqueAnswers([correctAnswer, ...wrongAnswers.slice(0, 3)]);
    const answers = this.shuffleAnswers(uniqueAnswers.slice(0, 4));
    
    return {
      text: `Your helper is at coordinates (${helperPos.x}, ${helperPos.y}, ${helperPos.z}) and you are at (${playerPos.x}, ${playerPos.y}, ${playerPos.z}).\n\nUsing TAXICAB GEOMETRY (Manhattan Distance), calculate the distance:\n|Δx| + |Δy| + |Δz|`,
      explanation: "In Taxicab Geometry, distance is the sum of absolute coordinate differences, like navigating city blocks!",
      answers: answers,
      correctAnswer: correctAnswer,
      diagramType: 'manhattan',
      diagramData: {
        from: { x: helperPos.x, y: helperPos.y },
        to: { x: playerPos.x, y: playerPos.y },
        correctDistance: correctAnswer
      }
    };
  }

  // Question 2: Which path is shorter in taxicab geometry?
  shortestPathQuestion(helperPos, playerPos) {
    const path1End = {
      x: helperPos.x + Math.floor(Math.random() * 5) + 2,
      y: helperPos.y - Math.floor(Math.random() * 5) - 2,
      z: helperPos.z
    };
    
    const path2End = {
      x: helperPos.x,
      y: helperPos.y - Math.floor(Math.random() * 3) - 1,
      z: helperPos.z + Math.floor(Math.random() * 4) + 2
    };
    
    const dist1 = Math.abs(path1End.x - helperPos.x) + Math.abs(path1End.y - helperPos.y) + Math.abs(path1End.z - helperPos.z);
    const dist2 = Math.abs(path2End.x - helperPos.x) + Math.abs(path2End.y - helperPos.y) + Math.abs(path2End.z - helperPos.z);
    
    let correctAnswer;
    if (dist1 < dist2) correctAnswer = "Path A";
    else if (dist2 < dist1) correctAnswer = "Path B";
    else correctAnswer = "Both equal";
    
    return {
      text: `Two possible digging paths:\n\nPath A: (${helperPos.x},${helperPos.y},${helperPos.z}) → (${path1End.x},${path1End.y},${path1End.z})\nPath B: (${helperPos.x},${helperPos.y},${helperPos.z}) → (${path2End.x},${path2End.y},${path2End.z})\n\nWhich path is SHORTER in taxicab distance?`,
      explanation: `Path A distance: ${dist1}, Path B distance: ${dist2}`,
      answers: this.shuffleAnswers(["Path A", "Path B", "Both equal"]),
      correctAnswer: correctAnswer,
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

  // Question 3: Taxicab circle concept
  taxicabCircleQuestion() {
    const radius = Math.floor(Math.random() * 4) + 2;
    const correctAnswer = 4 * radius;
    
    const wrongAnswers = [
      Math.floor(Math.PI * radius * radius), // Euclidean circle
      4 * radius + 4,
      2 * radius
    ];
    
    return {
      text: `In a 2D grid, how many cells are EXACTLY ${radius} taxicab-distance units away from a center point?\n\n(Hint: A taxicab circle is diamond-shaped! Count the perimeter.)`,
      explanation: `A taxicab "circle" of radius ${radius} forms a diamond with ${correctAnswer} cells on its perimeter.`,
      answers: this.shuffleAnswers([correctAnswer, ...wrongAnswers]),
      correctAnswer: correctAnswer,
      diagramType: 'taxicabCircle',
      diagramData: {
        radius: radius
      }
    };
  }

  // Question 4: Path comparison with multiple hops
  pathComparisonQuestion() {
    const moves = [
      { name: "3 right, 2 down, 1 forward", dist: 3 + 2 + 1 },
      { name: "2 right, 4 down", dist: 2 + 4 },
      { name: "1 right, 1 down, 3 forward", dist: 1 + 1 + 3 }
    ];
    
    const shortest = moves.reduce((min, move) => move.dist < min.dist ? move : min, moves[0]);
    
    const shortestIndex = moves.indexOf(shortest);
    
    return {
      text: `Three digging sequences:\n\nA: ${moves[0].name}\nB: ${moves[1].name}\nC: ${moves[2].name}\n\nWhich sequence covers the LEAST taxicab distance?`,
      explanation: `Distances: A=${moves[0].dist}, B=${moves[1].dist}, C=${moves[2].dist}`,
      answers: this.shuffleAnswers(["Sequence A", "Sequence B", "Sequence C"]),
      correctAnswer: `Sequence ${['A', 'B', 'C'][shortestIndex]}`,
      diagramType: 'pathComparison',
      diagramData: {
        paths: moves.map((m, i) => ({ name: `Sequence ${['A', 'B', 'C'][i]}`, distance: m.dist })),
        shortestIndex: shortestIndex
      }
    };
  }

  // Question 5: Understanding coordinate differences
  coordinateDifferenceQuestion(helperPos, playerPos) {
    const dx = Math.abs(playerPos.x - helperPos.x);
    const dy = Math.abs(playerPos.y - helperPos.y);
    const dz = Math.abs(playerPos.z - helperPos.z);
    
    const components = [
      { name: "horizontal (X)", value: dx },
      { name: "vertical (Y)", value: dy },
      { name: "depth (Z)", value: dz }
    ];
    
    const largest = components.reduce((max, comp) => comp.value > max.value ? comp : max, components[0]);
    
    return {
      text: `To reach you, your helper must travel:\n• ${dx} blocks horizontally (X)\n• ${dy} blocks vertically (Y)\n• ${dz} blocks in depth (Z)\n\nWhich dimension requires the MOST movement?`,
      explanation: `In taxicab geometry, we consider each dimension separately. Largest: ${largest.name} = ${largest.value}`,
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
    return [...answers].sort(() => Math.random() - 0.5);
  }

  recordAnswer(correct) {
    this.questionsAsked++;
    if (correct) this.questionsCorrect++;
  }

  getStats() {
    return {
      asked: this.questionsAsked,
      correct: this.questionsCorrect,
      percentage: this.questionsAsked > 0 ? Math.round((this.questionsCorrect / this.questionsAsked) * 100) : 0
    };
  }
  
  // NEW MANHATTAN VARIATIONS
  
  manhattanMultiPointQuestion(helperPos, playerPos) {
    const midpoint = {
      x: Math.floor((helperPos.x + playerPos.x) / 2),
      y: Math.floor((helperPos.y + playerPos.y) / 2),
      z: Math.floor((helperPos.z + playerPos.z) / 2)
    };
    
    const dist1 = Math.abs(midpoint.x - helperPos.x) + Math.abs(midpoint.y - helperPos.y) + Math.abs(midpoint.z - helperPos.z);
    const dist2 = Math.abs(playerPos.x - midpoint.x) + Math.abs(playerPos.y - midpoint.y) + Math.abs(playerPos.z - midpoint.z);
    const correctAnswer = dist1 + dist2;
    
    const wrong = this.ensureUniqueAnswers([
      correctAnswer + 2, correctAnswer - 2, Math.floor(correctAnswer * 1.5), Math.floor(correctAnswer * 0.7)
    ].filter(a => a > 0 && a !== correctAnswer));
    
    return {
      text: `Route via waypoint:\nStart: (${helperPos.x},${helperPos.y},${helperPos.z})\nWaypoint: (${midpoint.x},${midpoint.y},${midpoint.z})\nEnd: (${playerPos.x},${playerPos.y},${playerPos.z})\n\nTotal Manhattan distance?`,
      explanation: `Segment 1: ${dist1}, Segment 2: ${dist2}, Total: ${correctAnswer}`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong.slice(0, 3)]),
      correctAnswer: correctAnswer
    };
  }
  
  manhattanGridQuestion() {
    const size = Math.floor(Math.random() * 3) + 3;
    const correctAnswer = size * 2;
    const wrong = this.ensureUniqueAnswers([
      correctAnswer + 1, correctAnswer - 1, size, size * 3, size * 4
    ].filter(a => a !== correctAnswer));
    
    return {
      text: `In a ${size}x${size} grid, what's the Manhattan distance from one corner to the opposite corner?`,
      explanation: `Must traverse ${size} horizontally + ${size} vertically = ${correctAnswer}`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong.slice(0, 3)]),
      correctAnswer: correctAnswer
    };
  }
  
  manhattanVsEuclideanQuestion(helperPos, playerPos) {
    const dx = Math.abs(playerPos.x - helperPos.x);
    const dy = Math.abs(playerPos.y - helperPos.y);
    const manhattan = dx + dy;
    const euclidean = Math.floor(Math.sqrt(dx*dx + dy*dy));
    const diff = manhattan - euclidean;
    
    const wrong = this.ensureUniqueAnswers([diff + 1, diff - 1, Math.abs(diff), diff + 2].filter(a => a !== diff));
    
    return {
      text: `Manhattan distance: ${manhattan}\nEuclidean distance: ${euclidean}\n\nHow much LONGER is Manhattan vs Euclidean?`,
      explanation: `Difference: ${manhattan} - ${euclidean} = ${diff}`,
      answers: this.shuffleAnswers([diff, ...wrong.slice(0, 3)]),
      correctAnswer: diff
    };
  }
  
  manhattanDiagonalQuestion() {
    const steps = Math.floor(Math.random() * 4) + 3;
    const correctAnswer = steps * 2;
    const wrong = this.ensureUniqueAnswers([
      steps, correctAnswer + 1, correctAnswer - 1, steps * 3
    ].filter(a => a !== correctAnswer));
    
    return {
      text: `Moving ${steps} steps diagonally (right AND down each step).\n\nTotal Manhattan distance?`,
      explanation: `Each diagonal = 1 right + 1 down = 2 units. ${steps} diagonals = ${correctAnswer}`,
      answers: this.shuffleAnswers([correctAnswer, ...wrong.slice(0, 3)]),
      correctAnswer: correctAnswer
    };
  }
  
  manhattanOptimalRouteQuestion() {
    const routes = [
      {name: "Route A", moves: "4 right, 3 down", dist: 7},
      {name: "Route B", moves: "2 right, 2 down, 2 right, 1 down", dist: 7},
      {name: "Route C", moves: "5 right, 4 down", dist: 9}
    ];
    
    const correctAnswer = "Same distance";
    
    return {
      text: `Three routes to dig:\nA: 4 right, 3 down\nB: 2 right, 2 down, 2 right, 1 down\nC: 5 right, 4 down\n\nWhich is shortest?`,
      explanation: `A=${routes[0].dist}, B=${routes[1].dist}, C=${routes[2].dist}. A and B are equal!`,
      answers: this.shuffleAnswers(["Route A", "Route B", "Route C", "Same distance"]),
      correctAnswer: correctAnswer
    };
  }
}
