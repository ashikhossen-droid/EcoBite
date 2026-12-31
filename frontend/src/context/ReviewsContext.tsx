import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isMockMode } from '../services/auth';
import { createReviewApi, getReviewsApi } from '../services/extras';

const REVIEWS_STORAGE_KEY = 'ecobite_user_reviews_v1';

export type UserReviewKind = 'customer' | 'donor' | 'ngo';

export interface UserSubmittedReview {
  id: string;
  targetId: string;
  kind: UserReviewKind;
  authorName: string;
  area: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SubmitReviewPayload {
  targetId: string;
  kind: UserReviewKind;
  authorName: string;
  area: string;
  rating: number;
  comment: string;
}

export interface ReviewsContextValue {
  userReviews: UserSubmittedReview[];
  hasReviewed: (targetId: string) => boolean;
  submitReview: (payload: SubmitReviewPayload) => void;
}

function readInitialReviews(): UserSubmittedReview[] {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as UserSubmittedReview[];
        }
      }
    }
  } catch {
    // Ignore storage unavailability
  }
  return [];
}

const ReviewsContext = createContext<ReviewsContextValue | null>(null);

export function ReviewsProvider({ children }: { children: React.ReactNode }) {
  const [userReviews, setUserReviews] = useState<UserSubmittedReview[]>(readInitialReviews);

  useEffect(() => {
    if (isMockMode()) return;
    let active = true;
    void getReviewsApi()
      .then((rows) => {
        if (!active || rows.length === 0) return;
        setUserReviews(
          rows.map((r) => ({
            id: r.id,
            targetId: r.targetId,
            kind: r.kind,
            authorName: r.authorName,
            area: r.areaName,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.createdAt,
          }))
        );
      })
      .catch(() => {
        // Keep local cache if backend unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(userReviews));
      }
    } catch {
      // Ignore storage unavailability
    }
  }, [userReviews]);

  const hasReviewed = useCallback(
    (targetId: string) => userReviews.some((r) => r.targetId === targetId),
    [userReviews]
  );

  const submitReview = useCallback((payload: SubmitReviewPayload) => {
    const entry: UserSubmittedReview = {
      id: `user-rev-${String(Date.now())}`,
      targetId: payload.targetId,
      kind: payload.kind,
      authorName: payload.authorName.trim(),
      area: payload.area,
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: payload.comment.trim(),
      createdAt: new Date().toISOString(),
    };
    setUserReviews((prev) => [entry, ...prev.filter((r) => r.targetId !== payload.targetId)]);

    if (!isMockMode()) {
      void createReviewApi({
        targetId: payload.targetId,
        kind: payload.kind,
        areaName: payload.area,
        rating: entry.rating,
        comment: entry.comment,
      })
        .then((saved) => {
          setUserReviews((prev) => [
            {
              id: saved.id,
              targetId: saved.targetId,
              kind: saved.kind,
              authorName: saved.authorName,
              area: saved.areaName,
              rating: saved.rating,
              comment: saved.comment,
              createdAt: saved.createdAt,
            },
            ...prev.filter((r) => r.id !== entry.id && r.targetId !== saved.targetId),
          ]);
        })
        .catch(() => {
          // Keep optimistic review locally
        });
    }
  }, []);

  return (
    <ReviewsContext.Provider value={{ userReviews, hasReviewed, submitReview }}>
      {children}
    </ReviewsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useReviews(): ReviewsContextValue {
  const ctx = useContext(ReviewsContext);
  if (!ctx) {
    throw new Error('useReviews must be used inside ReviewsProvider');
  }
  return ctx;
}
