# Pathfinding Visualizer

Draw walls and heavy cells on a grid, then watch six search algorithms find their way from start to target. See why A* explores far fewer cells than Dijkstra, and why depth-first search rarely finds the shortest route.

**Live demo:** https://itsmefaijas.github.io/pathfinding-visualizer/

## Features

- Breadth-first search, bidirectional BFS (searches from both ends), depth-first search, Dijkstra, A* and greedy best-first search
- Diagonal moves (cost 1.4, never cutting through wall corners), with the matching A* distance
- Make a perfect maze, rooms with doorways, or patches of mud in one click
- Place a checkpoint the path has to pass through
- After a search, the path redraws instantly as you move the start, target or walls
- Save the grid in your browser, copy a link that opens the same grid, or download it as a text map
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

MIT © Faijas · AutoTechServe
