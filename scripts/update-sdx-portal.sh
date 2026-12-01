#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

root=${DRAVON_ROOT:-/opt/smart-contract-platform}
port=${DRAVON_PORT:-3000}
current="$root/current"
ecosystem="$root/ecosystem.config.cjs"
repo=https://github.com/Rezamoradifar/dravon.git
branch=update/dravon-token
token_url=https://syndx-sdx.rezamoradifar.chatgpt.site/
revision=${1:-}

die() { printf '%s\n' "$*" >&2; exit 1; }

[[ "$revision" =~ ^[a-f0-9]{40}$ ]] || die 'Supply the full published SDX portal commit SHA.'
[[ -L "$current" && -f "$ecosystem" && -f "$root/shared/.env.local" && -d "$root/shared/data" ]] ||
  die 'Existing Smart Contract Platform installation not found.'
exec 9>"$root/.v8-install.lock"
flock -n 9 || die 'A platform update is already running.'
pm2 describe smart-contract-platform >/dev/null
node -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)' ||
  die 'Node.js 22 or newer is required.'

previous=$(readlink -f "$current")
base=$(git -C "$previous" rev-parse HEAD)
git -C "$previous" diff --quiet HEAD -- || die 'The active release has local changes.'
release=$(mktemp -d "$root/releases/sdx.XXXXXXXX")
git clone --quiet --no-checkout "$repo" "$release"
cd "$release"

[[ "$(git rev-parse "refs/remotes/origin/$branch")" == "$revision" ]] ||
  die 'Published SDX portal revision does not match.'

git cat-file -e "$base^{commit}" 2>/dev/null || git fetch --no-tags "$previous" "$base"
git switch --detach "$base"
patch_landing=0
if ! git -c user.name='Dravon Release' -c user.email='release@localhost' merge --no-ff --no-commit "$revision"; then
  mapfile -t conflicts < <(git diff --name-only --diff-filter=U)
  (( ${#conflicts[@]} > 0 )) || die 'SDX portal merge failed.'
  for file in "${conflicts[@]}"; do
    case "$file" in
      README.md|.env.example) git checkout --ours -- "$file"; git add -- "$file" ;;
      app/page.tsx)
        git checkout --ours -- "$file"
        git add -- "$file"
        patch_landing=1
        ;;
      *) die "Unresolved source conflict in $file. The active release has not changed." ;;
    esac
  done
fi
ln -s "$root/shared/.env.local" .env.local
ln -s "$root/shared/data" data
npm ci --include=dev --no-audit --no-fund
if (( patch_landing == 1 )); then
  landing_file=$(node scripts/add-syndx-to-home.cjs app/page.tsx)
  git add -- "$landing_file"
  printf 'Added Syndx to the existing homepage in %s\n' "$landing_file"
fi
if git rev-parse -q --verify MERGE_HEAD >/dev/null; then
  git -c user.name='Dravon Release' -c user.email='release@localhost' commit -m 'Install Syndx portal'
fi
npm run build
node --test tests/*.test.cjs

switch_current() {
  ln -s "$1" "$root/.current.sdx.$$" && mv -Tf "$root/.current.sdx.$$" "$current"
}
reload_site() {
  pm2 startOrReload "$ecosystem" --only smart-contract-platform --update-env
}
activated=0
rollback() {
  local status=$?
  if (( status != 0 && activated == 1 )); then
    switch_current "$previous" && reload_site
  fi
}
trap rollback EXIT

switch_current "$release"
activated=1
reload_site

origin="http://127.0.0.1:$port"
local_page() { curl -fsS --noproxy '*' --max-time 8 "$origin$1" 2>/dev/null; }
healthy=0
for attempt in {1..20}; do
  if health=$(local_page /api/health) && [[ "$health" == *'"service":"smart-contract-platform"'* ]] &&
     home=$(local_page /) && [[ "$home" == *'id="token"'* && "$home" == *"$token_url"* ]] &&
     token_page=$(local_page /sdx) && [[ "$token_page" == *"$token_url"* ]]; then
    healthy=1
    break
  fi
  sleep 2
done

(( healthy == 1 )) || die 'SDX portal health check failed. Restoring the previous release.'
pm2 save
printf 'SDX portal active at %s\n' "$(git rev-parse HEAD)"
