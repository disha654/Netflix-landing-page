import { Link } from 'react-router-dom';
import { Search, Bell, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 md:px-12 py-4 bg-gradient-to-b from-background to-transparent">
      <div className="flex items-center gap-8">
        <Link to="/">
          <h1 className="text-3xl font-display text-primary tracking-widest">MOVIEFLIX</h1>
        </Link>
        <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
          <Link to="/" className="text-foreground hover:text-muted-foreground transition-colors">Home</Link>
          <span className="cursor-pointer hover:text-foreground transition-colors">TV Shows</span>
          <span className="cursor-pointer hover:text-foreground transition-colors">Movies</span>
          <span className="cursor-pointer hover:text-foreground transition-colors">New & Popular</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Search className="w-5 h-5 text-foreground cursor-pointer hover:text-muted-foreground transition-colors" />
        <Bell className="w-5 h-5 text-foreground cursor-pointer hover:text-muted-foreground transition-colors" />
        {user && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <button onClick={logout} className="text-muted-foreground hover:text-foreground transition-colors">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
