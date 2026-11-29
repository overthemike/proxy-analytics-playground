/**
 * The tracked Node app ("Node" in the dashboard). Its key comes from
 * PA_SERVER_KEY in apps/node/.env (copy .env.example).
 *
 * A backend-for-frontend with no framework: plain node:http, long-running.
 * It calls the REST API with fetch and returns a compact payload, so the
 * report shows what it actually uses of each upstream response. Flushes on
 * an interval, and once more on shutdown.
 */
import { createServer } from 'node:http'
import { install } from 'proxy-analytics'
import { collectEndpoint, devLogging } from './collect-endpoint.ts'

const REST = process.env.REST_API_URL ?? 'http://localhost:4001/api'
const PORT = Number(process.env.PORT ?? 4003)
const endpoint = collectEndpoint(process.env.PA_SERVER_KEY, 'server', process.env.PA_COLLECT_URL)

const dev = devLogging('node', endpoint)
const analytics = install({
	apis: REST,
	endpoint,
	onError: dev.onError,
	plugins: dev.plugins,
	flushInterval: 5_000, // long-running server: the timer is enough
	responseSampleRate: 1,
	debug: endpoint === undefined,
})

interface Summary {
	id: number
	name: string
	price: { amount: number }
	inventory: { inStock: boolean }
}
interface Me {
	name: string
	preferences: { currency: string }
}

createServer(async (req, res) => {
	if (req.url !== '/bff/home') {
		res.writeHead(404).end()
		return
	}
	const [products, me] = await Promise.all([
		fetch(`${REST}/products`).then((r) => r.json() as Promise<{ items: Summary[] }>),
		fetch(`${REST}/me`).then((r) => r.json() as Promise<Me>),
	])
	const body = {
		greeting: `Hi ${me.name}`,
		currency: me.preferences.currency,
		featured: products.items
			.filter((p) => p.inventory.inStock)
			.slice(0, 5)
			.map((p) => ({ id: p.id, name: p.name, price: p.price.amount })),
	}
	res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body))
}).listen(PORT, () => console.log(`BFF           http://localhost:${PORT}/bff/home`))

const shutdown = async () => {
	await analytics.flush()
	process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
