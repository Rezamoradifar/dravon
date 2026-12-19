#!/usr/bin/env bash
# Run from a pinned Git checkout as the existing website's PM2 service owner.
# This is a staged UI update, not a fresh application install.
set -Eeuo pipefail
umask 077
fail(){ printf 'Stopped: %s\n' "$*" >&2; exit 1; }
log(){ printf '%s\n' "$*"; }
action=${1:-check}
case "$action" in
  apply|check|rollback) ;;
  *) fail 'Use check, apply or rollback.' ;;
esac
[[ $# == 3 ]] || fail 'Usage: bash scripts/install-black.sh check|apply|rollback EXPECTED_HOST APP_ROOT'
[[ "$(hostname -s)" == "$2" ]] || fail 'Host does not match the requested destination.'
[[ "$3" = /* && -d "$3" ]] || fail 'Supply the existing application root path.'
root=$(realpath -e "$3")
app=$(basename "$root")
live="$root/current"
config="$root/ecosystem.config.cjs"
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
for bin in pm2 node curl tar flock sha256sum cmp python3; do command -v "$bin" >/dev/null || fail "Missing $bin"; done
[[ -L "$live" && -f "$config" && -d "$root/releases" ]] || fail 'Expected the existing current symlink and PM2 ecosystem file.'
exec 9<"$root/releases"
flock -n 9 || fail 'A landing deployment is already running.'
before=$(readlink -f "$live")
[[ "$before" == "$root/releases/"* && -d "$before/.next" ]] || fail 'Unexpected release layout.'
pm2 jlist | node -e '
const a=JSON.parse(require("fs").readFileSync(0,"utf8")).filter(p=>p.name===process.argv[1]);
const m=a[0]?.pm2_env;
if (a.length!==1 || m.status!=="online" || require("fs").realpathSync(m.pm_cwd)!==process.argv[2]) process.exit(1);' "$app" "$before" || fail 'The active PM2 process does not match the current release.'
get_page(){ curl -fsS --noproxy '*' -H 'Host: smartchainnetwork.online' --max-time 8 "http://127.0.0.1:$1$2"; }
smoke(){
  local body path
  body=$(get_page "$1" / 2>/dev/null) || return 1
  [[ "$body" == *'href="/dashboard"'* ]] || return 1
  if [[ "$2" != old ]];then
    [[ "$body" == *'class="noir"'* && "$body" == *'id="in-action"'* ]] || return 1
    [[ "$body" == *'id="products"'* && "$body" != *'>Factory<'* ]] || return 1
    for path in /sdx /products/vpn /products/giftcards /products/prompt-guide /games /learn;do
      [[ "$body" == *"href=\"$path\""* ]] || return 1
    done
    for path in wallet halo sdx vpn guide gift play learn network pulse;do
      get_page "$1" "/scn-noir-v2/$path.webp" 2>/dev/null | cmp -s - "${3:-$target}/public/scn-noir-v2/$path.webp" || return 1
    done
    get_page "$1" /scn-noir-v2/display.woff2 2>/dev/null | cmp -s - "${3:-$target}/public/scn-noir-v2/display.woff2" || return 1
  else
    [[ "$body" != *'scn-black'* ]] || return 1
  fi
  local routes=(/dashboard /sdx)
  if [[ "$2" == new ]];then
    [[ "$body" == *'class="n-metrics n-wrap"'* ]] || return 1
    for path in oxanium noto-kufi;do
      get_page "$1" "/scn-digital-v1/$path.woff2" 2>/dev/null | cmp -s - "${3:-$target}/public/scn-digital-v1/$path.woff2" || return 1
    done
    routes+=(/pulse /statistics)
  fi
  if [[ "$2" != old ]];then routes+=(/user /history /genealogy /register /charge /products /products/vpn /products/giftcards /products/prompt-guide /learn /games);fi
  for path in "${routes[@]}";do
    body=$(get_page "$1" "$path" 2>/dev/null) || return 1
    [[ "$body" == *'<html'* ]] || return 1
    if [[ "$2" != old && ( "$path" == /dashboard || "$path" == /user ) ]];then
      [[ "$body" == *'scn-black'* && "$body" == *'scn-dashboard-hero'* ]] || return 1
    fi
    if [[ "$2" == new && "$path" == /user ]];then
      [[ "$body" == *'scn-startup-help'* && "$body" == *'id="wallet-search"'* ]] || return 1
    fi
    if [[ "$2" != old && "$path" == /dashboard ]];then
      [[ "${body,,}" != *">factory<"* ]] || return 1
    fi
  done
}
wait_for_app(){
  for i in {1..25};do
    if [[ -n "${staging_pid:-}" ]] && ! kill -0 "$staging_pid" 2>/dev/null;then return 1;fi
    if smoke "$1" "$2" "${3:-$target}";then return 0;fi
    sleep 1
  done
  return 1
}
update_link(){
  local tmp="$root/.scn-landing-$$"
  ln -s "$1" "$tmp" && mv -Tf "$tmp" "$live"
}
restart_web(){ pm2 startOrReload "$config" --only "$app" 9<&-; }
check_source(){
  python3 "$repo/scripts/black-panel.py" "$1" "$2"
  python3 - "$1" "$2" <<'PY_SOURCE'
import hashlib
from pathlib import Path
import re
import sys

base = Path(sys.argv[1])
page = base / "app/page.tsx"
card = base / "components/dashboard/contract-addresses-card.tsx"
for path in (page, card):
    if not path.is_file() or path.resolve() != path:
        sys.exit("Unexpected source path. No activation.")
# Preserve the existing application. Only replace a known landing entry point.
page_src = page.read_text().strip()
supported = {
    "a7bea778998e589af934d7e184e79f240023d9a2700fa4035f3694270ffeafcf",
    "111b9d274523d1c02f0104ef7f4dd776c3a7f45ffab654ccf562b746d127c407",
    "cbbef57c31ecf3984a871f7e49454ca6c171c42dc2de87206595c7834c7f2105",
}
if hashlib.sha256(page.read_bytes()).hexdigest() not in supported:
    wrapper = re.sub(r"\s+", "", page_src).replace("'", '"').replace(";", "")
    if wrapper != ('import"./landing-aurora.css"import{AuroraLanding}from'
                   '"@/components/landing/aurora-landing"exportdefaultfunctionLandingPage()'
                   '{return<AuroraLanding/>}'):
        sys.exit("Unrecognized landing entry point. No activation.")
# Keep the host version's active window, network and language behavior intact.
s = card.read_text()
if 'contractAddresses.activeWindow' not in s or 'useLatestRoundWindow' not in s:
    sys.exit('Unrecognized dashboard. No activation.')
if 'contractAddresses.factory' in s:
    row = (r'(?m)^ *<div\b[^>]*>\s*<span[^>]*>\s*\{t\("contractAddresses\.factory"\)\}'
           r'\s*</span>\s*<AddressPill\s+address=\{FACTORY_ADDRESS\}[^>]*?/>\s*</div>\n?')
    s, n = re.subn(row, "", s)
    if n != 1:
        sys.exit("Dashboard markup differs. No activation.")
s = re.sub(r'\s*<CardDescription>\{t\("contractAddresses\.description"\)\}</CardDescription>', "", s)
s = s.replace(', FACTORY_ADDRESS } from "@/contracts/addresses"', ' } from "@/contracts/addresses"')
s = s.replace('import { FACTORY_ADDRESS } from "@/contracts/addresses";\n', '')
if s.count('CardDescription') == 1:
    s = s.replace(', CardDescription } from "@/components/ui/card"', ' } from "@/components/ui/card"')
if any(t in s for t in ('FACTORY_ADDRESS','contractAddresses.factory','contractAddresses.description')) or 'address={windowAddress}' not in s:
    sys.exit("Cannot confirm dashboard update. No activation.")
if sys.argv[2] == 'stage':
    card.write_text(s)
PY_SOURCE
}
staging_pid=""
switched=0
stop_test(){
  if [[ -n "$staging_pid" ]];then
    kill "$staging_pid" 2>/dev/null || :
    wait "$staging_pid" 2>/dev/null || :
    staging_pid=""
  fi
}
finish(){
  local rc=$?
  trap - EXIT INT TERM
  stop_test
  if [[ "$switched" == 1 && "$(readlink -f "$live")" == "$target" ]];then
    log 'Check failed. Restoring the previous release.'
    if update_link "$before" && restart_web && wait_for_app 3000 "$oldtype" "$before";then
      log 'Restored and checked the previous release.'
    else
      log "Manual recovery required. Previous release: $before" >&2
    fi
    rc=1
  fi
  exit "$rc"
}
trap finish EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
if [[ "$action" == rollback ]];then
  [[ "$before" == "$root/releases/black."* && -f "$before/.black-previous" && ! -L "$before/.black-previous" ]] || fail 'Current release is not a Black deployment.'
  target=$(realpath -e "$(cat "$before/.black-previous")")
  [[ "$target" == "$root/releases/"* && -f "$target/.next/BUILD_ID" && "$target" != "$before" ]] || fail 'Invalid rollback target.'
  oldtype=prior; newtype=old
  if [[ -f "$target/app/panel-black.css" ]];then newtype=prior;fi
else
  oldtype=old;newtype=new
  (cd "$repo" && sha256sum -c scripts/black.sha256) || fail 'The checkout is incomplete or has changed.'
  [[ -f "$before/app/page.tsx" && -d "$before/components/landing" && -d "$before/public" && -f "$before/node_modules/next/dist/bin/next" ]] || fail 'Expected the Smart Contract Platform Next.js release.'
  [[ -L "$before/data" && -L "$before/.env.local" && -d "$before/data" && -f "$before/.env.local" ]] || fail 'Data or settings are not shared across releases. Inspect layout first.'
  [[ ! -L "$before/components/dashboard" ]] || fail 'Dashboard directory must be local.'
  if [[ -f "$before/app/panel-black.css" ]] && grep -Fq 'scn-black' "$before/components/layout/app-shell.tsx";then
    oldtype=prior
    if [[ -f "$before/lib/growth.ts" && -f "$before/public/scn-digital-v1/oxanium.woff2" ]] && grep -q 'NetworkMetrics' "$before/components/landing/BlackLanding.tsx";then
      smoke 3000 new "$before" || fail 'The existing digital update needs review.'
      log 'The digital update is already active. No changes made.'
      exit 0
    fi
  fi
  for subdir in scn-noir-v2 scn-digital-v1;do
    if [[ -e "$before/public/$subdir" || -L "$before/public/$subdir" ]];then
      [[ -d "$before/public/$subdir" && ! -L "$before/public/$subdir" ]] || fail 'Unexpected existing asset path.'
      for asset in "$before/public/$subdir"/*;do
        [[ -f "$asset" && ! -L "$asset" ]] && cmp -s "$asset" "$repo/public/$subdir/${asset##*/}" || fail 'Existing site assets differ.'
      done
    fi
  done
  [[ ! -L "$before/app/black.css" ]] || fail 'Unexpected link at app/black.css'
  if [[ -e "$before/app/black.css" ]];then
    cmp -s "$before/app/black.css" "$repo/app/black.css" || fail 'Existing Black CSS differs.'
  fi
  [[ ! -L "$before/app" && ! -L "$before/components" && ! -L "$before/app/page.tsx" && ! -L "$before/components/landing" && ! -L "$before/public" ]] || fail 'Release source directories must be local.'
  check_source "$before" check
  smoke 3000 "$oldtype" "$before" || fail 'The current home and network pages did not pass the checks.'
  need=$(du -sk --exclude=.next "$before"|cut -f1)
  have=$(df -Pk "$root/releases"|awk 'NR==2{print $4}')
  ((have>need+1572864)) || fail 'Insufficient space for an isolated release and build.'
  log 'Preflight passed. No changes made to the active site.'
  if [[ "$action" == check ]];then exit 0;fi
  target=$(mktemp -d "$root/releases/black.XXXXXXXX")
  log "Staging in $target"
  tar -C "$before" --exclude=./.next --exclude=./.black-previous --exclude=./.black-staging.log -cf - . | tar -C "$target" -xf -
  for p in .env.local data;do
    [[ "$(readlink -f "$target/$p")" == "$(readlink -f "$before/$p")" ]] || fail 'Shared path changed in copy.'
  done
  printf '%s\n' "$before" >"$target/.black-previous"
  check_source "$target" stage
  install -m 0644 "$repo/app/page.tsx" "$target/app/page.tsx"
  install -m 0644 "$repo/app/black.css" "$target/app/black.css"
  mkdir -p "$target/public/scn-digital-v1"
  for f in oxanium.woff2 noto-kufi.woff2 Oxanium-OFL.txt Kufi-OFL.txt;do
    install -m 0644 "$repo/public/scn-digital-v1/$f" "$target/public/scn-digital-v1/$f"
  done
  mkdir -p "$target/public/scn-noir-v2"
  for f in wallet.webp halo.webp vpn.webp guide.webp sdx.webp gift.webp play.webp learn.webp network.webp pulse.webp display.woff2 OFL.txt;do
    install -m 0644 "$repo/public/scn-noir-v2/$f" "$target/public/scn-noir-v2/$f"
  done
  export NEXT_TELEMETRY_DISABLED=1
  log 'Building the landing page and user panel in the staged release.'
  (cd "$target" && node node_modules/next/dist/bin/next build) 9<&-
  log 'Build complete. Testing staged pages and artwork.'
  port=$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')
  (cd "$target" && exec node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$port") 9<&- >"$target/.black-staging.log" 2>&1 &
  staging_pid=$!
  wait_for_app "$port" new || fail "Staging failed. Check $target/.black-staging.log locally."
  stop_test
fi
[[ "$(readlink -f "$live")" == "$before" ]] || fail 'The active release changed during staging.'
switched=1
update_link "$target"
restart_web
wait_for_app 3000 "$newtype" || fail 'New release did not pass health checks.'
switched=0
log "Active release verified: $target"
log "Previous release retained: $before"
