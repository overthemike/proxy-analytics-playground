/**
 * Must be the first import (see main.tsx): fetch and XHR are patched before
 * any library grabs a reference to them.
 */
import { type Batch, definePlugin, install } from 'proxy-analytics'

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4001/api'
const endpoint: string | undefined = import.meta.env.VITE_PA_ENDPOINT || undefined

/** Every batch also lands here, so the page can show usage without the dashboard. */
export const localBatches: Batch[] = []
const listeners = new Set<() => void>()
export const onLocalBatch = (fn: () => void) => {
	listeners.add(fn)
	return () => listeners.delete(fn)
}

export const analytics = install({
	apis: API_URL,
	endpoint,
	flushInterval: 4_000,
	debug: endpoint === undefined,
	plugins: [
		definePlugin({
			name: 'local-view',
			onBatch(batch) {
				localBatches.push(batch)
				for (const fn of listeners) fn()
				return batch // still sent to the dashboard when an endpoint is set
			},
		}),
	],
})

if (endpoint === undefined) {
	console.info('[playground] VITE_PA_ENDPOINT not set: usage is shown on the page only.')
}
