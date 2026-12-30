import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationsProvider } from './context/NotificationsContext';
import { ReviewsProvider } from './context/ReviewsContext';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root container #root not found');
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore offline/SW registration failures
    });
  });
}

createRoot(rootEl).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <FavoritesProvider>
            <NotificationsProvider>
              <ReviewsProvider>
                <BrowserRouter>
                  <AuthProvider>
                    <App />
                    <Toaster position="top-right" containerStyle={{ top: 72 }} />
                  </AuthProvider>
                </BrowserRouter>
              </ReviewsProvider>
            </NotificationsProvider>
          </FavoritesProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>
);
