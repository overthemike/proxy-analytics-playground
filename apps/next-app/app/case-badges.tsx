'use client'

export function CaseBadges({ cases }: { cases: Array<{ id: number; assigned_to: string }> }) {
	const counts = new Map<string, number>()
	for (const c of cases) counts.set(c.assigned_to, (counts.get(c.assigned_to) ?? 0) + 1)
	return (
		<p>
			{[...counts].map(([who, n]) => (
				<span key={who} style={{ marginRight: 12 }}>
					{who}: {n}
				</span>
			))}
		</p>
	)
}
