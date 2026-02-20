import { useEffect, useState, useCallback } from 'react';
import { Play, Info } from 'lucide-react';
import Navbar from '@/components/Navbar';
import MovieRow from '@/components/MovieRow';
import MovieModal from '@/components/MovieModal';
import { searchMovies, getMovieDetails, type Movie } from '@/lib/omdb';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  { title: 'Trending Now', query: 'avengers' },
  { title: 'Action Movies', query: 'fast furious' },
  { title: 'Sci-Fi Picks', query: 'interstellar' },
  { title: 'Comedies', query: 'comedy 2023' },
  { title: 'Thriller', query: 'thriller' },
  { title: 'Drama', query: 'drama oscar' },
];

const Index = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [movieRows, setMovieRows] = useState<Record<string, Movie[]>>({});
  const [heroMovie, setHeroMovie] = useState<Movie | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isAuthenticated, navigate]);

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    const results: Record<string, Movie[]> = {};
    
    await Promise.all(
      CATEGORIES.map(async (cat) => {
        const movies = await searchMovies(cat.query);
        results[cat.title] = movies;
      })
    );

    setMovieRows(results);

    // Get a hero movie with full details
    const trendingMovies = results['Trending Now'];
    if (trendingMovies && trendingMovies.length > 0) {
      const randomIndex = Math.floor(Math.random() * Math.min(5, trendingMovies.length));
      const details = await getMovieDetails(trendingMovies[randomIndex].imdbID);
      if (details) setHeroMovie(details);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchMovies();
    }
  }, [isAuthenticated, fetchMovies]);

  const handleMovieClick = async (movie: Movie) => {
    const details = await getMovieDetails(movie.imdbID);
    if (details) setSelectedMovie(details);
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      {heroMovie && (
        <div className="relative h-[85vh] w-full">
          <img
            src={heroMovie.Poster !== 'N/A' ? heroMovie.Poster : '/placeholder.svg'}
            alt={heroMovie.Title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 netflix-gradient-bottom" />
          <div className="absolute inset-0 netflix-gradient-left" />

          <div className="absolute bottom-[20%] left-4 md:left-12 max-w-lg z-10 animate-fade-in">
            <h1 className="text-5xl md:text-7xl font-display text-foreground tracking-wider text-shadow-hero mb-4">
              {heroMovie.Title}
            </h1>
            {heroMovie.Plot && (
              <p className="text-foreground/80 text-sm md:text-base mb-6 line-clamp-3">
                {heroMovie.Plot}
              </p>
            )}
            <div className="flex gap-3">
              <button className="flex items-center gap-2 px-6 py-2.5 rounded-md bg-foreground text-background font-semibold hover:bg-foreground/80 transition-colors">
                <Play className="w-5 h-5" fill="currentColor" /> Play
              </button>
              <button
                onClick={() => setSelectedMovie(heroMovie)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-md bg-secondary/80 text-foreground font-semibold hover:bg-secondary transition-colors"
              >
                <Info className="w-5 h-5" /> More Info
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {/* Movie Rows */}
      <div className={heroMovie ? '-mt-20 relative z-10' : 'pt-24'}>
        {CATEGORIES.map((cat) => (
          <MovieRow
            key={cat.title}
            title={cat.title}
            movies={movieRows[cat.title] || []}
            onMovieClick={handleMovieClick}
          />
        ))}
      </div>

      {/* Movie Detail Modal */}
      {selectedMovie && (
        <MovieModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />
      )}
    </div>
  );
};

export default Index;
