import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { defineConfig } from 'vite';

const app = import.meta.dirname;
const repository = resolve(app, '../..');
const captures = resolve(repository, 'data/captures');

/** Serve ignored personal captures during local authoring without publishing them. */
function localCaptures() {
  const types: Record<string, string> = {
    '.json': 'application/json',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.glb': 'model/gltf-binary',
    '.ply': 'application/octet-stream',
    '.usdz': 'model/vnd.usdz+zip',
    '.bin': 'application/octet-stream',
    '.depth': 'application/octet-stream',
  };
  return {
    name: 'serve-local-captures',
    configureServer(server: { middlewares: { use: (path: string, handler: (req: { url?: string }, res: { statusCode: number; setHeader: (name: string, value: string) => void; end: () => void; }, next: () => void) => void) => void } }) {
      server.middlewares.use('/data/captures', (req, res, next) => {
        const relative = decodeURIComponent(req.url ?? '').replace(/^\/+/, '');
        const path = resolve(captures, relative);
        if (!path.startsWith(`${captures}/`) || !existsSync(path) || !statSync(path).isFile()) return next();
        res.statusCode = 200;
        res.setHeader('Content-Type', types[extname(path).toLowerCase()] ?? 'application/octet-stream');
        createReadStream(path).pipe(res as never);
      });
    },
  };
}

export default defineConfig({
  root: app,
  base: process.env.VIEWER_BASE || '/',
  optimizeDeps: { include: ['three/addons/objects/Reflector.js'] },
  publicDir: resolve(repository, 'data/web-assets'),
  plugins: [localCaptures()],
  server: {
    host: '127.0.0.1', port: 5188, strictPort: true, fs: { allow: [repository] },
    // Render evidence is output, not application source. Publishing a preview
    // image must not reload every viewer/capture in the middle of a build.
    watch: { ignored: ['**/data/captures/**', '**/data/recordings/**', '**/data/web-assets/office-v4/live/**'] },
  },
  build: {
    outDir: resolve(app, 'dist'),
    rolldownOptions: {
      input: {
        main: resolve(app, 'index.html'),
        play: resolve(app, 'play.html'),
        capture: resolve(app, 'tools/capture.html'),
      },
    },
  },
});
