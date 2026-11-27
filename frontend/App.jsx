import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

// ─── Community color palette ──────────────────────────────────────────────────
const COMMUNITY_COLORS = [
  '#00d9ff', '#ff6b9d', '#a78bfa', '#34d399', '#fbbf24',
  '#f87171', '#60a5fa', '#fb923c', '#e879f9', '#4ade80',
];

// ─── SearchBar ────────────────────────────────────────────────────────────────
function SearchBar({ onSearch, loading, placeholder = 'Search movies or games...' }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const handleInputChange = async (e) => {
    const value = e.target.value;
    setQuery(value);
    if (value.length > 0) {
      try {
        const res = await fetch(`${API_BASE}/search/${value}`);
        const results = await res.json();
        setSuggestions(results);
        setShowSuggestions(true);
      } catch (err) {
        console.error('Search error:', err);
      }
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelect = (movie) => {
    setQuery('');
    setShowSuggestions(false);
    onSearch(movie);
  };

  return (
    <div className="search-container">
      <div className="search-input-wrapper">
        <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.35-4.35"></path>
        </svg>
        <input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={handleInputChange}
          onFocus={() => query.length > 0 && setShowSuggestions(true)}
          className="search-input"
          disabled={loading}
        />
      </div>
      {showSuggestions && suggestions.length > 0 && (
        <div className="suggestions-dropdown">
          {suggestions.slice(0, 8).map((movie) => (
            <div
              key={movie.id}
              className="suggestion-item"
              onClick={() => handleSelect(movie)}
            >
              <span className="suggestion-title">{movie.title}</span>
              <span className="suggestion-type">{movie.type}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── DepthSelector ───────────────────────────────────────────────────────────
function DepthSelector({ depth, setDepth, disabled }) {
  return (
    <div className="depth-selector">
      <label>Recommendation Depth</label>
      <div className="depth-buttons">
        {[1, 2, 3].map((d) => (
          <button
            key={d}
            className={`depth-btn ${depth === d ? 'active' : ''}`}
            onClick={() => setDepth(d)}
            disabled={disabled}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── FEATURE 3: Algorithm Switcher ───────────────────────────────────────────
function AlgorithmSwitcher({ algorithm, setAlgorithm, disabled }) {
  const algos = [
    { id: 'dijkstra', label: 'Dijkstra', desc: 'Shortest path scoring' },
    { id: 'bfs', label: 'BFS', desc: 'Breadth-first discovery' },
    { id: 'dfs', label: 'DFS', desc: 'Depth-first discovery' },
  ];
  return (
    <div className="algo-switcher">
      <label>Algorithm</label>
      <div className="algo-buttons">
        {algos.map((a) => (
          <button
            key={a.id}
            className={`algo-btn ${algorithm === a.id ? 'active' : ''}`}
            onClick={() => setAlgorithm(a.id)}
            disabled={disabled}
            title={a.desc}
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── FEATURE 3: Genre Filter Tags ────────────────────────────────────────────
function GenreFilter({ recommendations, activeGenres, setActiveGenres }) {
  const allGenres = [...new Set(recommendations.flatMap((r) => r.genres))].sort();
  if (allGenres.length === 0) return null;

  const toggle = (genre) => {
    setActiveGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  return (
    <div className="genre-filter">
      <span className="genre-filter-label">Filter:</span>
      {allGenres.map((genre) => (
        <button
          key={genre}
          className={`genre-filter-btn ${activeGenres.includes(genre) ? 'active' : ''}`}
          onClick={() => toggle(genre)}
        >
          {genre}
        </button>
      ))}
      {activeGenres.length > 0 && (
        <button className="genre-filter-clear" onClick={() => setActiveGenres([])}>
          ✕ Clear
        </button>
      )}
    </div>
  );
}

// ─── FEATURE 1: Algorithm Visualizer Panel ───────────────────────────────────
function AlgoVisualizerPanel({ steps, isOpen, onClose }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (playing) {
      timerRef.current = setInterval(() => {
        setStepIdx((i) => {
          if (i >= steps.length - 1) {
            setPlaying(false);
            clearInterval(timerRef.current);
            return i;
          }
          return i + 1;
        });
      }, 700);
    }
    return () => clearInterval(timerRef.current);
  }, [playing, steps.length]);

  if (!isOpen || !steps || steps.length === 0) return null;

  const step = steps[stepIdx];

  return (
    <div className="visualizer-panel">
      <div className="visualizer-header">
        <span className="visualizer-title">⚙ Dijkstra Visualizer</span>
        <button className="visualizer-close" onClick={onClose}>✕</button>
      </div>
      <div className="visualizer-step-info">
        Step {stepIdx + 1} / {steps.length} — visiting{' '}
        <span className="step-highlight">{step.visitingTitle}</span>
      </div>
      <div className="visualizer-distances">
        <div className="dist-header">Current distances:</div>
        {Object.entries(step.distances).map(([title, dist]) => (
          <div
            key={title}
            className={`dist-row ${step.visitingTitle === title ? 'dist-active' : ''} ${
              step.visitedSet.includes(
                parseInt(
                  Object.keys(step.distances).find((k) => step.distances[k] === dist)
                )
              )
                ? 'dist-visited'
                : ''
            }`}
          >
            <span className="dist-title">{title}</span>
            <span className="dist-val">{dist}</span>
          </div>
        ))}
      </div>
      <div className="visualizer-controls">
        <button
          className="vis-btn"
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          disabled={stepIdx === 0}
        >
          ◀
        </button>
        <button
          className="vis-btn vis-play"
          onClick={() => setPlaying((p) => !p)}
          disabled={stepIdx >= steps.length - 1}
        >
          {playing ? '⏸' : '▶'}
        </button>
        <button
          className="vis-btn"
          onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
          disabled={stepIdx >= steps.length - 1}
        >
          ▶
        </button>
        <button className="vis-btn" onClick={() => { setStepIdx(0); setPlaying(false); }}>
          ↺
        </button>
      </div>
    </div>
  );
}

// ─── FEATURE 2: Path Comparison Panel ────────────────────────────────────────
function PathComparisonPanel({ allMovies, onPathFound, loading }) {
  const [fromMovie, setFromMovie] = useState(null);
  const [toMovie, setToMovie] = useState(null);
  const [pathResult, setPathResult] = useState(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);

  const findPath = async () => {
    if (!fromMovie || !toMovie) return;
    setSearching(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/path`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromId: fromMovie.id, toId: toMovie.id }),
      });
      if (!res.ok) throw new Error('No path found');
      const data = await res.json();
      setPathResult(data);
      onPathFound && onPathFound(data);
    } catch {
      setError('No path found between these movies.');
      setPathResult(null);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="path-comparison">
      <div className="path-comparison-header">
        <span>⇄ Path Comparison</span>
      </div>
      <div className="path-comparison-body">
        <div className="path-search-row">
          <SearchBar
            onSearch={setFromMovie}
            loading={searching}
            placeholder="From movie..."
          />
          <span className="path-arrow">→</span>
          <SearchBar
            onSearch={setToMovie}
            loading={searching}
            placeholder="To movie..."
          />
          <button
            className="path-find-btn"
            onClick={findPath}
            disabled={!fromMovie || !toMovie || searching}
          >
            {searching ? '...' : 'Find'}
          </button>
        </div>
        {(fromMovie || toMovie) && (
          <div className="path-selected">
            <span>{fromMovie ? fromMovie.title : '?'}</span>
            <span className="path-arrow">→</span>
            <span>{toMovie ? toMovie.title : '?'}</span>
          </div>
        )}
        {error && <p className="path-error">{error}</p>}
        {pathResult && (
          <div className="path-result">
            <div className="path-distance">
              Distance: <strong>{pathResult.distance?.toFixed(2)}</strong>
            </div>
            <div className="path-chain">
              {pathResult.path.map((node, i) => (
                <React.Fragment key={node.id}>
                  <span className="path-node">{node.title}</span>
                  {i < pathResult.path.length - 1 && (
                    <span className="path-link">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── FEATURE 2: Watchlist Sidebar ────────────────────────────────────────────
function WatchlistSidebar({ watchlist, onRemove, onSelect, isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="watchlist-sidebar">
      <div className="watchlist-header">
        <span>★ Watchlist ({watchlist.length})</span>
        <button className="visualizer-close" onClick={onClose}>✕</button>
      </div>
      {watchlist.length === 0 ? (
        <p className="watchlist-empty">No movies saved yet. Click ★ on any card.</p>
      ) : (
        <div className="watchlist-list">
          {watchlist.map((movie) => (
            <div key={movie.id} className="watchlist-item">
              <span
                className="watchlist-title"
                onClick={() => { onSelect(movie); onClose(); }}
              >
                {movie.title}
              </span>
              <span className="watchlist-year">{movie.year}</span>
              <button
                className="watchlist-remove"
                onClick={() => onRemove(movie.id)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── FEATURE 4: Community Legend ─────────────────────────────────────────────
function CommunityLegend({ communities, isOpen }) {
  if (!isOpen || !communities) return null;
  const groups = {};
  communities.forEach(({ community, title }) => {
    if (!groups[community]) groups[community] = [];
    groups[community].push(title);
  });
  return (
    <div className="community-legend">
      <div className="legend-title">🏘 Communities</div>
      {Object.entries(groups).map(([idx, titles]) => (
        <div key={idx} className="legend-item">
          <span
            className="legend-dot"
            style={{ background: COMMUNITY_COLORS[idx % COMMUNITY_COLORS.length] }}
          />
          <span className="legend-movies">{titles.join(', ')}</span>
        </div>
      ))}
    </div>
  );
}

// ─── FEATURE 5: History Timeline ─────────────────────────────────────────────
function HistoryTimeline({ history, onSelect, isOpen, onClose }) {
  if (!isOpen) return null;
  return (
    <div className="history-timeline">
      <div className="watchlist-header">
        <span>⏱ Session Journey ({history.length})</span>
        <button className="visualizer-close" onClick={onClose}>✕</button>
      </div>
      {history.length === 0 ? (
        <p className="watchlist-empty">No history yet.</p>
      ) : (
        <div className="timeline-list">
          {history.map((item, i) => (
            <div key={`${item.id}-${i}`} className="timeline-item" onClick={() => onSelect(item)}>
              <div className="timeline-dot" />
              {i < history.length - 1 && <div className="timeline-line" />}
              <div className="timeline-info">
                <span className="timeline-title">{item.title}</span>
                <span className="timeline-time">
                  {new Date(item.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Graph Visualization (updated with community colors + path highlight) ────
function GraphVisualization({ graphData, selectedMovie, highlightPath, communityMode }) {
  const canvasRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!graphData || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    drawGraph(ctx, graphData, canvas.width, canvas.height);
  }, [graphData, scale, pan, highlightPath, communityMode]);

  const drawGraph = (ctx, data, width, height) => {
    const { nodes, edges, centerNode } = data;
    const centerX = width / 2 + pan.x;
    const centerY = height / 2 + pan.y;
    const radius = 120;
    const nodePositions = new Map();

    nodePositions.set(centerNode, { x: centerX, y: centerY });

    const neighbors = nodes.filter((n) => n.type === 'neighbor');
    neighbors.forEach((node, index) => {
      const angle = (index / neighbors.length) * Math.PI * 2;
      nodePositions.set(node.id, {
        x: centerX + Math.cos(angle) * radius * scale,
        y: centerY + Math.sin(angle) * radius * scale,
      });
    });

    const secondary = nodes.filter((n) => n.type === 'secondary');
    secondary.forEach((node, index) => {
      const angle = (index / secondary.length) * Math.PI * 2 + Math.PI / 4;
      nodePositions.set(node.id, {
        x: centerX + Math.cos(angle) * radius * 2 * scale,
        y: centerY + Math.sin(angle) * radius * 2 * scale,
      });
    });

    // Background
    ctx.fillStyle = '#0a0e27';
    ctx.fillRect(0, 0, width, height);

    // Highlight path edges
    const pathSet = new Set(highlightPath || []);

    // Draw edges
    edges.forEach((edge) => {
      const from = nodePositions.get(edge.from);
      const to = nodePositions.get(edge.to);
      if (from && to) {
        const isHighlighted =
          pathSet.has(edge.from) && pathSet.has(edge.to);
        ctx.strokeStyle = isHighlighted
          ? 'rgba(251,191,36,0.9)'
          : `rgba(100, 200, 255, ${0.2 + edge.weight * 0.3})`;
        ctx.lineWidth = isHighlighted ? 3 * scale : 2 * scale;
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }
    });

    // Draw nodes
    nodes.forEach((node) => {
      const pos = nodePositions.get(node.id);
      if (!pos) return;

      const r = node.type === 'start' ? 45 : node.type === 'neighbor' ? 35 : 25;
      const isInPath = pathSet.has(node.id);

      let color;
      if (communityMode) {
        color = COMMUNITY_COLORS[(node.community ?? 0) % COMMUNITY_COLORS.length];
      } else {
        color =
          node.type === 'start'
            ? '#00d9ff'
            : node.type === 'neighbor'
            ? '#ff6b9d'
            : '#a78bfa';
      }

      if (isInPath) {
        ctx.shadowColor = 'rgba(251,191,36,0.8)';
        ctx.shadowBlur = 24;
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = isInPath
        ? 'rgba(251,191,36,0.9)'
        : 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = isInPath ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label =
        node.label.length > 12 ? node.label.substring(0, 10) + '…' : node.label;
      ctx.fillText(label, pos.x, pos.y);
    });
  };

  const handleWheel = (e) => {
    e.preventDefault();
    setScale((s) => Math.max(0.5, Math.min(3, s + (e.deltaY > 0 ? -0.1 : 0.1))));
  };

  return (
    <div className="graph-visualization">
      <canvas ref={canvasRef} className="graph-canvas" onWheel={handleWheel} />
      <div className="graph-controls">
        <span className="zoom-indicator">{(scale * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}

// ─── Recommendation Card (with watchlist button) ──────────────────────────────
function RecommendationCard({ rec, onSelect, onWatchlist, isWatchlisted }) {
  const getScoreColor = (score) => {
    if (score >= 85) return '#00d9ff';
    if (score >= 70) return '#ff6b9d';
    return '#a78bfa';
  };

  return (
    <div className="rec-card" onClick={() => onSelect(rec)}>
      <div className="rec-header">
        <h3>{rec.title}</h3>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            className={`watchlist-star ${isWatchlisted ? 'starred' : ''}`}
            onClick={(e) => { e.stopPropagation(); onWatchlist(rec); }}
            title={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
          >
            ★
          </button>
          <div className="rec-score" style={{ backgroundColor: getScoreColor(rec.score) }}>
            {rec.score}%
          </div>
        </div>
      </div>
      <div className="rec-meta">
        <span className="rec-year">{rec.year}</span>
        <span className="rec-type">{rec.type}</span>
      </div>
      {rec.director && <p className="rec-director">Dir: {rec.director}</p>}
      <div className="rec-genres">
        {rec.genres.slice(0, 3).map((genre) => (
          <span key={genre} className="genre-tag">{genre}</span>
        ))}
      </div>
      <div className="rec-reasons">
        {rec.reasons.slice(0, 2).map((reason, i) => (
          <p key={i} className="reason">
            <span className="reason-bullet">→</span> {reason}
          </p>
        ))}
      </div>
      <div className="rec-path">Path length: {rec.path.length} steps</div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
function App() {
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [depth, setDepth] = useState(2);
  const [algorithm, setAlgorithm] = useState('dijkstra');
  const [recommendations, setRecommendations] = useState([]);
  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [allMovies, setAllMovies] = useState([]);

  // Feature states
  const [activeGenres, setActiveGenres] = useState([]);
  const [watchlist, setWatchlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('nexus_watchlist') || '[]'); }
    catch { return []; }
  });
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [dijkstraSteps, setDijkstraSteps] = useState([]);
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [showPathPanel, setShowPathPanel] = useState(false);
  const [highlightPath, setHighlightPath] = useState([]);
  const [communityMode, setCommunityMode] = useState(false);
  const [communities, setCommunities] = useState([]);
  const [showCommunityLegend, setShowCommunityLegend] = useState(false);

  // Load all movies + communities on mount
  useEffect(() => {
    const init = async () => {
      try {
        const [moviesRes, communityRes] = await Promise.all([
          fetch(`${API_BASE}/movies`),
          fetch(`${API_BASE}/communities`),
        ]);
        setAllMovies(await moviesRes.json());
        setCommunities(await communityRes.json());
      } catch (err) {
        console.error('Init error:', err);
      }
    };
    init();
  }, []);

  // Persist watchlist
  useEffect(() => {
    localStorage.setItem('nexus_watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  const handleSearch = async (movie) => {
    setSelectedMovie(movie);
    setLoading(true);
    setActiveGenres([]);
    setHighlightPath([]);

    // Add to history
    const historyEntry = { id: movie.id, title: movie.title, timestamp: Date.now() };
    setSessionHistory((prev) => [...prev, historyEntry]);

    try {
      const [recRes, graphRes] = await Promise.all([
        fetch(`${API_BASE}/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ movieId: movie.id, depth, algorithm }),
        }),
        fetch(`${API_BASE}/graph/${movie.id}`),
      ]);
      const recData = await recRes.json();
      const graphD = await graphRes.json();
      setRecommendations(recData.recommendations);
      setGraphData(graphD);

      // Fetch dijkstra steps for visualizer (first recommendation if any)
      if (recData.recommendations.length > 0) {
        try {
          const vizRes = await fetch(`${API_BASE}/visualize-dijkstra`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fromId: movie.id,
              toId: recData.recommendations[0].id,
            }),
          });
          const vizData = await vizRes.json();
          setDijkstraSteps(vizData.steps || []);
        } catch {}
      }
    } catch (err) {
      console.error('Error fetching:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecommendationSelect = (rec) => {
    const movie = allMovies.find((m) => m.id === rec.id);
    if (movie) handleSearch(movie);
  };

  const toggleWatchlist = (movie) => {
    setWatchlist((prev) =>
      prev.find((m) => m.id === movie.id)
        ? prev.filter((m) => m.id !== movie.id)
        : [...prev, movie]
    );
  };

  const handlePathFound = (pathData) => {
    setHighlightPath(pathData.path.map((n) => n.id));
  };

  // Filtered recommendations
  const filteredRecs =
    activeGenres.length === 0
      ? recommendations
      : recommendations.filter((r) =>
          activeGenres.every((g) => r.genres.includes(g))
        );

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">
            <svg className="title-icon" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="1"></circle>
              <circle cx="12" cy="5" r="1"></circle>
              <circle cx="12" cy="19" r="1"></circle>
              <circle cx="5" cy="12" r="1"></circle>
              <circle cx="19" cy="12" r="1"></circle>
              <circle cx="8" cy="8" r="1"></circle>
              <circle cx="16" cy="16" r="1"></circle>
              <circle cx="8" cy="16" r="1"></circle>
              <circle cx="16" cy="8" r="1"></circle>
            </svg>
            NEXUS
          </h1>
          <p className="app-subtitle">Find films through graph-based discovery</p>

          {/* Header action buttons */}
          <div className="header-actions">
            <button
              className={`header-btn ${showVisualizer ? 'active' : ''}`}
              onClick={() => setShowVisualizer((v) => !v)}
              title="Dijkstra Visualizer"
            >
              ⚙ Visualizer
            </button>
            <button
              className={`header-btn ${showPathPanel ? 'active' : ''}`}
              onClick={() => setShowPathPanel((v) => !v)}
              title="Path Comparison"
            >
              ⇄ Path
            </button>
            <button
              className={`header-btn ${communityMode ? 'active' : ''}`}
              onClick={() => {
                setCommunityMode((v) => !v);
                setShowCommunityLegend((v) => !v);
              }}
              title="Community Mode"
            >
              🏘 Clusters
            </button>
            <button
              className={`header-btn ${showHistory ? 'active' : ''}`}
              onClick={() => setShowHistory((v) => !v)}
              title="Session History"
            >
              ⏱ History
            </button>
            <button
              className={`header-btn watchlist-btn ${showWatchlist ? 'active' : ''}`}
              onClick={() => setShowWatchlist((v) => !v)}
            >
              ★ {watchlist.length}
            </button>
          </div>
        </div>
      </header>

      {/* Path Comparison Panel (collapsible) */}
      {showPathPanel && (
        <PathComparisonPanel
          allMovies={allMovies}
          onPathFound={handlePathFound}
          loading={loading}
        />
      )}

      <main className="app-main">
        {/* Control Panel */}
        <div className="control-panel">
          <SearchBar onSearch={handleSearch} loading={loading} />
          {selectedMovie && (
            <DepthSelector depth={depth} setDepth={setDepth} disabled={loading} />
          )}
          <AlgorithmSwitcher
            algorithm={algorithm}
            setAlgorithm={setAlgorithm}
            disabled={loading}
          />
          {selectedMovie && (
            <button
              className="explore-btn"
              onClick={() => handleSearch(selectedMovie)}
              disabled={loading}
            >
              {loading ? 'Analyzing...' : 'Explore Paths'}
            </button>
          )}
        </div>

        {/* Visualizer Panel */}
        <AlgoVisualizerPanel
          steps={dijkstraSteps}
          isOpen={showVisualizer}
          onClose={() => setShowVisualizer(false)}
        />

        {/* Main Content */}
        <div className="content-area">
          {selectedMovie && graphData ? (
            <>
              {/* Left: Graph */}
              <div className="graph-section">
                <div className="section-label">
                  Connection Map
                  {communityMode && (
                    <span className="community-badge"> · Community Mode ON</span>
                  )}
                </div>
                <GraphVisualization
                  graphData={graphData}
                  selectedMovie={selectedMovie}
                  highlightPath={highlightPath}
                  communityMode={communityMode}
                />
                <CommunityLegend
                  communities={communities}
                  isOpen={showCommunityLegend && communityMode}
                />
              </div>

              {/* Right: Recommendations */}
              <div className="recommendations-section">
                <div className="section-label">
                  Top picks from{' '}
                  <span style={{ color: 'var(--color-accent-cyan)' }}>
                    {selectedMovie.title}
                  </span>
                  {' '}· <span style={{ color: 'var(--color-accent-purple)', fontSize: 10 }}>
                    {algorithm.toUpperCase()}
                  </span>
                </div>
                <GenreFilter
                  recommendations={recommendations}
                  activeGenres={activeGenres}
                  setActiveGenres={setActiveGenres}
                />
                <div className="recommendations-list">
                  {filteredRecs.length > 0 ? (
                    filteredRecs.map((rec) => (
                      <RecommendationCard
                        key={rec.id}
                        rec={rec}
                        onSelect={handleRecommendationSelect}
                        onWatchlist={toggleWatchlist}
                        isWatchlisted={!!watchlist.find((m) => m.id === rec.id)}
                      />
                    ))
                  ) : (
                    <p className="no-results">
                      {activeGenres.length > 0
                        ? 'No results for selected genres.'
                        : 'No recommendations found.'}
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">◆</div>
              <h2>Start Your Journey</h2>
              <p>Search for a movie or game to discover connections</p>
              <p className="empty-hint">Try: Inception, The Dark Knight, or The Matrix</p>
            </div>
          )}
        </div>
      </main>

      {/* Overlays */}
      <WatchlistSidebar
        watchlist={watchlist}
        onRemove={(id) => setWatchlist((prev) => prev.filter((m) => m.id !== id))}
        onSelect={handleSearch}
        isOpen={showWatchlist}
        onClose={() => setShowWatchlist(false)}
      />
      <HistoryTimeline
        history={sessionHistory}
        onSelect={handleSearch}
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
      />

      <footer className="app-footer">
        <p>Smart Media Recommender · Powered by Graph Algorithms · Dijkstra · BFS · DFS · Union-Find</p>
      </footer>
    </div>
  );
}

export default App;
