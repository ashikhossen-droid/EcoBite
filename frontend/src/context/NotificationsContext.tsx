import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getFoods } from '../services/foods';
import { isMockMode } from '../services/auth';
import { getStoredToken } from '../services/api';
import {
  BackendNotification,
  getBackendNotifications,
  markAllBackendNotificationsRead,
  markBackendNotificationRead,
} from '../services/extras';
import { FoodItem } from '../types';
import { calculateDynamicPrice } from '../utils/pricing';
import { useFavorites } from './FavoritesContext';

const READ_STORAGE_KEY = 'ecobite_read_notifications_v1';

export interface AppNotification {
  id: string;
  foodId: string;
  foodName: string;
  foodNameBn?: string;
  restaurantName: string;
  discountPercent: number;
  currentPrice: number;
  closingTime: string;
  read: boolean;
}

export interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => Promise<void>;
}

function readPersistedReadIds(): string[] {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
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
  return [];
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { favoriteIds } = useFavorites();
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [serverNotifs, setServerNotifs] = useState<BackendNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>(readPersistedReadIds);

  const refreshNotifications = useCallback(async () => {
    try {
      const list = await getFoods({});
      setFoods(list);
      if (!isMockMode() && getStoredToken()) {
        const rows = await getBackendNotifications();
        setServerNotifs(rows);
      }
    } catch {
      // Ignore background notification polling failures cleanly
    }
  }, []);

  useEffect(() => {
    void refreshNotifications();
    const timer = window.setInterval(() => {
      void refreshNotifications();
    }, 30000);
    return () => {
      window.clearInterval(timer);
    };
  }, [refreshNotifications]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(readIds));
      }
    } catch {
      // Ignore storage unavailability
    }
  }, [readIds]);

  const notifications = useMemo<AppNotification[]>(() => {
    const nowMs = Date.now();
    const mockEnabled = isMockMode();
    const readSet = new Set(readIds);
    const favSet = new Set(favoriteIds);

    const serverMapped: AppNotification[] = serverNotifs.map((n) => {
      const foodIdMatch = n.link?.match(/\/(?:foods|items)\/([^/?#]+)/);
      return {
        id: `srv:${n.id}`,
        foodId: foodIdMatch?.[1] ?? '',
        foodName: n.title,
        restaurantName: n.body,
        discountPercent: 0,
        currentPrice: 0,
        closingTime: n.createdAt,
        read: Boolean(n.readAt) || readSet.has(`srv:${n.id}`),
      };
    });

    const priceDrops = foods
      .filter((food) => favSet.has(food.id) && food.quantity > 0)
      .map((food) => {
        const priced = mockEnabled
          ? calculateDynamicPrice(food.originalPrice, food.minPrice, food.closingTime, nowMs)
          : {
              currentPrice: food.currentPrice,
              actualDiscountPercent: food.discountPercent,
            };
        const tierId = `${food.id}-tier-${String(priced.actualDiscountPercent)}`;
        return {
          id: tierId,
          foodId: food.id,
          foodName: food.name,
          foodNameBn: food.nameBn,
          restaurantName: food.restaurantName,
          discountPercent: priced.actualDiscountPercent,
          currentPrice: priced.currentPrice,
          closingTime: food.closingTime,
          read: readSet.has(tierId),
        };
      })
      .filter((n) => n.discountPercent >= 20)
      .sort((a, b) => b.discountPercent - a.discountPercent);

    return [...serverMapped, ...priceDrops];
  }, [favoriteIds, foods, readIds, serverNotifs]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (!isMockMode() && id.startsWith('srv:') && getStoredToken()) {
      const rawId = id.slice(4);
      setServerNotifs((prev) =>
        prev.map((n) => (n.id === rawId ? { ...n, readAt: new Date().toISOString() } : n))
      );
      void markBackendNotificationRead(rawId).catch(() => {
        // Ignore network error after optimistic mark
      });
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const merged = new Set(prev);
      notifications.forEach((n) => merged.add(n.id));
      return Array.from(merged);
    });
    if (!isMockMode() && getStoredToken()) {
      setServerNotifs((prev) =>
        prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
      );
      void markAllBackendNotificationsRead().catch(() => {
        // Ignore network error after optimistic mark
      });
    }
  }, [notifications]);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used inside NotificationsProvider');
  }
  return ctx;
}
