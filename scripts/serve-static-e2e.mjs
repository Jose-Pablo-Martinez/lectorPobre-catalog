/**
 * @file serve-static-e2e.mjs
 * @description Servidor HTTP estático ligero para ejecutar las pruebas Playwright contra
 * el build SSG real (`.vercel/output/static`) sin depender de herramientas externas.
 * Sirve rutas limpias (`/product/<slug>` -> `index.html`) y retorna HTTP 404 real con `404.html`.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const STATIC_ROOT = path.resolve(process.cwd(), '.vercel/output/static');
const PORT = Number(process.env.PORT || 4173);
const HOST = '127.0.0.1';

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.svg': 'image/svg+xml',
    '.xml': 'application/xml; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
};

function resolveStaticFile(urlPath) {
    const cleanPath = decodeURIComponent((urlPath || '/').split('?')[0]);
    const candidate = path.resolve(STATIC_ROOT, `.${cleanPath}`);

    if (!candidate.startsWith(STATIC_ROOT)) {
        return { status: 403, filePath: null };
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        const indexFile = path.join(candidate, 'index.html');
        if (fs.existsSync(indexFile)) {
            return { status: 200, filePath: indexFile };
        }
    }
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { status: 200, filePath: candidate };
    }
    const htmlCandidate = `${candidate}.html`;
    if (fs.existsSync(htmlCandidate)) {
        return { status: 200, filePath: htmlCandidate };
    }
    const notFoundPage = path.join(STATIC_ROOT, '404.html');
    return {
        status: 404,
        filePath: fs.existsSync(notFoundPage) ? notFoundPage : null,
    };
}

const server = http.createServer((req, res) => {
    const resolved = resolveStaticFile(req.url);
    if (!resolved.filePath) {
        res.writeHead(resolved.status, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
    }
    const ext = path.extname(resolved.filePath).toLowerCase();
    res.writeHead(resolved.status, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    fs.createReadStream(resolved.filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
    process.stdout.write(`E2E static server listening on http://${HOST}:${PORT}\n`);
});
