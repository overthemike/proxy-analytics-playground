import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

// proxy-analytics is linked from a sibling checkout (see the root package.json),
// so Vite has to be allowed to serve files from there.
const sdk = fileURLToPath(new URL(process.env.PROXY_ANALYTICS_DIR ?? '../../../proxy-analytics', import.meta.url))

export default defineConfig({
	plugins: [react()],
	server: { fs: { allow: [searchForWorkspaceRoot(process.cwd()), sdk] } },
})
