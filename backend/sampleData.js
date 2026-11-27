// backend/sampleData.js
// Sample media database with pre-calculated connections

const MOVIES = [
  {
    id: 1,
    title: "Inception",
    type: "movie",
    year: 2010,
    director: "Christopher Nolan",
    actors: ["Leonardo DiCaprio", "Marion Cotillard", "Ellen Page"],
    genres: ["Sci-Fi", "Thriller", "Action"],
    rating: 8.8,
    plot: "A skilled thief who steals corporate secrets through dream-sharing technology.",
  },
  {
    id: 2,
    title: "Interstellar",
    type: "movie",
    year: 2014,
    director: "Christopher Nolan",
    actors: ["Matthew McConaughey", "Anne Hathaway", "Jessica Chastain"],
    genres: ["Sci-Fi", "Drama", "Adventure"],
    rating: 8.7,
    plot: "A team of explorers travel through a wormhole in space.",
  },
  {
    id: 3,
    title: "The Dark Knight",
    type: "movie",
    year: 2008,
    director: "Christopher Nolan",
    actors: ["Christian Bale", "Heath Ledger", "Aaron Eckhart"],
    genres: ["Crime", "Drama", "Thriller"],
    rating: 9.0,
    plot: "Batman faces the Joker, a criminal mastermind who wants to plunge Gotham into anarchy.",
  },
  {
    id: 4,
    title: "The Matrix",
    type: "movie",
    year: 1999,
    director: "The Wachowskis",
    actors: ["Keanu Reeves", "Laurence Fishburne", "Carrie-Anne Moss"],
    genres: ["Sci-Fi", "Action"],
    rating: 8.7,
    plot: "A hacker discovers the true nature of reality and his role in the war against its controllers.",
  },
  {
    id: 5,
    title: "Dark City",
    type: "movie",
    year: 1998,
    director: "Alex Proyas",
    actors: ["Rufus Sewell", "William Hurt", "Kiefer Sutherland"],
    genres: ["Sci-Fi", "Film-Noir", "Thriller"],
    rating: 7.7,
    plot: "A man struggles to piece together fragments of his memory.",
  },
  {
    id: 6,
    title: "Se7en",
    type: "movie",
    year: 1995,
    director: "David Fincher",
    actors: ["Brad Pitt", "Morgan Freeman", "Gwyneth Paltrow"],
    genres: ["Crime", "Drama", "Thriller"],
    rating: 8.6,
    plot: "Two detectives hunt a serial killer who uses the seven deadly sins as his pattern.",
  },
  {
    id: 7,
    title: "Shutter Island",
    type: "movie",
    year: 2010,
    director: "Martin Scorsese",
    actors: ["Leonardo DiCaprio", "Mark Ruffalo", "Ben Kingsley"],
    genres: ["Drama", "Mystery", "Thriller"],
    rating: 8.2,
    plot: "A U.S. Marshal investigates the disappearance of a patient in a hospital for the criminally insane.",
  },
  {
    id: 8,
    title: "Arrival",
    type: "movie",
    year: 2016,
    director: "Denis Villeneuve",
    actors: ["Amy Adams", "Jeremy Renner", "Forest Whitaker"],
    genres: ["Sci-Fi", "Drama"],
    rating: 7.9,
    plot: "A linguist is recruited to communicate with aliens that have landed on Earth.",
  },
  {
    id: 9,
    title: "Blade Runner",
    type: "movie",
    year: 1982,
    director: "Ridley Scott",
    actors: ["Harrison Ford", "Rutger Hauer", "Sean Young"],
    genres: ["Sci-Fi", "Film-Noir", "Thriller"],
    rating: 8.1,
    plot: "A blade runner must pursue and terminate four replicants who stole a ship.",
  },
  {
    id: 10,
    title: "Eternal Sunshine of the Spotless Mind",
    type: "movie",
    year: 2004,
    director: "Michel Gondry",
    actors: ["Jim Carrey", "Kate Winslet", "Kirsten Dunst"],
    genres: ["Sci-Fi", "Romance", "Drama"],
    rating: 8.3,
    plot: "A couple undergo a procedure to erase each other from their memories.",
  },
  {
    id: 11,
    title: "American Hustle",
    type: "movie",
    year: 2013,
    director: "David O. Russell",
    actors: ["Christian Bale", "Bradley Cooper", "Amy Adams"],
    genres: ["Crime", "Drama"],
    rating: 7.1,
    plot: "Con artists plan the ultimate gambit under the FBI's watchful eye.",
  },
  {
    id: 12,
    title: "3:10 to Yuma",
    type: "movie",
    year: 2007,
    director: "James Mangold",
    actors: ["Christian Bale", "Russell Crowe"],
    genres: ["Crime", "Drama", "Western"],
    rating: 7.6,
    plot: "A rancher escorts a high-powered criminal to a train in Arizona.",
  },
];

// CONNECTION WEIGHTS (lower = better connection)
const CONNECTIONS = [
  // Inception connections
  {
    from: 1,
    to: 2,
    weight: 0.15,
    type: "common_director",
    reason: "Both directed by Christopher Nolan",
  },
  {
    from: 1,
    to: 7,
    weight: 0.2,
    type: "common_actor",
    reason: "Both star Leonardo DiCaprio",
  },
  {
    from: 1,
    to: 10,
    weight: 0.35,
    type: "similar_genre",
    reason: "Both are mind-bending Sci-Fi",
  },
  {
    from: 1,
    to: 4,
    weight: 0.4,
    type: "similar_genre",
    reason: "Both feature complex sci-fi concepts",
  },

  // Interstellar connections
  {
    from: 2,
    to: 3,
    weight: 0.15,
    type: "common_director",
    reason: "Both directed by Christopher Nolan",
  },
  {
    from: 2,
    to: 8,
    weight: 0.3,
    type: "similar_genre",
    reason: "Both are intelligent sci-fi dramas",
  },

  // The Dark Knight connections
  {
    from: 3,
    to: 11,
    weight: 0.25,
    type: "common_actor",
    reason: "Both star Christian Bale",
  },
  {
    from: 3,
    to: 12,
    weight: 0.25,
    type: "common_actor",
    reason: "Both star Christian Bale",
  },
  {
    from: 3,
    to: 6,
    weight: 0.35,
    type: "similar_genre",
    reason: "Both are intense crime thrillers",
  },

  // The Matrix connections
  {
    from: 4,
    to: 5,
    weight: 0.3,
    type: "similar_aesthetic",
    reason: "Both are neo-noir sci-fi classics",
  },
  {
    from: 4,
    to: 9,
    weight: 0.3,
    type: "similar_aesthetic",
    reason: "Both are iconic cyberpunk/noir sci-fi",
  },

  // Dark City connections
  {
    from: 5,
    to: 9,
    weight: 0.25,
    type: "similar_aesthetic",
    reason: "Both are noir sci-fi masterpieces",
  },
  {
    from: 5,
    to: 10,
    weight: 0.4,
    type: "similar_genre",
    reason: "Both explore reality and memory",
  },

  // Se7en connections
  {
    from: 6,
    to: 7,
    weight: 0.35,
    type: "similar_genre",
    reason: "Both are dark psychological thrillers",
  },

  // Shutter Island connections
  {
    from: 7,
    to: 10,
    weight: 0.35,
    type: "similar_theme",
    reason: "Both explore memory and psychology",
  },

  // Arrival connections
  {
    from: 8,
    to: 2,
    weight: 0.3,
    type: "similar_genre",
    reason: "Both are thoughtful sci-fi dramas",
  },
  {
    from: 8,
    to: 10,
    weight: 0.4,
    type: "similar_genre",
    reason: "Both are cerebral and emotional sci-fi",
  },

  // Blade Runner connections
  {
    from: 9,
    to: 4,
    weight: 0.3,
    type: "similar_aesthetic",
    reason: "Both are foundational sci-fi cinema",
  },

  // Eternal Sunshine connections
  {
    from: 10,
    to: 4,
    weight: 0.35,
    type: "similar_theme",
    reason: "Both explore consciousness and reality",
  },

  // American Hustle connections
  {
    from: 11,
    to: 6,
    weight: 0.4,
    type: "similar_genre",
    reason: "Both are stylish crime dramas",
  },

  // 3:10 to Yuma connections
  {
    from: 12,
    to: 11,
    weight: 0.4,
    type: "similar_genre",
    reason: "Both are tense character-driven dramas",
  },
];

module.exports = { MOVIES, CONNECTIONS };
