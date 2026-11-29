import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { flush } from 'proxy-analytics'
import { supabase } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

interface CaseWithClient {
	id: number
	title: string
	status: string
	client: { name: string } | null
}

/** .single() with an embedded table, plus a server action that updates and returns the row. */
export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
	after(flush)
	const { id } = await params
	const { data, error } = await supabase().from('cases').select('*, client:clients(*)').eq('id', id).single()
	if (error) throw new Error(error.message)
	const c = data as CaseWithClient

	async function close() {
		'use server'
		after(flush)
		const { data: row } = await supabase().from('cases').update({ status: 'closed' }).eq('id', id).select('id, status').single()
		console.log('closed case', (row as { id: number } | null)?.id)
		revalidatePath(`/cases/${id}`)
	}

	return (
		<main data-ready="case">
			<h1>{c.title}</h1>
			<p>
				Status: {c.status} · Client: {c.client?.name}
			</p>
			<form action={close}>
				<button type="submit" disabled={c.status === 'closed'}>
					Close case
				</button>
			</form>
		</main>
	)
}
