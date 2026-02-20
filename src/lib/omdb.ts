const OMDB_API_KEY = '2fc3e97e';
const OMDB_BASE_URL = 'https://www.omdbapi.com/';

export interface Movie {
  Title: string;
  Year: string;
  imdbID: string;
  Type: string;
  Poster: string;
  Plot?: string;
  Genre?: string;
  Runtime?: string;
  imdbRating?: string;
  Director?: string;
  Actors?: string;
}

export async function searchMovies(query: string): Promise<Movie[]> {
  const res = await fetch(`${OMDB_BASE_URL}?apikey=${OMDB_API_KEY}&s=${encodeURIComponent(query)}&type=movie`);
  const data = await res.json();
  if (data.Response === 'True') {
    return data.Search;
  }
  return [];
}

export async function getMovieDetails(imdbID: string): Promise<Movie | null> {
  const res = await fetch(`${OMDB_BASE_URL}?apikey=${OMDB_API_KEY}&i=${encodeURIComponent(imdbID)}&plot=full`);
  const data = await res.json();
  if (data.Response === 'True') {
    return data;
  }
  return null;
}
