// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

const standalone = process.env.ASTRO_DEPLOY_TARGET === 'node';
const publicHostname = process.env.CV_PUBLIC_HOSTNAME?.trim();

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: standalone ? node({ mode: 'standalone' }) : vercel(),
  ...(standalone && publicHostname ? {
    security: { allowedDomains: [{ hostname: publicHostname, protocol: 'https' }] },
  } : {}),

  server: {
    host: true,
    port: 4321,
  },

  preview: {
    host: true,
    port: 4321,
  },

  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
  },
});
