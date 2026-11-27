// backend/tests/algorithms.test.js
// Jest test suite for graph algorithms

const MediaGraph = require('../graphEngine');

describe('MediaGraph - Core Algorithms', () => {
  let graph;

  beforeEach(() => {
    // Initialize fresh graph for each test
    graph = new MediaGraph();

    // Add test movies
    const movies = [
      { id: 1, title: 'A', type: 'movie', year: 2020, rating: 8.0 },
      { id: 2, title: 'B', type: 'movie', year: 2020, rating: 8.0 },
      { id: 3, title: 'C', type: 'movie', year: 2020, rating: 8.0 },
      { id: 4, title: 'D', type: 'movie', year: 2020, rating: 8.0 },
      { id: 5, title: 'E', type: 'movie', year: 2020, rating: 8.0 },
    ];

    movies.forEach((movie) => graph.addNode(movie));

    // Add test edges
    graph.addEdge(1, 2, 0.5, 'common_actor', 'Share actor');
    graph.addEdge(2, 3, 0.3, 'common_director', 'Same director');
    graph.addEdge(2, 4, 0.7, 'similar_genre', 'Similar genre');
    graph.addEdge(3, 5, 0.4, 'similar_theme', 'Similar theme');
    graph.addEdge(1, 5, 2.0, 'distant', 'Very distant');
  });

  describe('Dijkstra Algorithm', () => {
    test('should find shortest path between two nodes', () => {
      const result = graph.dijkstra(1, 5);
      expect(result.found).toBe(true);
      expect(result.path).toEqual([1, 2, 3, 5]); // Shortest path
      expect(result.distance).toBe(0.8); // 0.5 + 0.3 + 0.4 = 1.2
    });

    test('should handle direct connection', () => {
      const result = graph.dijkstra(1, 2);
      expect(result.found).toBe(true);
      expect(result.path).toEqual([1, 2]);
      expect(result.distance).toBe(0.5);
    });

    test('should return Infinity for unreachable nodes', () => {
      // Add isolated node
      graph.addNode({ id: 6, title: 'F', type: 'movie', year: 2020, rating: 8.0 });
      const result = graph.dijkstra(1, 6);
      expect(result.found).toBe(false);
      expect(result.distance).toBe(Infinity);
    });

    test('should find path when multiple options exist', () => {
      // Add alternative path
      graph.addEdge(1, 3, 0.6, 'test', 'test');
      const result = graph.dijkstra(1, 5);
      expect(result.found).toBe(true);
      // Should choose 1->2->3->5 (0.8) over 1->3->5 (1.0)
      expect(result.distance).toBeLessThan(1.0);
    });
  });

  describe('BFS Algorithm', () => {
    test('should find all nodes at exact depth', () => {
      const results = graph.bfs(1, 1);
      expect(results.length).toBeGreaterThan(0);
      results.forEach((r) => {
        expect(r.media.id).not.toBe(1); // Should not include start node
      });
    });

    test('should return empty array for unreachable depth', () => {
      graph.addNode({ id: 10, title: 'Isolated', type: 'movie', year: 2020, rating: 8.0 });
      const results = graph.bfs(10, 1);
      expect(results.length).toBe(0);
    });

    test('should include all neighbors at depth 1', () => {
      const results = graph.bfs(1, 1);
      const ids = results.map((r) => r.media.id);
      expect(ids).toContain(2); // Direct neighbor
    });

    test('should respect max depth', () => {
      const depth1 = graph.bfs(1, 1);
      const depth2 = graph.bfs(1, 2);
      expect(depth2.length).toBeGreaterThanOrEqual(depth1.length);
    });
  });

  describe('Search (Trie Simulation)', () => {
    test('should find movies by prefix', () => {
      const results = graph.search('a');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].title).toBe('A');
    });

    test('should be case-insensitive', () => {
      const resultsLower = graph.search('a');
      const resultsUpper = graph.search('A');
      expect(resultsLower.length).toBe(resultsUpper.length);
    });

    test('should return empty for non-existent prefix', () => {
      const results = graph.search('xyz');
      expect(results.length).toBe(0);
    });

    test('should return multiple matches', () => {
      // Add more movies starting with 'A'
      graph.addNode({ id: 6, title: 'Alpha', type: 'movie', year: 2020, rating: 8.0 });
      const results = graph.search('a');
      expect(results.length).toBeGreaterThan(1);
    });
  });

  describe('Recommendations', () => {
    test('should return recommendations with scores', () => {
      const recs = graph.getRecommendations(1, 2);
      expect(Array.isArray(recs)).toBe(true);
      recs.forEach((rec) => {
        expect(rec.score).toBeGreaterThanOrEqual(0);
        expect(rec.score).toBeLessThanOrEqual(100);
      });
    });

    test('should sort by score descending', () => {
      const recs = graph.getRecommendations(1, 2);
      for (let i = 1; i < recs.length; i++) {
        expect(recs[i - 1].score).toBeGreaterThanOrEqual(recs[i].score);
      }
    });

    test('should include path to recommendation', () => {
      const recs = graph.getRecommendations(1, 1);
      recs.forEach((rec) => {
        expect(Array.isArray(rec.path)).toBe(true);
        expect(rec.path[0]).toBe(1); // Should start from initial node
      });
    });

    test('should include reasons for recommendation', () => {
      const recs = graph.getRecommendations(1, 1);
      recs.forEach((rec) => {
        expect(Array.isArray(rec.reasons)).toBe(true);
      });
    });
  });
});

describe('Performance Tests', () => {
  let largeGraph;

  beforeEach(() => {
    largeGraph = new MediaGraph();

    // Create larger graph
    for (let i = 1; i <= 100; i++) {
      largeGraph.addNode({
        id: i,
        title: `Movie ${i}`,
        type: 'movie',
        year: 2020,
        rating: 8.0,
      });
    }

    // Add random connections
    for (let i = 1; i <= 100; i++) {
      for (let j = i + 1; j <= Math.min(i + 5, 100); j++) {
        largeGraph.addEdge(i, j, Math.random() * 0.5 + 0.1, 'test', 'test');
      }
    }
  });

  test('dijkstra should complete in <100ms for 100 nodes', () => {
    const start = performance.now();
    largeGraph.dijkstra(1, 100);
    const end = performance.now();
    expect(end - start).toBeLessThan(100);
  });

  test('bfs should complete in <50ms for 100 nodes', () => {
    const start = performance.now();
    largeGraph.bfs(1, 2);
    const end = performance.now();
    expect(end - start).toBeLessThan(50);
  });

  test('recommendations should complete in <200ms for 100 nodes', () => {
    const start = performance.now();
    largeGraph.getRecommendations(1, 2);
    const end = performance.now();
    expect(end - start).toBeLessThan(200);
  });
});

describe('Edge Cases', () => {
  let graph;

  beforeEach(() => {
    graph = new MediaGraph();
  });

  test('should handle single node graph', () => {
    graph.addNode({ id: 1, title: 'A', type: 'movie', year: 2020, rating: 8.0 });
    const result = graph.dijkstra(1, 1);
    expect(result.distance).toBe(0);
  });

  test('should handle circular references', () => {
    graph.addNode({ id: 1, title: 'A', type: 'movie', year: 2020, rating: 8.0 });
    graph.addNode({ id: 2, title: 'B', type: 'movie', year: 2020, rating: 8.0 });
    graph.addEdge(1, 2, 0.5, 'test', 'test');
    graph.addEdge(2, 1, 0.5, 'test', 'test'); // Circular

    const result = graph.dijkstra(1, 2);
    expect(result.found).toBe(true);
    expect(result.distance).toBe(0.5);
  });

  test('should handle duplicate edges', () => {
    graph.addNode({ id: 1, title: 'A', type: 'movie', year: 2020, rating: 8.0 });
    graph.addNode({ id: 2, title: 'B', type: 'movie', year: 2020, rating: 8.0 });
    graph.addEdge(1, 2, 0.5, 'test', 'test');
    graph.addEdge(1, 2, 0.3, 'test2', 'test2'); // Duplicate, lower weight

    const neighbors = graph.edges.get(1);
    expect(neighbors.length).toBe(2); // Both edges stored
  });

  test('should handle zero weight edges', () => {
    graph.addNode({ id: 1, title: 'A', type: 'movie', year: 2020, rating: 8.0 });
    graph.addNode({ id: 2, title: 'B', type: 'movie', year: 2020, rating: 8.0 });
    graph.addEdge(1, 2, 0.0, 'perfect', 'perfect match');

    const result = graph.dijkstra(1, 2);
    expect(result.distance).toBe(0.0);
  });
});
