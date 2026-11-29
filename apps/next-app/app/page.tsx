import Link from 'next/link'
import { after } from 'next/server'
import { flush } from 'proxy-analytics'
import { type Case, supabase } from '@/lib/supabase'
import { CaseBadges } from './case-badges'

export const dynamic = 'force-dynamic'

/** Server component: select('*'), renders three columns, passes two to a client component. */
export default async function CasesPage() {
	after(flush)
	const { data, error } = await supabase().from('cases').select('*').order('opened_at', { ascending: false })
	if (error) throw new Error(error.message)
	const cases = data as Case[]
	return (
		<main data-ready="cases">
			<h1>Cases</h1>
			<ul>
				{cases.map((c) => (
					<li key={c.id}>
						<Link href={`/cases/${c.id}`}>{c.title}</Link> · {c.status}
					</li>
				))}
			</ul>
			{/* Only picked fields cross to the client: bulk-only for these two, nothing else. */}
			<CaseBadges cases={cases.map((c) => ({ id: c.id, assigned_to: c.assigned_to }))} />
		</main>
	)
}
