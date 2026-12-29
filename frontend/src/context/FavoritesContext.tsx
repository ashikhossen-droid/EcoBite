import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const FAVORITES_STORAGE_KEY = 'ecobite_favorites_v1';

function readInitialFavorites(): string[] {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is string => typeof item === 'string');
        }
      }
    }
  } catch {
    // Ignore storage unavailability
  }
  return ['food-1', 'food-10'];
}

export interface FavoritesContextValue {
  favoriteIds: string[];
  isFavorite: (foodId: string) => boolean;
  toggleFavorite: (foodId: string) => boolean;
  clearFavorites: () => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(readInitialFavorites);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
      }
    } catch {
      // Ignore storage unavailability
    }
  }, [favoriteIds]);

  const isFavorite = useCallback(
    (foodId: string) => favoriteIds.includes(foodId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (foodId: string): boolean => {
      const currentlyFav = favoriteIds.includes(foodId);
      setFavoriteIds((prev) =>
        prev.includes(foodId) ? prev.filter((id) => id !== foodId) : [foodId, ...prev]
      );
      return !currentlyFav;
    },
    [favoriteIds]
  );

  const clearFavorites = useCallback(() => {
    setFavoriteIds([]);
  }, []);

  return (
    <FavoritesContext.Provider
      value={{
        favoriteIds,
        isFavorite,
        toggleFavorite,
        clearFavorites,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavorites must be used inside FavoritesProvider');
  }
  return ctx;
}
