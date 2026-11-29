/**
 * The ingest URL for a key, or undefined when there's no key yet. Checks the
 * key type so a mix-up is caught here, not as a 403 from the dashboard.
 */
export function collectEndpoint(
	key: string | undefined,
	kind: 'browser' | 'server',
	collectUrl = 'http://localhost:3000/api/collect',
): string | undefined {
	const k = key?.trim()
	if (!k) return undefined
	const prefix = kind === 'browser' ? 'pa_pub_' : 'pa_sec_'
	if (!k.startsWith(prefix)) {
		const other = kind === 'browser' ? 'a server key (pa_sec_…)' : 'a browser key (pa_pub_…)'
		console.warn(
			`[playground] expected a ${kind} key (${prefix}…) but got ${k.startsWith('pa_') ? other : 'something else'}; not sending.`,
		)
		return undefined
	}
	return `${collectUrl}?key=${encodeURIComponent(k)}`
}

const HINTS: Array<[RegExp, string]> = [
	[/401/, 'the dashboard does not recognise this key (typo, revoked, or from another dashboard)'],
	[/403/, 'wrong key type for where it runs, or this origin is not in the API\'s allowed origins'],
	[/429/, 'rate limited'],
	[/fetch failed|ECONNREFUSED|Failed to fetch|NetworkError/i, 'the dashboard is not reachable at the collect URL (is it running?)'],
]

/**
 * Dev logging for the playground: one line per batch sent, and send failures
 * with a hint. (The SDK itself stays quiet unless `debug` is on.)
 */
export function devLogging(app: string, endpoint: string | undefined) {
	if (endpoint !== undefined) {
		console.info(`[${app}] sending to ${endpoint.replace(/(key=pa_(?:pub|sec)_[0-9A-Za-z]{4})[0-9A-Za-z]+/, '$1…')}`)
	}
	return {
		onError(error: unknown, phase: string) {
			const message = error instanceof Error ? error.message : String(error)
			const hint = HINTS.find(([re]) => re.test(message))?.[1]
			console.warn(`[${app}] ${phase} failed: ${message}${hint ? ` (${hint})` : ''}`)
		},
		plugins: [
			{
				name: 'dev-log',
				onBatch<T extends { endpoints: Array<{ key: string; responses?: number }> }>(batch: T): T {
					const responses = batch.endpoints.reduce((n, e) => n + (e.responses ?? 0), 0)
					console.info(`[${app}] batch: ${batch.endpoints.length} endpoint(s), ${responses} response(s)`)
					return batch
				},
			},
		],
	}
}
