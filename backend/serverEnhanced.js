// backend/serverEnhanced.js
// Enhanced Express server with all features

const express = require("express");
const cors = require("cors");
const MediaGraph = require("./graphEngine");
const { UserPreferences, FilterEngine } = require("./userPreferences");
const { MOVIES, GAMES, CONNECTIONS } = require("./extendedData");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize systems
const graph = new MediaGraph();
const userPrefs = new UserPreferences();
const allMedia = [...MOVIES, ...GAMES];

// Load data
allMedia.forEach((media) => graph.addNode(media));
CONNECTIONS.forEach((conn) => {
  graph.addEdge(conn.from, conn.to, conn.weight, conn.type, conn.reason);
});

// ============ HEALTH & STATS ============

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date(),
    stats: {
      movies: MOVIES.length,
      games: GAMES.length,
      connections: CONNECTIONS.length,
    },
  });
});

app.get("/api/stats", (req, res) => {
  const genres = FilterEngine.getAvailableGenres(allMedia);
  const years = FilterEngine.getAvailableYears(allMedia);
  const ratingRange = FilterEngine.getRatingRange(allMedia);
  const platforms = FilterEngine.getAvailablePlatforms(allMedia);

  res.json({
    totalMedia: allMedia.length,
    movies: MOVIES.length,
    games: GAMES.length,
    totalConnections: CONNECTIONS.length,
    genres,
    years: { min: years[0], max: years[years.length - 1] },
    ratingRange,
    platforms,
    timestamp: new Date(),
  });
});

// ============ MEDIA ENDPOINTS ============

app.get("/api/movies", (req, res) => {
  const movies = Array.from(graph.nodes.values()).filter((m) => m.type === "movie");
  res.json(movies);
});

app.get("/api/games", (req, res) => {
  const games = Array.from(graph.nodes.values()).filter((m) => m.type === "game");
  res.json(games);
});

app.get("/api/media", (req, res) => {
  res.json(Array.from(graph.nodes.values()));
});

app.get("/api/search/:query", (req, res) => {
  const results = graph.search(req.params.query);
  res.json(results);
});

app.get("/api/media/:id", (req, res) => {
  const media = graph.nodes.get(parseInt(req.params.id));
  if (!media) {
    return res.status(404).json({ error: "Media not found" });
  }
  res.json(media);
});

// ============ ADVANCED FILTERING ============

app.post("/api/filter", (req, res) => {
  const filters = req.body;

  try {
    const results = FilterEngine.applyFilters(allMedia, filters);
    res.json({
      count: results.length,
      results,
      appliedFilters: filters,
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get filter options
app.get("/api/filter-options", (req, res) => {
  res.json({
    genres: FilterEngine.getAvailableGenres(allMedia),
    years: FilterEngine.getAvailableYears(allMedia),
    ratingRange: FilterEngine.getRatingRange(allMedia),
    platforms: FilterEngine.getAvailablePlatforms(allMedia),
    sortOptions: [
      { value: "rating_desc", label: "Rating (High to Low)" },
      { value: "rating_asc", label: "Rating (Low to High)" },
      { value: "year_desc", label: "Newest First" },
      { value: "year_asc", label: "Oldest First" },
      { value: "title_asc", label: "Title (A-Z)" },
      { value: "title_desc", label: "Title (Z-A)" },
    ],
    types: [
      { value: "movie", label: "Movies" },
      { value: "game", label: "Games" },
    ],
  });
});

// ============ RECOMMENDATIONS ============

app.post("/api/recommend", (req, res) => {
  const { mediaId, depth = 2 } = req.body;

  if (!mediaId) {
    return res.status(400).json({ error: "mediaId is required" });
  }

  const media = graph.nodes.get(mediaId);
  if (!media) {
    return res.status(404).json({ error: "Media not found" });
  }

  const recommendations = graph.getRecommendations(mediaId, depth);

  res.json({
    startingMedia: media,
    depth,
    recommendations: recommendations.slice(0, 10),
    totalFound: recommendations.length,
    timestamp: new Date(),
  });
});

// Get graph visualization data
app.get("/api/graph/:mediaId", (req, res) => {
  const mediaId = parseInt(req.params.mediaId);
  const media = graph.nodes.get(mediaId);

  if (!media) {
    return res.status(404).json({ error: "Media not found" });
  }

  // Build graph
  const nodes = [];
  const edges = [];
  const visited = new Set();

  nodes.push({
    id: media.id,
    label: media.title,
    type: "start",
    title: media.title,
  });
  visited.add(media.id);

  const neighbors = graph.edges.get(mediaId) || [];
  neighbors.forEach((edge) => {
    const targetMedia = graph.nodes.get(edge.targetId);
    if (targetMedia) {
      nodes.push({
        id: targetMedia.id,
        label: targetMedia.title,
        type: "neighbor",
        title: targetMedia.title,
      });
      edges.push({
        from: mediaId,
        to: edge.targetId,
        label: edge.reason,
        weight: edge.weight,
      });
      visited.add(edge.targetId);
    }
  });

  // Second-degree connections
  neighbors.forEach((edge) => {
    const secondNeighbors = graph.edges.get(edge.targetId) || [];
    secondNeighbors.forEach((secondEdge) => {
      if (!visited.has(secondEdge.targetId)) {
        const secondMedia = graph.nodes.get(secondEdge.targetId);
        if (secondMedia) {
          nodes.push({
            id: secondMedia.id,
            label: secondMedia.title,
            type: "secondary",
            title: secondMedia.title,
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

  res.json({
    nodes,
    edges,
    centerNode: mediaId,
  });
});

// ============ USER PREFERENCES ============

app.post("/api/users", (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "name and email required" });
  }

  const userId = userPrefs.createUser(name, email);
  res.status(201).json({ userId, message: "User created successfully" });
});

app.get("/api/users/:userId/profile", (req, res) => {
  const userId = parseInt(req.params.userId);
  const profile = userPrefs.getProfile(userId);

  if (!profile) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(profile);
});

app.post("/api/users/:userId/favorites", (req, res) => {
  const userId = parseInt(req.params.userId);
  const { mediaId } = req.body;

  if (!mediaId) {
    return res.status(400).json({ error: "mediaId is required" });
  }

  const success = userPrefs.addFavorite(userId, mediaId);
  if (!success) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json({ message: "Added to favorites", userId, mediaId });
});

app.delete("/api/users/:userId/favorites/:mediaId", (req, res) => {
  const userId = parseInt(req.params.userId);
  const mediaId = parseInt(req.params.mediaId);

  const success = userPrefs.removeFavorite(userId, mediaId);
  if (!success) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json({ message: "Removed from favorites" });
});

app.get("/api/users/:userId/favorites", (req, res) => {
  const userId = parseInt(req.params.userId);
  const favorites = userPrefs.getFavorites(userId);

  if (favorites === undefined) {
    return res.status(404).json({ error: "User not found" });
  }

  const favoriteMedia = favorites.map((id) => graph.nodes.get(id)).filter(Boolean);
  res.json({
    count: favoriteMedia.length,
    favorites: favoriteMedia,
  });
});

app.post("/api/users/:userId/history", (req, res) => {
  const userId = parseInt(req.params.userId);
  const { mediaId, type } = req.body;

  if (!mediaId || !type) {
    return res.status(400).json({ error: "mediaId and type required" });
  }

  const success = userPrefs.addToHistory(userId, mediaId, type);
  if (!success) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json({ message: "Added to history" });
});

app.get("/api/users/:userId/history", (req, res) => {
  const userId = parseInt(req.params.userId);
  const limit = parseInt(req.query.limit) || 20;
  const history = userPrefs.getHistory(userId, limit);

  if (!Array.isArray(history)) {
    return res.status(404).json({ error: "User not found" });
  }

  const enrichedHistory = history.map((item) => ({
    ...item,
    media: graph.nodes.get(item.mediaId),
  }));

  res.json({
    count: enrichedHistory.length,
    history: enrichedHistory,
  });
});

app.get("/api/users/:userId/statistics", (req, res) => {
  const userId = parseInt(req.params.userId);
  const stats = userPrefs.getStatistics(userId);

  if (!stats) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(stats);
});

app.put("/api/users/:userId/preferences", (req, res) => {
  const userId = parseInt(req.params.userId);
  const preferences = req.body;

  const success = userPrefs.updatePreferences(userId, preferences);
  if (!success) {
    return res.status(404).json({ error: "User not found" });
  }

  const updated = userPrefs.getPreferences(userId);
  res.json({ message: "Preferences updated", preferences: updated });
});

app.get("/api/users/:userId/preferences", (req, res) => {
  const userId = parseInt(req.params.userId);
  const preferences = userPrefs.getPreferences(userId);

  if (!preferences) {
    return res.status(404).json({ error: "User not found" });
  }

  res.json(preferences);
});

// Personalized recommendations based on user preferences
app.get("/api/users/:userId/personalized-recommendations", (req, res) => {
  const userId = parseInt(req.params.userId);
  const depth = parseInt(req.query.depth) || 2;

  const prefs = userPrefs.getPreferences(userId);
  if (!prefs) {
    return res.status(404).json({ error: "User not found" });
  }

  // Get recent history to find starting points
  const history = userPrefs.getHistory(userId, 5);
  if (history.length === 0) {
    return res.json({
      message: "No watch/play history. Add items to history first.",
      recommendations: [],
    });
  }

  // Get recommendations from recent items
  const allRecs = [];
  history.forEach((item) => {
    const recs = graph.getRecommendations(item.mediaId, depth);
    allRecs.push(...recs);
  });

  // Filter by user preferences
  const filteredRecs = allRecs.filter((rec) => {
    const media = graph.nodes.get(rec.id);
    if (!media) return false;

    if (!prefs.types.includes(media.type)) return false;
    if (media.rating < prefs.minRating) return false;
    if (media.year < prefs.minYear || media.year > prefs.maxYear) return false;

    if (prefs.genres.length > 0) {
      const hasGenre = prefs.genres.some((g) => media.genres.includes(g));
      if (!hasGenre) return false;
    }

    return true;
  });

  // Deduplicate and sort
  const uniqueRecs = Array.from(
    new Map(filteredRecs.map((item) => [item.id, item])).values()
  ).sort((a, b) => b.score - a.score);

  res.json({
    count: uniqueRecs.length,
    recommendations: uniqueRecs.slice(0, 10),
    basedOnHistory: history.map((h) => graph.nodes.get(h.mediaId).title),
  });
});

// ============ PATH FINDING ============

app.post("/api/path", (req, res) => {
  const { fromId, toId } = req.body;

  if (!fromId || !toId) {
    return res.status(400).json({ error: "fromId and toId required" });
  }

  const pathData = graph.dijkstra(fromId, toId);

  if (!pathData.found) {
    return res.status(404).json({ error: "No path found" });
  }

  const enrichedPath = pathData.path.map((id) => {
    const media = graph.nodes.get(id);
    return { id, title: media.title, type: media.type };
  });

  res.json({
    path: enrichedPath,
    distance: pathData.distance,
    steps: enrichedPath.length - 1,
  });
});

// ============ ERROR HANDLING ============

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// ============ START SERVER ============

app.listen(PORT, () => {
  console.log(`\n🎬 Media Recommender API running on http://localhost:${PORT}`);
  console.log(`📊 Stats: ${MOVIES.length} movies, ${GAMES.length} games, ${CONNECTIONS.length} connections`);
  console.log(`👤 User system ready`);
  console.log(`🔍 Advanced filtering ready`);
  console.log(`📈 Analytics & statistics ready\n`);
});
