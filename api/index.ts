import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApiApp } from '../server/app.ts';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    const origPath = parsed.searchParams.get('__path');
    if (origPath) {
      parsed.searchParams.delete('__path');
      const qs = parsed.searchParams.toString();
      req.url = (origPath.startsWith('/') ? origPath : `/${origPath}`) + (qs ? `?${qs}` : '');
    }
  }
  app(req as never, res as never);
}
