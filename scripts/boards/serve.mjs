// A small static server for the built sites, local use only: `node scripts/boards/serve.mjs <site>`.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITES } from './sites.mjs';

const site = process.argv[2];
const dir = fileURLToPath(new URL(`../../apps/${site}/dist/`, import.meta.url));
const port = SITES[site].port;
http
  .createServer((req, res) => {
    const name = path.basename(new URL(req.url, 'http://localhost').pathname) || 'index.html';
    fs.readFile(path.join(dir, name), (err, data) => {
      res.writeHead(err ? 404 : 200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(err ? 'Not found' : data);
    });
  })
  .listen(port, '127.0.0.1', () => console.log(`${site}: http://localhost:${port}`));
