import { createClient } from '@supabase/supabase-js'

export const supabase = () =>
	createClient(process.env.SUPABASE_URL ?? 'http://localhost:54321', process.env.SUPABASE_ANON_KEY ?? 'mock', {
		auth: { persistSession: false },
	})

export interface Case {
	id: number
	title: string
	status: string
	client_id: number
	assigned_to: string
	opened_at: string
}
