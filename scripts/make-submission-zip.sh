#!/usr/bin/env bash
# Builds a clean submission ZIP (no node_modules, dist or secrets) one level up.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="$(basename "$PWD")"
OUT="$(cd .. && pwd)/${NAME}-submission.zip"
rm -f "$OUT"
# DEMO_ACCESS.txt holds the demo login for the evaluator. It is git-ignored (never pushed) but
# is bundled in the ZIP. Warn loudly if it is missing or still has placeholders; never print it.
if [ ! -f DEMO_ACCESS.txt ]; then
  echo "WARNING: DEMO_ACCESS.txt is missing: the ZIP will have NO demo credentials." >&2
elif grep -q '\[PASTE DEMO' DEMO_ACCESS.txt; then
  echo "WARNING: DEMO_ACCESS.txt still has [PASTE DEMO ...] placeholders: fill in the email and password before submitting." >&2
fi
cd ..
zip -r "$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/dist/*" "$NAME/.env" "$NAME/.env.*" "$NAME/.git/*" "$NAME/*.zip" \
  -x '*.DS_Store' "$NAME/.claude/*" "$NAME/supabase/.temp/*" "$NAME/.vercel/*" "$NAME/.cache/*" "$NAME/.vite/*" '*.tsbuildinfo' '*.jsonl' >/dev/null
# redacted AI chat transcripts must ship with the submission (raw *.jsonl session files never do)
[ -d "$NAME/submission/ai-chat-logs" ] || echo "WARNING: $NAME/submission/ai-chat-logs is missing" >&2
# the example env file is safe and useful
zip -q "$OUT" "$NAME/.env.example"
echo "Created $OUT ($(du -h "$OUT" | cut -f1))"
