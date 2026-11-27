// backend/userPreferences.js
// User preferences and favorites management

class UserPreferences {
  constructor() {
    this.users = new Map(); // userId -> userData
    this.nextUserId = 1;
  }

  // Create new user
  createUser(name, email) {
    const userId = this.nextUserId++;
    this.users.set(userId, {
      id: userId,
      name,
      email,
      favorites: new Set(),
      watchHistory: [],
      playHistory: [],
      preferences: {
        genres: [],
        minRating: 6.0,
        maxYear: new Date().getFullYear(),
        minYear: 1980,
        types: ['movie', 'game'], // Include both
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return userId;
  }

  // Add to favorites
  addFavorite(userId, mediaId) {
    if (!this.users.has(userId)) return false;
    this.users.get(userId).favorites.add(mediaId);
    this._updateTimestamp(userId);
    return true;
  }

  // Remove from favorites
  removeFavorite(userId, mediaId) {
    if (!this.users.has(userId)) return false;
    this.users.get(userId).favorites.delete(mediaId);
    this._updateTimestamp(userId);
    return true;
  }

  // Get favorites
  getFavorites(userId) {
    if (!this.users.has(userId)) return [];
    return Array.from(this.users.get(userId).favorites);
  }

  // Add to watch/play history
  addToHistory(userId, mediaId, type) {
    if (!this.users.has(userId)) return false;

    const user = this.users.get(userId);
    const historyItem = {
      mediaId,
      type,
      timestamp: new Date(),
    };

    if (type === 'movie') {
      user.watchHistory.unshift(historyItem);
      if (user.watchHistory.length > 100) user.watchHistory.pop();
    } else if (type === 'game') {
      user.playHistory.unshift(historyItem);
      if (user.playHistory.length > 100) user.playHistory.pop();
    }

    this._updateTimestamp(userId);
    return true;
  }

  // Get history
  getHistory(userId, limit = 20) {
    if (!this.users.has(userId)) return [];
    const user = this.users.get(userId);
    const combined = [
      ...user.watchHistory.map((h) => ({ ...h, mediaType: 'movie' })),
      ...user.playHistory.map((h) => ({ ...h, mediaType: 'game' })),
    ];
    return combined.sort((a, b) => b.timestamp - a.timestamp).slice(0, limit);
  }

  // Update preferences
  updatePreferences(userId, preferences) {
    if (!this.users.has(userId)) return false;

    const user = this.users.get(userId);
    user.preferences = {
      ...user.preferences,
      ...preferences,
    };

    this._updateTimestamp(userId);
    return true;
  }

  // Get user preferences
  getPreferences(userId) {
    if (!this.users.has(userId)) return null;
    return this.users.get(userId).preferences;
  }

  // Get user profile
  getProfile(userId) {
    if (!this.users.has(userId)) return null;
    const user = this.users.get(userId);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      favoritesCount: user.favorites.size,
      watchCount: user.watchHistory.length,
      playCount: user.playHistory.length,
      createdAt: user.createdAt,
    };
  }

  // Get recommendations based on user preferences
  filterByPreferences(allMedia, userId) {
    if (!this.users.has(userId)) return allMedia;

    const prefs = this.users.get(userId).preferences;
    return allMedia.filter((media) => {
      // Type filter
      if (!prefs.types.includes(media.type)) return false;

      // Rating filter
      if (media.rating < prefs.minRating) return false;

      // Year filter
      if (media.year < prefs.minYear || media.year > prefs.maxYear) return false;

      // Genre filter
      if (prefs.genres.length > 0) {
        const hasGenre = prefs.genres.some((g) => media.genres.includes(g));
        if (!hasGenre) return false;
      }

      return true;
    });
  }

  // Get statistics for user
  getStatistics(userId) {
    if (!this.users.has(userId)) return null;

    const user = this.users.get(userId);
    const watchHistory = user.watchHistory;
    const playHistory = user.playHistory;

    return {
      totalFavorites: user.favorites.size,
      moviesWatched: watchHistory.length,
      gamesPlayed: playHistory.length,
      lastActivityDate: Math.max(
        watchHistory[0]?.timestamp || 0,
        playHistory[0]?.timestamp || 0
      ),
      memberSince: user.createdAt,
      preferredTypes: user.preferences.types,
    };
  }

  _updateTimestamp(userId) {
    if (this.users.has(userId)) {
      this.users.get(userId).updatedAt = new Date();
    }
  }
}

// Advanced Filter Engine
class FilterEngine {
  static applyFilters(media, filters) {
    let results = [...media];

    // Type filter
    if (filters.types && filters.types.length > 0) {
      results = results.filter((m) => filters.types.includes(m.type));
    }

    // Genre filter
    if (filters.genres && filters.genres.length > 0) {
      results = results.filter((m) =>
        filters.genres.some((g) => m.genres.includes(g))
      );
    }

    // Rating filter
    if (filters.minRating !== undefined) {
      results = results.filter((m) => m.rating >= filters.minRating);
    }

    if (filters.maxRating !== undefined) {
      results = results.filter((m) => m.rating <= filters.maxRating);
    }

    // Year filter
    if (filters.minYear !== undefined) {
      results = results.filter((m) => m.year >= filters.minYear);
    }

    if (filters.maxYear !== undefined) {
      results = results.filter((m) => m.year <= filters.maxYear);
    }

    // Director filter (movies only)
    if (filters.director) {
      results = results.filter(
        (m) =>
          m.type === 'movie' &&
          m.director.toLowerCase().includes(filters.director.toLowerCase())
      );
    }

    // Actor filter (movies only)
    if (filters.actor) {
      results = results.filter(
        (m) =>
          m.type === 'movie' &&
          m.actors.some((a) =>
            a.toLowerCase().includes(filters.actor.toLowerCase())
          )
      );
    }

    // Developer filter (games only)
    if (filters.developer) {
      results = results.filter(
        (m) =>
          m.type === 'game' &&
          m.developer.toLowerCase().includes(filters.developer.toLowerCase())
      );
    }

    // Platform filter (games only)
    if (filters.platforms && filters.platforms.length > 0) {
      results = results.filter(
        (m) =>
          m.type !== 'game' ||
          filters.platforms.some((p) => m.platforms.includes(p))
      );
    }

    // Search text
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      results = results.filter(
        (m) =>
          m.title.toLowerCase().includes(searchLower) ||
          m.plot.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    if (filters.sortBy) {
      results = FilterEngine.sortResults(results, filters.sortBy);
    }

    return results;
  }

  static sortResults(results, sortBy) {
    const sorted = [...results];

    switch (sortBy) {
      case 'rating_desc':
        return sorted.sort((a, b) => b.rating - a.rating);
      case 'rating_asc':
        return sorted.sort((a, b) => a.rating - b.rating);
      case 'year_desc':
        return sorted.sort((a, b) => b.year - a.year);
      case 'year_asc':
        return sorted.sort((a, b) => a.year - b.year);
      case 'title_asc':
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case 'title_desc':
        return sorted.sort((a, b) => b.title.localeCompare(a.title));
      default:
        return sorted;
    }
  }

  // Get available genres from all media
  static getAvailableGenres(allMedia) {
    const genres = new Set();
    allMedia.forEach((m) => {
      m.genres.forEach((g) => genres.add(g));
    });
    return Array.from(genres).sort();
  }

  // Get available years
  static getAvailableYears(allMedia) {
    const years = new Set();
    allMedia.forEach((m) => years.add(m.year));
    return Array.from(years).sort((a, b) => a - b);
  }

  // Get rating range
  static getRatingRange(allMedia) {
    const ratings = allMedia.map((m) => m.rating);
    return {
      min: Math.floor(Math.min(...ratings) * 10) / 10,
      max: Math.ceil(Math.max(...ratings) * 10) / 10,
    };
  }

  // Get available platforms (games)
  static getAvailablePlatforms(allMedia) {
    const platforms = new Set();
    allMedia
      .filter((m) => m.type === 'game')
      .forEach((m) => {
        m.platforms.forEach((p) => platforms.add(p));
      });
    return Array.from(platforms).sort();
  }
}

module.exports = { UserPreferences, FilterEngine };
