import { X, Play, Plus } from 'lucide-react';
import type { Movie } from '@/lib/omdb';

interface MovieModalProps {
  movie: Movie;
  onClose: () => void;
}

const MovieModal = ({ movie, onClose }: MovieModalProps) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="glass-card rounded-xl max-w-2xl w-full mx-4 overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative">
          <img
            src={movie.Poster !== 'N/A' ? movie.Poster : '/placeholder.svg'}
            alt={movie.Title}
            className="w-full h-[300px] object-cover"
          />
          <div className="absolute inset-0 netflix-gradient-bottom" />
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-secondary flex items-center justify-center hover:bg-accent transition-colors"
          >
            <X className="w-4 h-4 text-foreground" />
          </button>
          <div className="absolute bottom-4 left-6">
            <h2 className="text-3xl font-display text-foreground tracking-wider">{movie.Title}</h2>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-6 py-2 rounded-md bg-foreground text-background font-semibold hover:bg-foreground/90 transition-colors">
              <Play className="w-5 h-5" fill="currentColor" /> Play
            </button>
            <button className="flex items-center gap-2 px-4 py-2 rounded-full border border-border text-foreground hover:border-foreground transition-colors">
              <Plus className="w-5 h-5" /> My List
            </button>
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            {movie.imdbRating && (
              <span className="text-primary font-semibold">{movie.imdbRating}/10</span>
            )}
            {movie.Year && <span>{movie.Year}</span>}
            {movie.Runtime && <span>{movie.Runtime}</span>}
            {movie.Genre && (
              <span className="border border-border px-2 py-0.5 rounded text-xs">
                {movie.Genre}
              </span>
            )}
          </div>

          {movie.Plot && (
            <p className="text-foreground/80 text-sm leading-relaxed">{movie.Plot}</p>
          )}

          <div className="text-sm text-muted-foreground space-y-1">
            {movie.Director && <p><span className="text-foreground/60">Director:</span> {movie.Director}</p>}
            {movie.Actors && <p><span className="text-foreground/60">Cast:</span> {movie.Actors}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieModal;
