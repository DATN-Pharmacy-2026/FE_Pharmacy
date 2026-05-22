// vite-plugin-env-to-window.ts
import dotenv from 'dotenv';
import type { Plugin } from 'vite';

interface DotEnvResult {
  parsed?: Record<string, string>;
  error?: Error;
}

export default function envToWindow(): Plugin {
  return {
    name: 'env-to-window',
    transformIndexHtml(html) {
      const envResult: DotEnvResult = dotenv.config();
      const env = envResult.parsed || {};
      const envString = JSON.stringify(env);
      const script = `<script>window.env = ${envString};</script>`;
      return html.replace('</head>', `${script}</head>`);
    },
    apply: "serve"
  };
}