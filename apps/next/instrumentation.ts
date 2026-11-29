/**
 * Server-side tracking: what server components, server actions and route
 * handlers read from Supabase. Runs once per server process.
 */
export async function register() {
	if (process.env.NEXT_RUNTIME !== 'nodejs') return
	const { install, postgrestEndpointKey } = await import('proxy-analytics')
	const { collectEndpoint, devLogging } = await import('./lib/collect-endpoint')
	const endpoint = collectEndpoint(process.env.PA_SERVER_KEY, 'server', process.env.NEXT_PUBLIC_PA_COLLECT_URL)
	const dev = devLogging('next server', endpoint)
	install({
		onError: dev.onError,
		plugins: dev.plugins,
		// Track this app's own database (the fake Supabase), not the dashboard.
		apis: `${process.env.APP_SUPABASE_URL ?? 'http://localhost:54321'}/rest/v1`,
		endpoint,
		endpointKey: postgrestEndpointKey, // GET cases?select=*, one report per query
		responseSampleRate: 1, // everything, for the demo; ~0.1 in production
		debug: endpoint === undefined,
	})
	if (endpoint === undefined) console.info('[playground] no PA_SERVER_KEY: server batches are only logged.')
}
