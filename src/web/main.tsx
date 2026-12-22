import '@xyflow/react/dist/style.css';
import '../adapters/portal/vendor/theme.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyDesignConfig, loadDesignConfig } from './designTokens.js';
import { App } from './App.js';

// Apply single-source Portal Swiss-Silk tokens & persisted font/scale prefs before first paint.
applyDesignConfig(loadDesignConfig());

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}
