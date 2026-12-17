// Serves the backend's static API docs (src/main/resources/public) for the redoc UI test,
// so it can run without starting Spring Boot. Usage: node serve-api-docs.mjs <port>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../src/main/resources/public/', import.meta.url));
const PORT = Number(process.argv[2] ?? 4174);
const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.yml': 'application/yaml; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.ico': 'image/x-icon'
};

createServer(async (req, res) => {
	const path = new URL(req.url ?? '/', 'http://localhost').pathname;
	const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
	if (!file.startsWith(ROOT)) {
		res.writeHead(403).end();
		return;
	}
	try {
		const body = await readFile(file);
		res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
		res.end(body);
	} catch {
		res.writeHead(404).end();
	}
}).listen(PORT, () => console.log(`API docs on http://localhost:${PORT}`));
