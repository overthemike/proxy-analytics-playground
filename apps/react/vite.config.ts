import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

// `pnpm dev:local` links proxy-analytics from a sibling checkout, so Vite has to
// be allowed to serve files from there too.
const sdk = fileURLToPath(new URL(process.env.PROXY_ANALYTICS_DIR ?? '../../../proxy-analytics', import.meta.url))
const allow = [searchForWorkspaceRoot(process.cwd()), ...(process.env.PA_LOCAL_SDK ? [sdk] : [])]

export default defineConfig({
	plugins: [react()],
	server: { fs: { allow } },
})
