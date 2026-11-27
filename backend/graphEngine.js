// backend/graphEngine.js
// Graph Algorithm Engine — Dijkstra, BFS, DFS, Union-Find

class MediaGraph {
  constructor() {
    this.nodes = new Map();
    this.edges = new Map();
    this.titleToId = new Map();
  }

  addNode(media) {
    this.nodes.set(media.id, media);
    this.titleToId.set(media.title.toLowerCase(), media.id);
  }

  addEdge(sourceId, targetId, weight, connectionType, reason) {
    if (!this.edges.has(sourceId)) {
      this.edges.set(sourceId, []);
    }
    this.edges.get(sourceId).push({
      sourceId,
      targetId,
      weight,
      connectionType,
      reason,
    });
  }

  // ─── Dijkstra's Shortest Path ───────────────────────────────────────────────
  dijkstra(startId, endId) {
    const distances = new Map();
    const parent = new Map();
    const visited = new Set();
    // Track step-by-step for visualizer
    const steps = [];

    for (let [nodeId] of this.nodes) {
      distances.set(nodeId, Infinity);
    }
    distances.set(startId, 0);

    while (visited.size < this.nodes.size) {
      let current = null;
      let minDist = Infinity;

      for (let [nodeId, dist] of distances) {
        if (!visited.has(nodeId) && dist < minDist) {
          minDist = dist;
          current = nodeId;
        }
      }

      if (current === null || current === endId) break;
      visited.add(current);

      // Record step snapshot
      steps.push({
        visiting: current,
        visitedSet: [...visited],
        distances: Object.fromEntries(distances),
      });

      const neighbors = this.edges.get(current) || [];
      for (let edge of neighbors) {
        const neighbor = edge.targetId;
        const newDist = distances.get(current) + edge.weight;
        if (newDist < (distances.get(neighbor) ?? Infinity)) {
          distances.set(neighbor, newDist);
          parent.set(neighbor, current);
        }
      }
    }

    const path = [];
    let cur = endId;
    while (cur !== undefined && cur !== startId) {
      path.unshift(cur);
      cur = parent.get(cur);
    }
    path.unshift(startId);

    return {
      path,
      distance: distances.get(endId),
      found: distances.get(endId) !== Infinity,
      steps, // <-- exposed for visualizer
    };
  }

  // ─── BFS recommendations ────────────────────────────────────────────────────
  bfs(startId, maxDepth) {
    const queue = [[startId, 0]];
    const visited = new Set([startId]);
    const recommendations = [];

    while (queue.length > 0) {
      const [current, depth] = queue.shift();

      if (depth === maxDepth) {
        recommendations.push({ media: this.nodes.get(current), depth });
        continue;
      }

      if (depth < maxDepth) {
        const neighbors = this.edges.get(current) || [];
        for (let edge of neighbors) {
          if (!visited.has(edge.targetId)) {
            visited.add(edge.targetId);
            queue.push([edge.targetId, depth + 1]);
          }
        }
      }
    }

    return recommendations;
  }

  // ─── DFS recommendations (NEW) ──────────────────────────────────────────────
  dfs(startId, maxDepth) {
    const visited = new Set([startId]);
    const recommendations = [];

    const explore = (nodeId, depth) => {
      if (depth === maxDepth) {
        recommendations.push({ media: this.nodes.get(nodeId), depth });
        return;
      }
      const neighbors = this.edges.get(nodeId) || [];
      for (let edge of neighbors) {
        if (!visited.has(edge.targetId)) {
          visited.add(edge.targetId);
          explore(edge.targetId, depth + 1);
        }
      }
    };

    explore(startId, 0);
    return recommendations;
  }

  // ─── Get recommendations (algorithm-aware) ──────────────────────────────────
  getRecommendations(startId, maxDepth = 2, algorithm = 'dijkstra') {
    let candidates;
    if (algorithm === 'dfs') {
      candidates = this.dfs(startId, maxDepth);
    } else {
      // bfs and dijkstra both use BFS for candidate gathering;
      // dijkstra then re-scores by shortest distance
      candidates = this.bfs(startId, maxDepth);
    }

    const recommendations = [];

    for (let candidate of candidates) {
      const pathData = this.dijkstra(startId, candidate.media.id);
      if (pathData.found) {
        const reasons = [];
        for (let i = 0; i < pathData.path.length - 1; i++) {
          const from = pathData.path[i];
          const to = pathData.path[i + 1];
          const edges = this.edges.get(from) || [];
          const edge = edges.find((e) => e.targetId === to);
          if (edge) reasons.push(edge.reason);
        }

        // DFS uses visit-order ranking instead of distance score
        let score;
        if (algorithm === 'dfs') {
          const idx = recommendations.length;
          score = Math.max(10, 95 - idx * 8);
        } else {
          score = Math.round(100 * Math.max(0, 1 - pathData.distance / 5));
        }

        recommendations.push({
          id: candidate.media.id,
          title: candidate.media.title,
          type: candidate.media.type,
          year: candidate.media.year,
          director: candidate.media.director,
          genres: candidate.media.genres,
          rating: candidate.media.rating,
          path: pathData.path,
          score,
          distance: pathData.distance,
          reasons,
        });
      }
    }

    if (algorithm !== 'dfs') {
      recommendations.sort((a, b) => b.score - a.score);
    }

    return recommendations;
  }

  // ─── Path comparison between two movies (NEW) ───────────────────────────────
  comparePaths(fromId, toId) {
    return this.dijkstra(fromId, toId);
  }

  // ─── Union-Find community detection (NEW) ───────────────────────────────────
  detectCommunities() {
    const parent = new Map();
    const rank = new Map();

    for (let [id] of this.nodes) {
      parent.set(id, id);
      rank.set(id, 0);
    }

    const find = (x) => {
      if (parent.get(x) !== x) parent.set(x, find(parent.get(x)));
      return parent.get(x);
    };

    const union = (x, y) => {
      const px = find(x), py = find(y);
      if (px === py) return;
      if (rank.get(px) < rank.get(py)) parent.set(px, py);
      else if (rank.get(px) > rank.get(py)) parent.set(py, px);
      else { parent.set(py, px); rank.set(px, rank.get(px) + 1); }
    };

    // Union nodes connected by strong edges (weight <= 0.3)
    for (let [srcId, edgeList] of this.edges) {
      for (let edge of edgeList) {
        if (edge.weight <= 0.3) union(srcId, edge.targetId);
      }
    }

    // Group nodes by root
    const communities = new Map();
    for (let [id] of this.nodes) {
      const root = find(id);
      if (!communities.has(root)) communities.set(root, []);
      communities.get(root).push(id);
    }

    // Assign color index per community
    const result = new Map();
    let colorIdx = 0;
    for (let [, members] of communities) {
      for (let id of members) result.set(id, colorIdx);
      colorIdx++;
    }

    return result; // nodeId → communityIndex
  }

  // ─── Session history graph (NEW) ────────────────────────────────────────────
  buildSessionGraph(history) {
    // history = [{id, title, timestamp}, ...]
    const nodes = history.map((h) => ({
      id: h.id,
      label: h.title,
      timestamp: h.timestamp,
    }));
    const edges = [];
    for (let i = 0; i < history.length - 1; i++) {
      edges.push({ from: history[i].id, to: history[i + 1].id });
    }
    return { nodes, edges };
  }

  // ─── Search ─────────────────────────────────────────────────────────────────
  search(query) {
    const q = query.toLowerCase();
    const results = [];
    for (let [title, id] of this.titleToId) {
      if (title.includes(q)) {
        results.push({
          id,
          title: this.nodes.get(id).title,
          type: this.nodes.get(id).type,
        });
      }
    }
    return results;
  }
}

module.exports = MediaGraph;
