/** Only what the screens use; the API sends much more (that's the point). */
export interface ProductSummary {
	id: number
	name: string
	price: { amount: number; currency: string }
	inventory: { inStock: boolean }
	images: Array<{ url: string; alt: string }>
}
export interface Product extends ProductSummary {
	description: string
	ratings: { average: number; count: number }
}
export interface Me {
	name: string
	email: string
	address: { city: string; region: string }
}
export interface Order {
	id: string
	number: string
	status: string
	totals: { subtotal: number; currency: string }
	items: Array<{ name: string; quantity: number }>
}
export interface SearchResult {
	total: number
	results: ProductSummary[]
}
