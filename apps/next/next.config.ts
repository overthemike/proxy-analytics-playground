import path from 'node:path'
import type { NextConfig } from 'next'

// `pnpm dev:local` links proxy-analytics from a sibling checkout. Turbopack only
// resolves files under its root, so then the root is the folder holding both repos.
const config: NextConfig = process.env.PA_LOCAL_SDK
	? { turbopack: { root: path.resolve(import.meta.dirname, '../../..') } }
	: {}

export default config
