import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { AuthProvider } from './lib/auth';
import { supabase } from './lib/supabase';
import './index.css';

// AppFrame puts the scroll position back itself, once the page's content is there.
window.history.scrollRestoration = 'manual';

// Dev only: e2e/mock-api.js needs it to find the session storage key.
if (import.meta.env.DEV) window.__supabase = supabase;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
