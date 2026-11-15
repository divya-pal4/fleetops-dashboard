#!/usr/bin/env bash
# Builds a clean submission ZIP (no node_modules, dist or secrets) one level up.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME="$(basename "$PWD")"
OUT="$(cd .. && pwd)/${NAME}-submission.zip"
rm -f "$OUT"
cd ..
zip -r "$OUT" "$NAME" \
  -x "$NAME/node_modules/*" "$NAME/dist/*" "$NAME/.env" "$NAME/.env.*" "$NAME/.git/*" "$NAME/*.zip" \
  -x '*.DS_Store' "$NAME/.claude/*" "$NAME/supabase/.temp/*" "$NAME/.vercel/*" "$NAME/.cache/*" "$NAME/.vite/*" '*.tsbuildinfo' '*.jsonl' >/dev/null
# redacted AI chat transcripts must ship with the submission (raw *.jsonl session files never do)
[ -d "$NAME/submission/ai-chat-logs" ] || echo "WARNING: $NAME/submission/ai-chat-logs is missing" >&2
# the example env file is safe and useful
zip -q "$OUT" "$NAME/.env.example"
echo "Created $OUT ($(du -h "$OUT" | cut -f1))"
