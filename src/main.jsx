// Entry point: this is the first JavaScript file the browser runs.
// It loads our styles and puts the <App /> component inside <div id="root"> in index.html.
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* BrowserRouter lets us use page addresses like /events/new */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
