// backend/server.js
const express = require('express');
const cors = require('cors');
const MediaGraph = require('./graphEngine');
const { MOVIES, CONNECTIONS } = require('./sampleData');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ─── Initialize graph ────────────────────────────────────────────────────────
const graph = new MediaGraph();
MOVIES.forEach((movie) => graph.addNode(movie));
CONNECTIONS.forEach((conn) => {
  graph.addEdge(conn.from, conn.to, conn.weight, conn.type, conn.reason);
});

// Pre-compute community colors once at startup
const communityMap = graph.detectCommunities();

// ─── Routes ──────────────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Media Recommender API is running' });
});

app.get('/api/movies', (req, res) => {
  const movies = Array.from(graph.nodes.values());
  res.json(movies);
});

app.get('/api/search/:query', (req, res) => {
  res.json(graph.search(req.params.query));
});

app.get('/api/movie/:id', (req, res) => {
  const movie = graph.nodes.get(parseInt(req.params.id));
  if (!movie) return res.status(404).json({ error: 'Movie not found' });
  res.json(movie);
});

// ─── Recommendations (now accepts algorithm param) ───────────────────────────
app.post('/api/recommend', (req, res) => {
  const { movieId, depth = 2, algorithm = 'dijkstra' } = req.body;
  if (!movieId) return res.status(400).json({ error: 'movieId is required' });

  const movie = graph.nodes.get(movieId);
  if (!movie) return res.status(404).json({ error: 'Movie not found' });

  const recommendations = graph.getRecommendations(movieId, depth, algorithm);

  res.json({
    startingMovie: movie,
    depth,
    algorithm,
    recommendations: recommendations.slice(0, 10),
    totalFound: recommendations.length,
  });
});

// ─── Graph visualization (now includes community colors) ────────────────────
app.get('/api/graph/:movieId', (req, res) => {
  const movieId = parseInt(req.params.movieId);
  const movie = graph.nodes.get(movieId);
  if (!movie) return res.status(404).json({ error: 'Movie not found' });

  const nodes = [];
  const edges = [];
  const visited = new Set();

  nodes.push({
    id: movie.id,
    label: movie.title,
    type: 'start',
    title: movie.title,
    community: communityMap.get(movie.id) ?? 0,
  });
  visited.add(movie.id);

  const neighbors = graph.edges.get(movieId) || [];
  neighbors.forEach((edge) => {
    const target = graph.nodes.get(edge.targetId);
    if (target) {
      nodes.push({
        id: target.id,
        label: target.title,
        type: 'neighbor',
        title: target.title,
        community: communityMap.get(target.id) ?? 0,
      });
      edges.push({ from: movieId, to: edge.targetId, label: edge.reason, weight: edge.weight });
      visited.add(edge.targetId);
    }
  });

  neighbors.forEach((edge) => {
    const secondNeighbors = graph.edges.get(edge.targetId) || [];
    secondNeighbors.forEach((secondEdge) => {
      if (!visited.has(secondEdge.targetId)) {
        const second = graph.nodes.get(secondEdge.targetId);
        if (second) {
          nodes.push({
            id: second.id,
            label: second.title,
            type: 'secondary',
            title: second.title,
            community: communityMap.get(second.id) ?? 0,
          });
          edges.push({
            from: edge.targetId,
            to: secondEdge.targetId,
            label: secondEdge.reason,
            weight: secondEdge.weight,
          });
          visited.add(secondEdge.targetId);
        }
      }
    });
  });

  res.json({ nodes, edges, centerNode: movieId });
});

// ─── Path between two movies (Dijkstra) — now returns steps ─────────────────
app.post('/api/path', (req, res) => {
  const { fromId, toId } = req.body;
  if (!fromId || !toId)
    return res.status(400).json({ error: 'fromId and toId are required' });

  const pathData = graph.dijkstra(fromId, toId);
  if (!pathData.found)
    return res.status(404).json({ error: 'No path found between movies' });

  const enrichedPath = pathData.path.map((id) => ({
    id,
    title: graph.nodes.get(id).title,
    year: graph.nodes.get(id).year,
  }));

  // Enrich steps with titles for the visualizer panel
  const enrichedSteps = pathData.steps.map((step) => ({
    visiting: step.visiting,
    visitingTitle: graph.nodes.get(step.visiting)?.title ?? String(step.visiting),
    visitedSet: step.visitedSet,
    distances: Object.fromEntries(
      Object.entries(step.distances).map(([k, v]) => [
        graph.nodes.get(parseInt(k))?.title ?? k,
        v === Infinity ? '∞' : +v.toFixed(2),
      ])
    ),
  }));

  res.json({
    path: enrichedPath,
    distance: pathData.distance,
    steps: enrichedSteps,
  });
});

// ─── Community clusters ───────────────────────────────────────────────────────
app.get('/api/communities', (req, res) => {
  const result = [];
  for (let [id, node] of graph.nodes) {
    result.push({
      id,
      title: node.title,
      genres: node.genres,
      community: communityMap.get(id) ?? 0,
    });
  }
  res.json(result);
});

// ─── Session history graph ────────────────────────────────────────────────────
app.post('/api/session-graph', (req, res) => {
  const { history } = req.body; // [{id, title, timestamp}]
  if (!history || !Array.isArray(history))
    return res.status(400).json({ error: 'history array is required' });
  res.json(graph.buildSessionGraph(history));
});

// ─── Dijkstra visualizer steps (standalone) ──────────────────────────────────
app.post('/api/visualize-dijkstra', (req, res) => {
  const { fromId, toId } = req.body;
  if (!fromId || !toId)
    return res.status(400).json({ error: 'fromId and toId are required' });

  const pathData = graph.dijkstra(fromId, toId);

  const steps = pathData.steps.map((step) => ({
    visiting: step.visiting,
    visitingTitle: graph.nodes.get(step.visiting)?.title ?? String(step.visiting),
    visitedSet: step.visitedSet,
    distances: Object.fromEntries(
      Object.entries(step.distances).map(([k, v]) => [
        graph.nodes.get(parseInt(k))?.title ?? k,
        v === Infinity ? '∞' : +v.toFixed(2),
      ])
    ),
  }));

  res.json({
    found: pathData.found,
    path: pathData.path.map((id) => graph.nodes.get(id)?.title ?? id),
    steps,
  });
});

app.listen(PORT, () => {
  console.log(`🎬 Media Recommender API running on http://localhost:${PORT}`);
  console.log(`📊 Movies loaded: ${graph.nodes.size}`);
  console.log(`🔗 Connections: ${Array.from(graph.edges.values()).flat().length}`);
  console.log(`🏘  Communities detected: ${new Set(communityMap.values()).size}`);
});
