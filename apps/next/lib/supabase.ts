import { createClient } from '@supabase/supabase-js'

export const supabase = () =>
	// This app's own database (the fake Supabase in apps/mock-api), not the dashboard's.
	createClient(process.env.APP_SUPABASE_URL ?? 'http://localhost:54321', process.env.APP_SUPABASE_ANON_KEY ?? 'mock', {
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
