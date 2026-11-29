import path from 'node:path'
import type { NextConfig } from 'next'

// proxy-analytics is linked from a sibling checkout (see the root package.json).
// Turbopack only resolves files under its root, so the root is the folder that
// holds both repos.
const config: NextConfig = {
	turbopack: { root: path.resolve(import.meta.dirname, '../../..') },
}

export default config
