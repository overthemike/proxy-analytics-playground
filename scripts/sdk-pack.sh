#!/usr/bin/env bash
# Builds the proxy-analytics SDK from a local checkout and drops the tarball in
# vendor/, which every app installs from. Run after changing the SDK.
#   PROXY_ANALYTICS_DIR=../proxy-analytics pnpm sdk:pack
set -euo pipefail
cd "$(dirname "$0")/.."
SDK_REPO="${PROXY_ANALYTICS_DIR:-../proxy-analytics}"
PKG="$SDK_REPO/packages/proxy-analytics"
[ -f "$PKG/package.json" ] || { echo "SDK not found at $PKG (set PROXY_ANALYTICS_DIR)" >&2; exit 1; }
(cd "$PKG" && pnpm build >/dev/null)
rm -f vendor/proxy-analytics-*.tgz
(cd "$PKG" && pnpm pack --pack-destination "$OLDPWD/vendor" >/dev/null)
mv vendor/proxy-analytics-*.tgz vendor/proxy-analytics.tgz
pnpm install --force >/dev/null
echo "vendor/proxy-analytics.tgz updated from $PKG"
