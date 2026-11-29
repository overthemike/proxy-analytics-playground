/**
 * Server-side tracking: what server components, server actions and route
 * handlers read from Supabase. Runs once per server process.
 */
export async function register() {
	if (process.env.NEXT_RUNTIME !== 'nodejs') return
	const { install, postgrestEndpointKey } = await import('proxy-analytics')
	const endpoint = process.env.PA_SERVER_ENDPOINT || undefined
	install({
		apis: `${process.env.SUPABASE_URL ?? 'http://localhost:54321'}/rest/v1`,
		endpoint,
		endpointKey: postgrestEndpointKey, // GET cases?select=*, one report per query
		responseSampleRate: 1, // everything, for the demo; ~0.1 in production
		debug: endpoint === undefined,
	})
	if (endpoint === undefined) console.info('[playground] PA_SERVER_ENDPOINT not set: server batches are only logged.')
}
