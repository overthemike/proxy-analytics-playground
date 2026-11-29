import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import ky from 'ky'
import { useEffect, useState, useSyncExternalStore } from 'react'
import useSWR from 'swr'
import { create } from 'zustand'
import { API_URL, analytics, localBatches, onLocalBatch } from './analytics'
import type { Me, Order, Product, ProductSummary, SearchResult } from './types'

/**
 * Each screen fetches with a different client so every interception path runs:
 * fetch + TanStack Query, axios, ky + SWR, raw XMLHttpRequest, and a Zustand
 * store that copies results (bulk reads).
 */
const SCREENS = ['Products', 'Product', 'Profile', 'Orders', 'Search'] as const
type Screen = (typeof SCREENS)[number]

export function App() {
	const [screen, setScreen] = useState<Screen>(() => {
		const hash = decodeURIComponent(location.hash.slice(1))
		return (SCREENS as readonly string[]).includes(hash) ? (hash as Screen) : 'Products'
	})
	useEffect(() => {
		location.hash = screen
	}, [screen])
	return (
		<div style={{ fontFamily: 'system-ui', display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, padding: 16 }}>
			<main>
				<nav style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
					{SCREENS.map((s) => (
						<button key={s} type="button" onClick={() => setScreen(s)} disabled={s === screen} data-screen={s}>
							{s}
						</button>
					))}
				</nav>
				{screen === 'Products' && <Products />}
				{screen === 'Product' && <ProductDetail />}
				{screen === 'Profile' && <Profile />}
				{screen === 'Orders' && <Orders />}
				{screen === 'Search' && <Search />}
			</main>
			<LocalView />
		</div>
	)
}

/** fetch + TanStack Query (structural sharing walks every field: bulk). Renders name + price. */
function Products() {
	const { data } = useQuery({
		queryKey: ['products'],
		queryFn: async () => (await fetch(`${API_URL}/products?page=1`)).json() as Promise<{ items: ProductSummary[] }>,
	})
	if (!data) return <p>Loading…</p>
	return (
		<ul data-ready="products">
			{data.items.map((p) => (
				<li key={p.id}>
					{p.name}: ${p.price.amount.toFixed(2)} {p.inventory.inStock ? '' : '(out of stock)'}
				</li>
			))}
		</ul>
	)
}

/** axios. Renders a few fields of a large record. */
function ProductDetail() {
	const [product, setProduct] = useState<Product>()
	useEffect(() => {
		void axios.get<Product>(`${API_URL}/products/1003`).then((r) => setProduct(r.data))
	}, [])
	if (!product) return <p>Loading…</p>
	return (
		<article data-ready="product">
			<h2>{product.name}</h2>
			<img src={product.images[0]?.url} alt={product.images[0]?.alt} width={300} />
			<p>{product.description}</p>
			<p>
				${product.price.amount.toFixed(2)} · ★ {product.ratings.average} ({product.ratings.count})
			</p>
		</article>
	)
}

/** ky + SWR. Name, email, city only. */
function Profile() {
	const { data } = useSWR('me', () => ky.get(`${API_URL}/me`).json<Me>())
	if (!data) return <p>Loading…</p>
	return (
		<section data-ready="profile">
			<h2>{data.name}</h2>
			<p>
				{data.email} · {data.address.city}, {data.address.region}
			</p>
		</section>
	)
}

/** Raw XMLHttpRequest + JSON.parse. */
function Orders() {
	const [orders, setOrders] = useState<Order[]>()
	useEffect(() => {
		const xhr = new XMLHttpRequest()
		xhr.open('GET', `${API_URL}/orders`)
		xhr.onload = () => setOrders((JSON.parse(xhr.responseText) as { orders: Order[] }).orders)
		xhr.send()
		return () => xhr.abort()
	}, [])
	if (!orders) return <p>Loading…</p>
	return (
		<table data-ready="orders">
			<tbody>
				{orders.map((o) => (
					<tr key={o.id}>
						<td>{o.number}</td>
						<td>{o.status}</td>
						<td>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</td>
						<td>${o.totals.subtotal.toFixed(2)}</td>
					</tr>
				))}
			</tbody>
		</table>
	)
}

/** A Zustand store that spreads results in (bulk), then renders names only. */
const useSearch = create<{ results: ProductSummary[]; total: number; set: (r: SearchResult) => void }>((set) => ({
	results: [],
	total: 0,
	set: (r) => set({ results: r.results.map((p) => ({ ...p })), total: r.total }),
}))
function Search() {
	const [q, setQ] = useState('Pro')
	const { results, total, set } = useSearch()
	useEffect(() => {
		const t = setTimeout(async () => {
			set((await (await fetch(`${API_URL}/search?q=${encodeURIComponent(q)}`)).json()) as SearchResult)
		}, 150)
		return () => clearTimeout(t)
	}, [q, set])
	return (
		<section data-ready="search">
			<input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
			<p>{total} results</p>
			<ul>
				{results.map((p) => (
					<li key={p.id}>{p.name}</li>
				))}
			</ul>
		</section>
	)
}

/** Field usage straight from the SDK's batches: works with or without the dashboard. */
function LocalView() {
	const count = useSyncExternalStore(onLocalBatch, () => localBatches.length)
	const usage = new Map<string, Map<string, { present: number; direct: number; bulk: number }>>()
	for (const b of localBatches) {
		for (const e of b.endpoints) {
			const paths = usage.get(e.key) ?? new Map()
			usage.set(e.key, paths)
			for (const [i, n] of e.present ?? []) {
				const s = paths.get(b.paths[i]!) ?? { present: 0, direct: 0, bulk: 0 }
				s.present += n
				paths.set(b.paths[i]!, s)
			}
			for (const [i, , direct, bulk] of e.reads ?? []) {
				const s = paths.get(b.paths[i]!) ?? { present: 0, direct: 0, bulk: 0 }
				s.direct += direct
				s.bulk += bulk
				paths.set(b.paths[i]!, s)
			}
		}
	}
	return (
		<aside style={{ fontSize: 12, borderLeft: '1px solid #ddd', paddingLeft: 16 }}>
			<h3 style={{ margin: 0 }}>Local view</h3>
			<p>
				{count} batches ·{' '}
				<button type="button" onClick={() => void analytics.flush()}>
					Flush now
				</button>
			</p>
			{[...usage].map(([key, paths]) => {
				const never = [...paths].filter(([, s]) => s.present > 0 && s.direct + s.bulk === 0).map(([p]) => p)
				return (
					<details key={key} open>
						<summary>
							<code>{key}</code> · {never.length} never read
						</summary>
						<code style={{ color: '#c92a2a', whiteSpace: 'pre-wrap' }}>{never.join('\n')}</code>
					</details>
				)
			})}
		</aside>
	)
}
