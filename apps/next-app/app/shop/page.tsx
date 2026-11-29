'use client'

import useSWR from 'swr'

interface ProductSummary {
	id: number
	name: string
	price: { amount: number }
}

/** Client component fetching this app's route handler: tracked by the browser key. */
export default function ShopPage() {
	const { data } = useSWR('/api/products', (url: string) =>
		fetch(url).then((r) => r.json() as Promise<{ items: ProductSummary[] }>),
	)
	if (!data) return <p>Loading…</p>
	return (
		<main data-ready="shop">
			<h1>Shop</h1>
			<ul>
				{data.items.map((p) => (
					<li key={p.id}>
						{p.name}: ${p.price.amount.toFixed(2)}
					</li>
				))}
			</ul>
		</main>
	)
}
