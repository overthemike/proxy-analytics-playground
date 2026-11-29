/**
 * A small in-memory PostgREST, enough for supabase-js in the Next.js app:
 * select projection (`*`, column lists, one-level embeds like
 * `client:clients(name,email)`), `eq` filters, `order`, `limit`, `.single()`,
 * inserts and updates with `return=representation`. Lets the server-side
 * tracking run with no Supabase project, and a narrower select really returns
 * fewer columns, so a report's suggestion can be tried out.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { type Row, tables } from './data.ts'

interface Column {
	name: string
	alias: string
	embed?: { table: string; columns: Column[] }
}

/** Parses `id,title,client:clients(name,email)` (top level split on commas outside parens). */
function parseSelect(select: string): Column[] {
	const parts: string[] = []
	let depth = 0
	let current = ''
	for (const ch of select.replace(/\s+/g, '')) {
		if (ch === '(') depth++
		if (ch === ')') depth--
		if (ch === ',' && depth === 0) {
			parts.push(current)
			current = ''
		} else current += ch
	}
	if (current) parts.push(current)
	return parts.map((part) => {
		const embed = /^(?:(\w+):)?(\w+)\((.*)\)$/.exec(part)
		if (embed) {
			const [, alias, table, inner] = embed
			return { name: table!, alias: alias ?? table!, embed: { table: table!, columns: parseSelect(inner!) } }
		}
		const [alias, name] = part.includes(':') ? part.split(':') : [part, part]
		return { name: name!, alias: alias! }
	})
}

/** Embeds follow `<singular>_id` (cases.client_id → clients.id). */
function project(row: Row, columns: Column[]): Row {
	const out: Row = {}
	for (const c of columns) {
		if (c.name === '*') Object.assign(out, row)
		else if (c.embed) {
			const fk = row[`${c.embed.table.replace(/s$/, '')}_id`]
			const target = tables[c.embed.table]?.find((r) => r.id === fk)
			out[c.alias] = target ? project(target, c.embed.columns) : null
		} else if (c.name in row) out[c.alias] = row[c.name]
	}
	return out
}

const coerce = (value: string): unknown => (/^-?\d+$/.test(value) ? Number(value) : value)

const readJson = (req: IncomingMessage): Promise<unknown> =>
	new Promise((resolve) => {
		let body = ''
		req.on('data', (c: Buffer) => {
			body += c.toString()
		})
		req.on('end', () => resolve(body ? JSON.parse(body) : undefined))
	})

const send = (res: ServerResponse, status: number, body?: unknown) => {
	res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
	res.end(body === undefined ? '' : JSON.stringify(body))
}

export async function handlePostgrest(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
	const name = url.pathname.replace(/^\/rest\/v1\//, '')
	const table = tables[name]
	if (!table) return send(res, 404, { code: '42P01', message: `relation "public.${name}" does not exist` })

	const columns = parseSelect(url.searchParams.get('select') ?? '*')
	const filters: Array<(r: Row) => boolean> = []
	let order: { col: string; desc: boolean } | undefined
	let limit = Number.POSITIVE_INFINITY
	for (const [key, value] of url.searchParams) {
		if (key === 'select' || key === 'columns') continue
		if (key === 'order') {
			const [col, dir] = value.split('.')
			order = { col: col!, desc: dir === 'desc' }
		} else if (key === 'limit') limit = Number(value)
		else if (value.startsWith('eq.')) filters.push((r) => r[key] === coerce(value.slice(3)))
		else if (value.startsWith('neq.')) filters.push((r) => r[key] !== coerce(value.slice(4)))
		else if (value === 'is.null') filters.push((r) => r[key] === null)
	}
	const matches = () => table.filter((r) => filters.every((f) => f(r)))

	let rows: Row[]
	const method = req.method ?? 'GET'
	if (method === 'GET') rows = matches()
	else if (method === 'POST') {
		const body = (await readJson(req)) as Row | Row[]
		rows = (Array.isArray(body) ? body : [body]).map((r) => ({ id: table.length + 1, ...r }))
		table.push(...rows)
	} else if (method === 'PATCH') {
		const patch = (await readJson(req)) as Row
		rows = matches()
		for (const r of rows) Object.assign(r, patch)
	} else return send(res, 405, { message: `${method} not supported by the mock` })

	if (order) {
		const { col, desc } = order
		rows = [...rows].sort((a, b) => (a[col]! < b[col]! ? -1 : a[col]! > b[col]! ? 1 : 0) * (desc ? -1 : 1))
	}
	rows = rows.slice(0, limit).map((r) => project(r, columns))

	const representation = method === 'GET' || String(req.headers.prefer ?? '').includes('return=representation')
	if (!representation) return send(res, method === 'POST' ? 201 : 204)
	if (String(req.headers.accept ?? '').includes('vnd.pgrst.object')) {
		if (rows.length !== 1) {
			return send(res, 406, {
				code: 'PGRST116',
				message: 'JSON object requested, multiple (or no) rows returned',
				details: `The result contains ${rows.length} rows`,
				hint: null,
			})
		}
		return send(res, 200, rows[0])
	}
	send(res, 200, rows)
}
