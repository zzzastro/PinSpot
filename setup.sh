#!/usr/bin/env bash
set -euo pipefail

PROJECT="/mnt/c/Users/Lemon/Documents/Personal/Code/PinSpot"

echo "=== Removing broken pinspot symlink ==="
rm -f "$PROJECT/pinspot"

echo "=== Setting up /tmp symlink for node_modules ==="
mkdir -p /tmp/pinspot-node-modules
rm -rf /tmp/pinspot-node-modules/node_modules 2>/dev/null || true
[ -d "$PROJECT/node_modules" ] && cp -r "$PROJECT/node_modules" /tmp/pinspot-node-modules/node_modules && rm -rf "$PROJECT/node_modules"
ln -sf /tmp/pinspot-node-modules/node_modules "$PROJECT/node_modules"

echo "=== Removing ignoreScripts from package.json ==="
cd "$PROJECT"
sed -i '/"ignoreScripts": \[/,/\]/d' package.json

echo "=== Installing with bun ==="
bun install

echo "=== Optional: .next cache symlink ==="
mkdir -p /tmp/pinspot-next-cache
ln -sf /tmp/pinspot-next-cache "$PROJECT/.next"

echo "=== Done. Run: bun run dev ==="
