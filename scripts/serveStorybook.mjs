import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rootDir = join(packageDir, 'storybook-static');
const host = '127.0.0.1';
const port = 6007;

const CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.mjs': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const resolveFilePath = (requestUrl) => {
  try {
    const { pathname } = new URL(requestUrl, `http://${host}`);
    return join(rootDir, decodeURIComponent(pathname));
  } catch {
    return null;
  }
};

const isFile = async (filePath) => {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
};

const handleRequest = async (request, response) => {
  const filePath = resolveFilePath(request.url);
  if (filePath === null || !filePath.startsWith(rootDir + sep) || !(await isFile(filePath))) {
    response.writeHead(404).end();
    return;
  }
  const contentType = CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream';
  response.writeHead(200, { 'Content-Type': contentType });
  createReadStream(filePath).pipe(response);
};

createServer(handleRequest).listen(port, host);
