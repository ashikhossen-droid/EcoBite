import { Link } from 'react-router-dom';
import { Leaf } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-green text-white">
            <Leaf className="h-4 w-4 text-fresh-green" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-primary-green">EcoBite</p>
            <p className="text-xs text-dark-text/65">
              Save Food. Save Money. Save the Planet. (Cash on Pickup)
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-sm text-dark-text/75">
          <Link to="/marketplace" className="hover:text-primary-green">
            Marketplace
          </Link>
          <Link to="/about" className="hover:text-primary-green">
            About EcoBite
          </Link>
          <Link to="/register" className="hover:text-primary-green">
            Partner With Us
          </Link>
        </div>
      </div>
    </footer>
  );
}
