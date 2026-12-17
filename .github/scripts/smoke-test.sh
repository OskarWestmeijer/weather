#!/usr/bin/env bash
# Post-deployment smoke test against the live system.
#
# Each check is retried until it passes or the shared deadline runs out, so containers
# that are still warming up (reverse proxy restart, first requests) don't fail the deploy.
#
# Usage: smoke-test.sh [frontend_url] [api_url]
#   SMOKE_TIMEOUT  seconds until giving up (default 60)
#   SMOKE_INTERVAL seconds between attempts (default 5)
set -uo pipefail

FRONTEND_URL="${1:-https://weather.oskar-westmeijer.com}"
API_URL="${2:-https://api.weather.oskar-westmeijer.com}"
TIMEOUT="${SMOKE_TIMEOUT:-60}"
INTERVAL="${SMOKE_INTERVAL:-5}"
DEADLINE=$((SECONDS + TIMEOUT))

# The SvelteKit SPA shell references its hashed bundles under _app/immutable/.
# Seeing it on /details proves nginx's SPA fallback (try_files ... /index.html) is active.
# (Body is captured first: piping curl into grep -q would kill curl with SIGPIPE on the
# first match, and pipefail would turn that into a failed check.)
check_spa_shell() {
	local body
	body=$(curl -fsS -m 10 "$1") && grep -q '_app/immutable/' <<<"$body"
}

# Endpoint answers 200 with a non-empty JSON array under the given key.
check_api_list() {
	curl -fsS -m 10 "$1" | jq -e --arg key "$2" '.[$key] | length > 0' >/dev/null
}

# Browsers enforce CORS, curl doesn't: assert the header the frontend relies on.
check_cors() {
	local headers
	headers=$(curl -fsS -m 10 -o /dev/null -D - -H "Origin: $FRONTEND_URL" "$1") &&
		grep -qiE '^access-control-allow-origin: (\*|'"$FRONTEND_URL"')' <<<"$headers"
}

run_check() {
	local name="$1"
	shift
	local attempt=1
	until "$@"; do
		if ((SECONDS >= DEADLINE)); then
			echo "FAIL  $name (gave up after ${TIMEOUT}s, $attempt attempts)"
			return 1
		fi
		echo "retry $name (attempt $attempt failed, next in ${INTERVAL}s)"
		sleep "$INTERVAL"
		attempt=$((attempt + 1))
	done
	echo "ok    $name"
}

failed=0
run_check "frontend /"            check_spa_shell "$FRONTEND_URL/" || failed=1
run_check "frontend /details"     check_spa_shell "$FRONTEND_URL/details" || failed=1
run_check "api /locations"        check_api_list "$API_URL/locations" locations || failed=1
run_check "api /overview"         check_api_list "$API_URL/overview" overview || failed=1
run_check "api CORS for frontend" check_cors "$API_URL/overview" || failed=1

if ((failed)); then
	echo "Smoke test failed."
	exit 1
fi
echo "Smoke test passed."
