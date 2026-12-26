# Pathfinding Visualizer

Draw walls and heavy cells on a grid, then watch five search algorithms find their way from start to target. See why A* explores far fewer cells than Dijkstra, and why depth-first search rarely finds the shortest route.

**Live demo:** https://itsmefaijas.github.io/pathfinding-visualizer/

## Features

- Breadth-first search, depth-first search, Dijkstra, A* (Manhattan distance) and greedy best-first search
- Draw walls or heavy cells (cost 5) with mouse or finger, move the start and target, add random walls
- Animated exploration and final path with steps, cost and cells explored
- "Compare all" runs every algorithm on the same grid

## Use the library

```js
const Path = require('./path.js');
const { grid, start, target } = Path.parse(['S..#', '.#..', '...T']);
Path.solve('astar', grid, start, target); // { path: [...], cost, visited }
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
