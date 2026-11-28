import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { AppRoutes } from './routes/AppRoutes';

/**
 * App = global providers + router. Kept intentionally small:
 * - ThemeProvider: light/dark mode
 * - ToastProvider: pop-up messages
 * - AuthProvider:  who is logged in (farmer / tubewell owner)
 * - BrowserRouter: URL-based navigation
 */
export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
