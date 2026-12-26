#!/usr/bin/env bash
# Keeps the Istanbul results fresh without relying on GitHub's timed (cron) runs, which did not start.
# Refreshes every 3 minutes during play (11:00-18:30 UTC) and hourly otherwise; after ~5h40m it starts
# a fresh copy of itself (GitHub jobs stop at 6h). Ends after the event (END below).
set -u
END=$(date -u -d "2026-12-31T00:00:00Z" +%s)
START=$(date -u +%s)
cd out
while :; do
  now=$(date -u +%s)
  [ "$now" -ge "$END" ] && { echo "Event over, stopping."; exit 0; }
  git fetch -q origin data && git reset -q --hard origin/data || true
  mkdir -p data
  node ../src/scripts/istanbul-data.mjs data/istanbul.json || echo "refresh failed, will retry"
  git add data/istanbul.json
  if ! git diff --cached --quiet; then
    git commit -qm "Istanbul results $(date -u +%Y-%m-%dT%H:%MZ)" && git push -q origin HEAD:data || echo "push failed, will retry"
  fi
  hm=$((10#$(date -u +%H) * 60 + 10#$(date -u +%M)))
  if [ "$hm" -ge 655 ] && [ "$hm" -le 1110 ]; then wait=180; else wait=3600; fi
  if [ $(( $(date -u +%s) + wait - START )) -ge 20400 ]; then
    echo "Handing over to a fresh run."
    curl -sS -X POST -H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json" \
      "https://api.github.com/repos/$GITHUB_REPOSITORY/actions/workflows/istanbul-data.yml/dispatches" \
      -d '{"ref":"'"$GITHUB_REF_NAME"'","inputs":{"loop":"true"}}'
    exit 0
  fi
  sleep "$wait"
done
