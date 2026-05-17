#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:5000}"
RESULTS_DIR="results/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$RESULTS_DIR"

echo "=== QR Submit Burst ==="
k6 run \
  --env BASE_URL="$BASE_URL" \
  --out json="$RESULTS_DIR/qr-burst.json" \
  scenario-qr-burst.js

echo "=== Live Poll (100 teachers x 10s) ==="
k6 run \
  --env BASE_URL="$BASE_URL" \
  --out json="$RESULTS_DIR/live-poll.json" \
  scenario-live-poll.js

echo "=== Admin Mixed Browse ==="
k6 run \
  --env BASE_URL="$BASE_URL" \
  --out json="$RESULTS_DIR/admin-mixed.json" \
  scenario-admin-mixed.js

echo ""
echo "Results saved to $RESULTS_DIR"
echo "Open HTML report: k6 cloud upload results or use xk6-dashboard"
