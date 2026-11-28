import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { PreferencesProvider } from './context/PreferencesContext.jsx';
import { applyPreferences, readPreferences } from './context/preferences.js';

applyPreferences(readPreferences(), window.matchMedia('(prefers-color-scheme: dark)').matches);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <PreferencesProvider><App /></PreferencesProvider>
  </React.StrictMode>,
);

