import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

// Amplify sets both variables in every build; neither is a secret. Without them the app runs, but cannot save cases.
const backendUrl = process.env.AMPLIFY_BACKEND_URL ?? '';
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '';

/** The published page runs only its own scripts and talks only to its own backend. Left out in development, where Vite injects scripts. */
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        `connect-src 'self'${backendUrl && ` ${new URL(backendUrl).origin}`}`,
        "img-src 'self' data:",
        "media-src 'self'",
        "font-src 'self' data:",
        "base-uri 'none'",
        "form-action 'self'",
      ].join('; '),
    },
  }],
};

export default defineConfig({
  plugins: [react(), contentSecurityPolicy],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(backendUrl),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(publishableKey),
  },
});
