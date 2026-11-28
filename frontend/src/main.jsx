// Global styles first: design tokens, base styles and shared components.
// Files imported later (layout, pages) can override these.
import './styles/theme.css';
import './styles/base.css';
import './components/ui/ui.css';
import './pages/pages.css';
import './components/domain/domain.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
