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
