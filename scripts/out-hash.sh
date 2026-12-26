#!/usr/bin/env bash
# One hash for everything the site ships: every file under out/, by path and content, in a fixed order.
# Use it to prove a change to CI, docs, tests or Worker config left the built site byte for byte unchanged:
#
#   git checkout <base>   && ./scripts/out-hash.sh > /tmp/before.txt
#   git checkout <branch> && ./scripts/out-hash.sh > /tmp/after.txt
#   diff /tmp/before.txt /tmp/after.txt && echo "out/ identical"
#
# Needs a clean `npm ci`. Builds the production export, the one that ships.
set -euo pipefail
cd "$(dirname "$0")/.."
NEXT_PUBLIC_SITE_ENV=production npm run build > /dev/null
(cd out && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum) | sha256sum | cut -d' ' -f1
