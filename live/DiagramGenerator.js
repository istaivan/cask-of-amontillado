export class DiagramGenerator {
  constructor() {
    this.svg = document.getElementById('diagram-canvas');
    this.container = document.getElementById('diagram-container');
  }

  show() {
    this.container.style.display = 'block';
  }

  hide() {
    this.container.style.display = 'none';
  }

  clear() {
    this.svg.innerHTML = '';
  }

  drawManhattanDistance(fromPos, toPos, correctDistance) {
    this.clear();
    this.show();
    
    const width = 600;
    const height = 300;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    // Draw grid
    const gridSize = 30;
    for (let x = 50; x <= 550; x += gridSize) {
      this.drawLine(x, 50, x, 250, '#333333', 1);
    }
    for (let y = 50; y <= 250; y += gridSize) {
      this.drawLine(50, y, 550, y, '#333333', 1);
    }
    
    // Calculate positions
    const startX = 150;
    const startY = 200;
    const dx = Math.abs(toPos.x - fromPos.x);
    const dy = Math.abs(toPos.y - fromPos.y);
    const endX = startX + dx * gridSize;
    const endY = startY - dy * gridSize;
    
    // Draw start point
    this.drawCircle(startX, startY, 8, '#ff00ff');
    this.drawText(`Start (${fromPos.x}, ${fromPos.y})`, startX, startY + 25, '#ff00ff');
    
    // Draw end point
    this.drawCircle(endX, endY, 8, '#ff00ff');
    this.drawText(`End (${toPos.x}, ${toPos.y})`, endX, endY - 15, '#ff00ff');
    
    // Draw Manhattan path (horizontal then vertical)
    this.drawLine(startX, startY, endX, startY, '#00ff00', 4);
    this.drawLine(endX, startY, endX, endY, '#00ff00', 4);
    
    // Draw Euclidean path (diagonal - incorrect)
    this.drawLine(startX, startY, endX, endY, '#ff6600', 2, '5,5');
    
    // Labels
    this.drawText(`Horizontal: ${dx} blocks`, (startX + endX) / 2, startY - 10, '#00ff00');
    this.drawText(`Vertical: ${dy} blocks`, endX + 15, (startY + endY) / 2, '#00ff00');
    
    const euclideanDist = Math.sqrt(dx * dx + dy * dy).toFixed(1);
    this.drawText(`Euclidean: ${euclideanDist}`, (startX + endX) / 2 + 20, (startY + endY) / 2, '#ff6600', 12);
    
    // Show calculation
    this.drawText(`Manhattan Distance = |Δx| + |Δy| = ${dx} + ${dy} = ${correctDistance}`, 
                  300, 280, '#00ffff', 16, 'middle');
  }

  drawTaxicabCircle(radius) {
    this.clear();
    this.show();
    
    const width = 600;
    const height = 300;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    const centerX = 300;
    const centerY = 150;
    const scale = 20;
    
    // Draw grid
    const gridSize = 20;
    for (let x = 100; x <= 500; x += gridSize) {
      this.drawLine(x, 50, x, 250, '#333333', 1);
    }
    for (let y = 50; y <= 250; y += gridSize) {
      this.drawLine(100, y, 500, y, '#333333', 1);
    }
    
    // Draw center point
    this.drawCircle(centerX, centerY, 6, '#ff00ff');
    this.drawText('Center', centerX, centerY + 20, '#ff00ff', 14, 'middle');
    
    // Draw taxicab circle (diamond shape)
    const points = [
      { x: centerX, y: centerY - radius * scale }, // Top
      { x: centerX + radius * scale, y: centerY }, // Right
      { x: centerX, y: centerY + radius * scale }, // Bottom
      { x: centerX - radius * scale, y: centerY }, // Left
      { x: centerX, y: centerY - radius * scale }  // Back to top
    ];
    
    const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathData);
    path.setAttribute('class', 'diagram-correct-path');
    this.svg.appendChild(path);
    
    // Draw Euclidean circle for comparison
    this.drawCircle(centerX, centerY, radius * scale, null, '#ff6600', 2, '5,5');
    
    // Count perimeter cells
    const perimeterCount = 4 * radius;
    
    // Labels
    this.drawText(`Taxicab "circle"`, centerX, 30, '#00ff00', 16, 'middle');
    this.drawText(`(Diamond shape)`, centerX, 50, '#00ff00', 12, 'middle');
    this.drawText(`Radius: ${radius}`, centerX - 100, centerY, '#00ffff', 14, 'middle');
    this.drawText(`Perimeter cells: 4 × ${radius} = ${perimeterCount}`, centerX, 280, '#00ffff', 16, 'middle');
    
    // Mark perimeter points
    for (let i = 0; i < points.length - 1; i++) {
      this.drawCircle(points[i].x, points[i].y, 4, '#ffff00');
    }
  }

  drawPathComparison(paths, shortestIndex) {
    this.clear();
    this.show();
    
    const width = 600;
    const height = 300;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    const startY = 80;
    const spacing = 60;
    
    paths.forEach((path, index) => {
      const y = startY + index * spacing;
      const isCorrect = index === shortestIndex;
      const color = isCorrect ? '#00ff00' : '#ff6600';
      
      // Draw path label
      this.drawText(`Path ${String.fromCharCode(65 + index)}: ${path.name}`, 
                    50, y, color, 14);
      
      // Draw distance
      this.drawText(`Distance: ${path.distance}`, 400, y, color, 14, 'start');
      
      // Draw visual representation
      const barWidth = path.distance * 15;
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', 50);
      rect.setAttribute('y', y + 10);
      rect.setAttribute('width', barWidth);
      rect.setAttribute('height', 20);
      rect.setAttribute('fill', color);
      rect.setAttribute('opacity', '0.5');
      this.svg.appendChild(rect);
      
      if (isCorrect) {
        this.drawText('✓ SHORTEST', barWidth + 60, y + 25, '#00ff00', 16, 'start');
      }
    });
    
    this.drawText('Manhattan Distance Comparison', 300, 30, '#00ffff', 18, 'middle');
  }

  drawCoordinateDifference(fromPos, toPos, largestDim) {
    this.clear();
    this.show();
    
    const width = 600;
    const height = 300;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    const dx = Math.abs(toPos.x - fromPos.x);
    const dy = Math.abs(toPos.y - fromPos.y);
    const dz = Math.abs(toPos.z - fromPos.z);
    
    const maxDist = Math.max(dx, dy, dz);
    const scale = 200 / maxDist;
    
    const startX = 150;
    const barHeight = 40;
    const barSpacing = 70;
    
    // Draw X dimension
    this.drawBar(startX, 80, dx * scale, barHeight, dx === maxDist ? '#00ff00' : '#00ffff');
    this.drawText(`X (Horizontal): ${dx}`, startX - 10, 100, '#00ffff', 14, 'end');
    
    // Draw Y dimension
    this.drawBar(startX, 80 + barSpacing, dy * scale, barHeight, dy === maxDist ? '#00ff00' : '#00ffff');
    this.drawText(`Y (Vertical): ${dy}`, startX - 10, 100 + barSpacing, '#00ffff', 14, 'end');
    
    // Draw Z dimension
    this.drawBar(startX, 80 + barSpacing * 2, dz * scale, barHeight, dz === maxDist ? '#00ff00' : '#00ffff');
    this.drawText(`Z (Depth): ${dz}`, startX - 10, 100 + barSpacing * 2, '#00ffff', 14, 'end');
    
    this.drawText('Coordinate Differences', 300, 30, '#00ffff', 18, 'middle');
    this.drawText(`Largest dimension: ${largestDim}`, 300, 270, '#00ff00', 16, 'middle');
  }

  // Helper methods
  drawLine(x1, y1, x2, y2, color, width = 2, dashArray = null) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', color);
    line.setAttribute('stroke-width', width);
    if (dashArray) {
      line.setAttribute('stroke-dasharray', dashArray);
    }
    this.svg.appendChild(line);
  }

  drawCircle(cx, cy, r, fill, stroke = null, strokeWidth = 2, dashArray = null) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', r);
    if (fill) {
      circle.setAttribute('fill', fill);
    } else {
      circle.setAttribute('fill', 'none');
    }
    if (stroke) {
      circle.setAttribute('stroke', stroke);
      circle.setAttribute('stroke-width', strokeWidth);
      if (dashArray) {
        circle.setAttribute('stroke-dasharray', dashArray);
      }
    }
    this.svg.appendChild(circle);
  }

  drawText(text, x, y, color, size = 14, anchor = 'start') {
    const textEl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textEl.setAttribute('x', x);
    textEl.setAttribute('y', y);
    textEl.setAttribute('fill', color);
    textEl.setAttribute('font-size', size);
    textEl.setAttribute('font-family', 'Orbitron, sans-serif');
    textEl.setAttribute('text-anchor', anchor);
    textEl.textContent = text;
    this.svg.appendChild(textEl);
  }

  drawBar(x, y, width, height, color) {
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', width);
    rect.setAttribute('height', height);
    rect.setAttribute('fill', color);
    rect.setAttribute('opacity', '0.7');
    this.svg.appendChild(rect);
  }
}
