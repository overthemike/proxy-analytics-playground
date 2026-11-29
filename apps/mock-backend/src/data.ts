/**
 * Deterministic fake data, deliberately overfetched: every record carries far
 * more than any screen shows (internal codes, SEO blocks, audit fields...), the
 * way long-lived REST APIs do.
 */

let seed = 42
const rand = () => {
	seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31
	return seed / 2 ** 31
}
const pick = <T>(list: readonly T[]): T => list[Math.floor(rand() * list.length)]!
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))
const date = (daysAgo: number) => new Date(Date.UTC(2026, 10, 28) - daysAgo * 86_400_000).toISOString()

const ADJ = ['Ultra', 'Classic', 'Smart', 'Eco', 'Turbo', 'Mini', 'Pro', 'Prime'] as const
const NOUN = ['Widget', 'Lamp', 'Kettle', 'Backpack', 'Speaker', 'Notebook', 'Bottle', 'Chair'] as const
const CITY = ['Las Vegas', 'Portland', 'Austin', 'Denver', 'Boston'] as const

export const products = Array.from({ length: 60 }, (_, i) => {
	const id = 1000 + i
	const name = `${pick(ADJ)} ${pick(NOUN)}`
	const amount = int(500, 25_000) / 100
	return {
		id,
		sku: `SKU-${int(100_000, 999_999)}`,
		slug: `${name.toLowerCase().replace(/\s+/g, '-')}-${id}`,
		name,
		description: `A ${name.toLowerCase()} for everyday use.`,
		longDescription: `The ${name} is built to last. `.repeat(8).trim(),
		price: { amount, currency: 'USD', compareAt: Math.round(amount * 1.2 * 100) / 100, taxRate: 0.0825 },
		inventory: {
			inStock: rand() > 0.2,
			quantity: int(0, 500),
			warehouse: { id: int(1, 9), code: `WH-${int(10, 99)}`, region: pick(['us-west', 'us-east', 'eu']) },
		},
		images: Array.from({ length: 3 }, (_, n) => ({
			url: `https://picsum.photos/seed/${id}-${n}/600/400`,
			alt: `${name} photo ${n + 1}`,
			width: 600,
			height: 400,
		})),
		vendor: {
			id: int(1, 40),
			name: `Vendor ${int(1, 40)}`,
			internalCode: `V-${int(1000, 9999)}`,
			contact: { email: `sales${int(1, 40)}@vendor.example`, phone: `+1-555-${int(1000, 9999)}` },
		},
		ratings: {
			average: int(30, 50) / 10,
			count: int(0, 4000),
			histogram: { 1: int(0, 50), 2: int(0, 80), 3: int(0, 200), 4: int(0, 900), 5: int(0, 2500) },
		},
		seo: { title: `${name} | Shop`, description: `Buy the ${name} online.`, keywords: [pick(ADJ), pick(NOUN)] },
		flags: { featured: rand() > 0.8, clearance: rand() > 0.9, internalOnly: false },
		createdAt: date(int(100, 900)),
		updatedAt: date(int(0, 99)),
	}
})

export type Product = (typeof products)[number]

/** The list endpoint returns summaries... that still carry most of the record. */
export const productSummary = (p: Product) => ({
	id: p.id,
	sku: p.sku,
	slug: p.slug,
	name: p.name,
	description: p.description,
	price: p.price,
	inventory: p.inventory,
	images: p.images,
	vendor: p.vendor,
	ratings: p.ratings,
	flags: p.flags,
	updatedAt: p.updatedAt,
})

export const me = {
	id: 'u_7',
	email: 'michael@example.com',
	name: 'Michael',
	avatarUrl: 'https://picsum.photos/seed/me/96/96',
	address: { line1: '1 Main St', line2: null, city: 'Las Vegas', region: 'NV', postalCode: '89101', country: 'US' },
	preferences: { theme: 'dark', locale: 'en-US', currency: 'USD', newsletter: true, marketingOptIn: false },
	billing: { customerId: 'cus_8f2k', plan: 'pro', cardLast4: '4242', cardBrand: 'visa', nextInvoiceAt: date(-12) },
	roles: ['customer'],
	createdAt: date(800),
	lastLoginAt: date(0),
	internalNotes: 'VIP since 2024',
}

export const orders = Array.from({ length: 12 }, (_, i) => {
	const items = Array.from({ length: int(1, 4) }, () => {
		const p = pick(products)
		const quantity = int(1, 3)
		return { productId: p.id, name: p.name, sku: p.sku, quantity, unitPrice: p.price.amount, image: p.images[0] }
	})
	const subtotal = Math.round(items.reduce((s, it) => s + it.unitPrice * it.quantity, 0) * 100) / 100
	return {
		id: `ord_${5000 + i}`,
		number: `#${5000 + i}`,
		status: pick(['delivered', 'shipped', 'processing']),
		placedAt: date(int(1, 200)),
		items,
		totals: { subtotal, tax: Math.round(subtotal * 0.0825 * 100) / 100, shipping: 7.99, discount: 0, currency: 'USD' },
		shipping: { method: 'ground', carrier: 'UPS', tracking: `1Z${int(10 ** 8, 10 ** 9)}`, address: me.address },
		payment: { method: 'card', last4: '4242', authorizationId: `auth_${int(10 ** 6, 10 ** 7)}`, risk: { score: int(1, 99) } },
		timeline: [
			{ at: date(int(1, 200)), event: 'placed' },
			{ at: date(int(1, 200)), event: 'paid' },
		],
	}
})

export const searchResponse = (q: string) => {
	const results = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 20)
	return {
		query: q,
		total: results.length,
		results: results.map(productSummary),
		facets: {
			price: [
				{ label: 'Under $50', count: results.filter((p) => p.price.amount < 50).length },
				{ label: '$50+', count: results.filter((p) => p.price.amount >= 50).length },
			],
			inStock: results.filter((p) => p.inventory.inStock).length,
		},
		debug: { tookMs: int(3, 40), index: 'products_v7', shard: int(0, 3) },
	}
}

// ---- "Supabase" tables (served by the fake PostgREST) ---------------------

export const clients = Array.from({ length: 8 }, (_, i) => ({
	id: i + 1,
	name: `${pick(['Acme', 'Globex', 'Initech', 'Umbrella', 'Hooli'])} ${pick(['LLP', 'Inc', 'Group'])}`,
	email: `contact${i + 1}@client.example`,
	phone: `+1-555-${int(1000, 9999)}`,
	address: { city: pick(CITY), region: 'NV' },
	notes: 'Prefers email. Billing contact changed in Q2.',
	created_at: date(int(200, 900)),
}))

export const cases = Array.from({ length: 25 }, (_, i) => ({
	id: i + 1,
	title: `${pick(['Contract review', 'Lease dispute', 'Trademark filing', 'Estate plan', 'Employment claim'])} #${i + 1}`,
	status: pick(['open', 'open', 'pending', 'closed']),
	client_id: int(1, clients.length),
	assigned_to: pick(['ana', 'ben', 'chris']),
	opened_at: date(int(10, 400)),
	closed_at: null as string | null,
	notes: 'Privileged and confidential. '.repeat(6).trim(),
	billing: { rate: pick([250, 350, 450]), currency: 'USD', retainer: int(0, 10_000) },
	tags: [pick(['urgent', 'pro-bono', 'litigation', 'corporate'])],
}))

export type Row = Record<string, unknown>
export const tables: Record<string, Row[]> = { cases, clients }
