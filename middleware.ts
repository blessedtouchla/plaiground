// Routing Middleware (Node runtime). Runs before static files and before api/, so api/ stays untouched.
// It gates the slang data behind the free login and blocks internal/*. Logic and tests: lib/slang-gate.js.
import gate from './lib/slang-gate.js';
import curated from './internal/slang/slang-public.json' with { type: 'json' };

export const config = {
  matcher: ['/data/slang.json', '/data/slang-log.csv', '/api/slang', '/api/slang/', '/api/song-helper', '/api/song-helper.js', '/internal', '/internal/:path*'],
};

export default function middleware(request: Request) {
  return gate.handle(request, { secret: process.env.SESSION_SECRET, curated: curated });
}
