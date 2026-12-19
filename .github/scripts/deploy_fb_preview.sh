#!/usr/bin/env bash
# Deploy ONE preview artifact to a SEPARATE Cloudflare Worker (nova-rx-fb1218). Manual, branch preview only.
# It never touches nova-rx-preview (refuses that name), keeps no bindings (the new Worker has none: no KV,
# no secrets, no real data), reads nova-rx-preview settings READ-ONLY only to copy compatibility settings.
# Only secret used: CF_API_TOKEN (+ optional CF_ACCOUNT_ID). Runs from .github/workflows/deploy-fb-preview.yml.
set -euo pipefail
: "${CF_API_TOKEN:?missing}" "${SCRIPT_NAME:?missing}" "${ARTIFACT_PATH:?missing}" "${WANT_SHA256:?missing}"
API=https://api.cloudflare.com/client/v4
WORK="$(mktemp -d)"
say(){ echo "$*"; [ -n "${GITHUB_STEP_SUMMARY:-}" ] && echo "$*" >> "$GITHUB_STEP_SUMMARY" || true; }
die(){ say "FAILED: $*"; exit 1; }
cf(){ curl -sS --max-time 180 -H "Authorization: Bearer $CF_API_TOKEN" "$@"; }

[ "$SCRIPT_NAME" = "nova-rx-fb1218" ] || die "only nova-rx-fb1218 may be deployed here"
[[ "$ARTIFACT_PATH" =~ ^worker/live/nova-rx-preview\.[A-Za-z0-9._-]+\.js$ ]] || die "artifact path not allowed"
[[ "$WANT_SHA256" =~ ^[0-9a-f]{64}$ ]] || die "sha256 must be 64 lowercase hex characters"
[ -f "$ARTIFACT_PATH" ] || die "artifact missing in checkout"
GOT="$(sha256sum "$ARTIFACT_PATH" | cut -d' ' -f1)"
[ "$GOT" = "$WANT_SHA256" ] || die "sha256 mismatch: file is $GOT"
grep -q "^export default" "$ARTIFACT_PATH" || die "not a module Worker"
node --check --input-type=module < "$ARTIFACT_PATH" || die "syntax error"
say "artifact ok: $ARTIFACT_PATH, $(wc -c < "$ARTIFACT_PATH") bytes, sha256 $GOT"

ACC="${CF_ACCOUNT_ID:-}"
if [ -z "$ACC" ]; then
  cf "$API/accounts" > "$WORK/acc.json"
  jq -e '.success==true and (.result|length)==1' "$WORK/acc.json" >/dev/null || die "cannot pick the account"
  ACC="$(jq -r '.result[0].id' "$WORK/acc.json")"
fi

# read-only: copy compatibility settings from the real preview Worker (nothing is written to it)
cf "$API/accounts/$ACC/workers/scripts/nova-rx-preview/settings" > "$WORK/ref.json" || true
CDATE="$(jq -r '.result.compatibility_date // "2024-09-23"' "$WORK/ref.json" 2>/dev/null || echo 2024-09-23)"
CFLAGS="$(jq -c '.result.compatibility_flags // []' "$WORK/ref.json" 2>/dev/null || echo '[]')"
jq -nc --arg d "$CDATE" --argjson f "$CFLAGS" '{main_module:"script.js",compatibility_date:$d,compatibility_flags:$f}' > "$WORK/meta.json"
say "compat: $(cat "$WORK/meta.json")"

cf -X PUT "$API/accounts/$ACC/workers/scripts/$SCRIPT_NAME" \
  -F "metadata=<$WORK/meta.json;type=application/json" \
  -F "script.js=@$ARTIFACT_PATH;type=application/javascript+module;filename=script.js" > "$WORK/put.json"
jq -e '.success==true' "$WORK/put.json" >/dev/null || die "upload failed: $(jq -c '.errors' "$WORK/put.json")"
say "uploaded $SCRIPT_NAME (etag $(jq -r '.result.etag // "n/a"' "$WORK/put.json"))"

cf "$API/accounts/$ACC/workers/subdomain" > "$WORK/sub.json"
SUB="$(jq -r '.result.subdomain // empty' "$WORK/sub.json")"
[ -n "$SUB" ] || die "account has no workers.dev subdomain"
cf -X POST "$API/accounts/$ACC/workers/scripts/$SCRIPT_NAME/subdomain" -H "Content-Type: application/json" \
  --data '{"enabled":true,"previews_enabled":false}' > "$WORK/en.json"
jq -e '.success==true' "$WORK/en.json" >/dev/null || die "cannot enable workers.dev route: $(jq -c '.errors' "$WORK/en.json")"
URL="https://$SCRIPT_NAME.$SUB.workers.dev"
say "URL: $URL"

CODE=000
for n in $(seq 1 12); do
  CODE="$(curl -sS -o "$WORK/live.html" -w '%{http_code}' --max-time 30 -H "User-Agent: nova-smoke" -H "Cache-Control: no-cache" "$URL/" || echo 000)"
  [ "$CODE" = 200 ] && break; sleep 10
done
say "HTTP $URL/ -> $CODE"
[ "$CODE" = 200 ] || die "smoke: no 200"
MISSING=" x"
for try in 1 2 3 4 5 6; do
  curl -sS -o "$WORK/live.html" --max-time 30 -H "User-Agent: nova-smoke" -H "Cache-Control: no-cache" "$URL/" || true
  cp "$WORK/live.html" "$WORK/all.txt"
  for a in $(grep -o '\(src\|href\)="/assets/[A-Za-z0-9._-]*\.\(js\|css\)"' "$WORK/live.html" | sed 's/^[a-z]*="//; s/"$//' | sort -u); do
    curl -sS --max-time 30 -H "User-Agent: nova-smoke" -H "Cache-Control: no-cache" "$URL$a" >> "$WORK/all.txt" || true
  done
  MISSING=""
  for m in nxDiscBtn 'عميل نقدي' nxPayMore 'قبل الخصم' nxAcctBar nxStockKnown strip-off; do grep -q "$m" "$WORK/all.txt" || MISSING="$MISSING $m"; done
  # owner decision 2026-12-19 08:52 («متطلبش سبب للخصم»): the discount-reason box is GONE, so the smoke proves its ABSENCE instead of asking for it
  for m in nxDiscWhy novaDiscWhy; do ! grep -q "$m" "$WORK/all.txt" || MISSING="$MISSING (must-be-absent:$m)"; done
  [ -z "$MISSING" ] && break
  say "smoke try $try: markers missing:$MISSING (new version still spreading); waiting"; sleep 15
done
[ -z "$MISSING" ] || die "smoke: markers missing:$MISSING"
say "SMOKE ok: R4 + R6 + R7 markers present in shell + assets; discount-reason box absent"
say "DEPLOYED $SCRIPT_NAME at $URL (nova-rx-preview untouched)"
