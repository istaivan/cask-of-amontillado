# Taxicab Rescue - Game Overview

## 🎮 The Challenge

You are trapped **70 kilometers underground** in an isolation chamber. Three loyal helpers (Alpha, Beta, and Gamma) must dig through 100km of earth to rescue you. Your survival depends on your ability to help them navigate using **Taxicab Geometry**.

## 🏆 Scoring System

**Base Score:** 10,000 points  
**Time Penalty:** -5 points/second  
**Correct Answer Bonus:** +500 points  
**Wrong Answer Penalty:** -200 points  
**Speed Bonus:** Finish under 2 minutes for a massive multiplier!

The faster you're rescued and the more math questions you answer correctly, the higher your score. Watch the 3D minimap to track your helpers' progress in real-time!

---

# Taxicab Geometry (Manhattan Distance)

## What is Taxicab Geometry?

**Taxicab Geometry**, also known as **Manhattan Distance** or **L¹ metric**, is an obscure yet fascinating mathematical concept that measures distance differently from the way we normally think about it.

### The Concept

Instead of measuring the "straight-line" distance between two points (Euclidean distance), taxicab geometry measures distance as if you were driving a taxi through a city grid - you can only move along streets (horizontal and vertical), not diagonally through buildings!

### The Formula

For two points in 3D space:
- Point A at (x₁, y₁, z₁)
- Point B at (x₂, y₂, z₂)

**Taxicab Distance = |x₂ - x₁| + |y₂ - y₁| + |z₂ - z₁|**

Compare this to Euclidean distance: √[(x₂-x₁)² + (y₂-y₁)² + (z₂-z₁)²]

### Why "Taxicab"?

Imagine you're in Manhattan (New York City) and need to get from point A to point B. You can't drive through buildings! You must follow the street grid - going blocks east/west and blocks north/south. The total number of blocks you travel is the taxicab distance.

### Example

From (0, 0) to (3, 4):
- **Euclidean distance**: √(3² + 4²) = √25 = 5 units
- **Taxicab distance**: |3| + |4| = 7 blocks

In taxicab geometry, there are MULTIPLE shortest paths (all with the same distance)! You could go 3 east then 4 north, OR 4 north then 3 east, OR any combination - as long as you move 3 blocks east and 4 blocks north total.

### Taxicab Circles

In normal geometry, a circle is all points at the same distance from a center. In taxicab geometry, a "circle" looks like a **diamond** (rotated square)!

For radius r = 3:
```
      *
    * * *
  * * * * *
* * * C * * *
  * * * * *
    * * *
      *
```

### Real-World Applications

1. **Urban Planning**: Calculating travel distances in cities with grid layouts
2. **Chess**: King moves use taxicab distance on the board
3. **Computer Science**: Manhattan distance used in A* pathfinding algorithms
4. **Image Processing**: Measuring pixel distances in digital images
5. **Machine Learning**: Used in clustering algorithms (K-nearest neighbors)

### In This Game

The helpers dig through a 3D grid underground, moving in orthogonal directions (up/down, left/right, forward/back) - exactly like taxicab geometry! The mathematical puzzles teach you to:
- Calculate distances in grid-based systems
- Understand that multiple paths can have equal distance
- Recognize taxicab "circles" (diamond shapes)
- Think in terms of coordinate differences rather than direct lines

This concept is "obscure" because most people only learn Euclidean geometry in school, but taxicab geometry is equally valid and extremely useful in many practical applications!
