/**
 * The API being measured: the other apps call it, and it has no SDK and no key
 * on purpose. (The tracked Node app is apps/node.)
 *
 * Mock backend for the playground.
 *   :4001  REST API (CORS on): /api/products, /api/products/:id, /api/me,
 *          /api/orders, /api/search?q=
 *   :54321 fake Supabase: /rest/v1/cases, /rest/v1/clients (PostgREST subset)
 */
import { createServer, type ServerResponse } from 'node:http'
import { me, orders, productSummary, products, searchResponse } from './data.ts'
import { handlePostgrest } from './postgrest.ts'

const REST_PORT = Number(process.env.REST_PORT ?? 4001)
const SUPABASE_PORT = Number(process.env.SUPABASE_PORT ?? 54321)

const json = (res: ServerResponse, status: number, body: unknown) => {
	res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
	res.end(JSON.stringify(body))
}
const delay = () => new Promise((r) => setTimeout(r, 30 + Math.random() * 120))

createServer(async (req, res) => {
	res.setHeader('access-control-allow-origin', req.headers.origin ?? '*')
	res.setHeader('access-control-allow-headers', '*')
	res.setHeader('access-control-allow-methods', 'GET, POST, PATCH, OPTIONS')
	if (req.method === 'OPTIONS') return res.writeHead(204).end()
	const url = new URL(req.url ?? '/', 'http://localhost')
	await delay()
	const product = /^\/api\/products\/(\d+)$/.exec(url.pathname)
	if (url.pathname === '/api/products') {
		const page = Number(url.searchParams.get('page') ?? 1)
		const items = products.slice((page - 1) * 20, page * 20).map(productSummary)
		return json(res, 200, { page, pageSize: 20, total: products.length, items })
	}
	if (product) {
		const p = products.find((x) => x.id === Number(product[1]))
		return p ? json(res, 200, p) : json(res, 404, { error: 'not found' })
	}
	if (url.pathname === '/api/me') return json(res, 200, me)
	if (url.pathname === '/api/orders') return json(res, 200, { orders })
	if (url.pathname === '/api/search') return json(res, 200, searchResponse(url.searchParams.get('q') ?? ''))
	json(res, 404, { error: `no mock for ${url.pathname}` })
}).listen(REST_PORT, () => console.log(`REST API      http://localhost:${REST_PORT}/api/products`))

createServer((req, res) => {
	const url = new URL(req.url ?? '/', 'http://localhost')
	res.setHeader('access-control-allow-origin', req.headers.origin ?? '*')
	res.setHeader('access-control-allow-headers', '*')
	if (req.method === 'OPTIONS') return res.writeHead(204).end()
	if (url.pathname.startsWith('/rest/v1/')) return void handlePostgrest(req, res, url)
	json(res, 404, { message: 'only /rest/v1 is mocked' })
}).listen(SUPABASE_PORT, () => console.log(`fake Supabase http://localhost:${SUPABASE_PORT}/rest/v1/cases`))
