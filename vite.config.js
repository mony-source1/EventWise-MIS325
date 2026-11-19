// Vite configuration: tells Vite to use the React plugin (for JSX support).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
