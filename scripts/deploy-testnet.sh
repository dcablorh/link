#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.cargo/bin:$PATH"
echo "Building SottoLinkRouter Soroban contract..."
(cd contracts/sottolink && stellar contract build)
echo "Running Testnet deploy + CAP-84 W... verification..."
pnpm --filter @sottolink/worker exec tsx ../../scripts/deploy-testnet.ts
