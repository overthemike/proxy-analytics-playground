'use client'

import { install } from 'proxy-analytics'

/**
 * Browser-side tracking for client components that call this app's own route
 * handlers (/api/*). Module scope: installs when the client bundle loads,
 * before any component effect fetches.
 */
const endpoint = process.env.NEXT_PUBLIC_PA_ENDPOINT || undefined
if (typeof window !== 'undefined') {
	install({ apis: '/api', endpoint, flushInterval: 4_000, debug: endpoint === undefined })
}

export function BrowserAnalytics() {
	return null
}
