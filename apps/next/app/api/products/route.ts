/** Route handler passing the mock REST API through, like a typical BFF route. */
export async function GET() {
	const upstream = await fetch(`${process.env.REST_API_URL ?? 'http://localhost:4001/api'}/products`, {
		cache: 'no-store',
	})
	return Response.json(await upstream.json())
}
