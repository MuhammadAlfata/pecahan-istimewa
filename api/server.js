import app from '../backend/server.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const paths = url.searchParams.getAll('__api_path');
  const isFunctionPath = url.pathname === '/api/server' || url.pathname === '/api/server.js';

  if (isFunctionPath) {
    const [path] = paths;
    if (paths.length !== 1 || !path ||
        !path.split('/').every((segment) => /^[a-z0-9_.-]+$/i.test(segment) && segment !== '.' && segment !== '..')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Endpoint API tidak ditemukan.' }));
      return;
    }
    url.pathname = `/api/${path}`;
  }

  url.searchParams.delete('__api_path');
  req.url = url.pathname + url.search;
  app(req, res);
}
