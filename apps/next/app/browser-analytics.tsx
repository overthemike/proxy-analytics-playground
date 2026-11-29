'use client'

import { install } from 'proxy-analytics'
import { collectEndpoint, devLogging } from '@/lib/collect-endpoint'

/**
 * Browser-side tracking for client components that call this app's own route
 * handlers (/api/*). Module scope: installs when the client bundle loads,
 * before any component effect fetches.
 */
const endpoint = collectEndpoint(process.env.NEXT_PUBLIC_PA_KEY, 'browser', process.env.NEXT_PUBLIC_PA_COLLECT_URL)
if (typeof window !== 'undefined') {
	const dev = devLogging('next browser', endpoint)
	install({
		apis: '/api',
		endpoint,
		flushInterval: 4_000,
		debug: endpoint === undefined,
		onError: dev.onError,
		plugins: dev.plugins,
	})
}

export function BrowserAnalytics() {
	return null
}
