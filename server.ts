/// <reference types="node" />
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function isSafeRemoteImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // CORS-safe image proxy so browser visual search can read pixels from catalog product photos
  app.get('/api/image-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }

    try {
      if (rawUrl.startsWith('/assets/')) {
        const safeRel = rawUrl.replace(/^\/+/, '');
        const publicRoot = path.resolve(process.cwd(), 'public');
        const absPath = path.resolve(publicRoot, safeRel);
        if (!absPath.startsWith(publicRoot + path.sep)) {
          res.status(403).json({ error: 'Forbidden path' });
          return;
        }
        const bytes = await fs.readFile(absPath);
        const ext = path.extname(absPath).toLowerCase();
        const mime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
            ? 'image/webp'
            : ext === '.gif'
            ? 'image/gif'
            : 'image/jpeg';
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(bytes);
        return;
      }

      if (!isSafeRemoteImageUrl(rawUrl)) {
        res.status(400).json({ error: 'Unsupported image URL' });
        return;
      }

      const upstream = await fetch(rawUrl, {
        signal: AbortSignal.timeout(4000),
        headers: {
          Accept: 'image/*',
          'User-Agent': 'RaSaShop-VisualSearch/1.0',
        },
      });

      if (!upstream.ok) {
        res.status(502).json({ error: 'Could not fetch remote image' });
        return;
      }

      const rawMime = (upstream.headers.get('content-type') || 'image/jpeg')
        .split(';')[0]
        .trim()
        .toLowerCase();
      if (!ALLOWED_IMAGE_MIME.has(rawMime)) {
        res.status(415).json({ error: 'Upstream response is not a supported image' });
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 4 * 1024 * 1024) {
        res.status(413).json({ error: 'Image size out of bounds' });
        return;
      }

      res.setHeader('Content-Type', rawMime === 'image/jpg' ? 'image/jpeg' : rawMime);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).json({ error: 'Failed to load image' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
