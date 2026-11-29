import Link from 'next/link'
import type { ReactNode } from 'react'
import { BrowserAnalytics } from './browser-analytics'

export const metadata = { title: 'Playground · Next.js' }

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang="en">
			<body style={{ fontFamily: 'system-ui', padding: 16 }}>
				<BrowserAnalytics />
				<nav style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
					<Link href="/">Cases (server, select *)</Link>
					<Link href="/clients">Clients (server, narrow select)</Link>
					<Link href="/shop">Shop (client component + route handler)</Link>
				</nav>
				{children}
			</body>
		</html>
	)
}
