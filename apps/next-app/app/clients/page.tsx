import { after } from 'next/server'
import { flush } from 'proxy-analytics'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

/** The control: a narrow select where every column is used (expect 0 unused). */
export default async function ClientsPage() {
	after(flush)
	const { data, error } = await supabase().from('clients').select('id,name').order('name')
	if (error) throw new Error(error.message)
	return (
		<main data-ready="clients">
			<h1>Clients</h1>
			<ul>
				{(data as Array<{ id: number; name: string }>).map((c) => (
					<li key={c.id}>{c.name}</li>
				))}
			</ul>
		</main>
	)
}
