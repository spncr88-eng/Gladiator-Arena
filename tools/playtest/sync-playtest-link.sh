#!/usr/bin/env bash
# Update Project Context playtest-link.md when the quick-tunnel hostname or tip SHA changes.
# Safe no-op if the doc path is missing (non-Project hosts).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

URL_FILE="${PLAYTEST_URL_FILE:-$ROOT/playtest-tunnel-url.txt}"
DOC="${PLAYTEST_LINK_DOC:-/cursor/stores/bc-d3f66837-8d4f-42d3-a451-88aadaa599cb/docs/playtest-link.md}"
LOG_DIR="${PLAYTEST_LOG_DIR:-$ROOT}"
NOTIFY="${PLAYTEST_URL_NOTIFY_FILE:-$LOG_DIR/playtest-url-changed.flag}"

if [[ ! -f "$DOC" ]]; then
  echo "sync-playtest-link: doc not found ($DOC) — skip" >&2
  exit 0
fi

if [[ ! -f "$URL_FILE" ]]; then
  echo "sync-playtest-link: no URL file ($URL_FILE)" >&2
  exit 1
fi

url="$(tr -d '\n' <"$URL_FILE")"
host="$(echo "$url" | grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' | head -n1 || true)"
if [[ -z "$host" ]]; then
  # Named tunnel / local — leave hostname lines alone; still refresh tip SHA.
  host=""
fi

sha="$(git rev-parse --short HEAD)"
full="$(git rev-parse HEAD)"

python3 - "$DOC" "$url" "$host" "$sha" "$full" "$NOTIFY" <<'PY'
import re, sys
from pathlib import Path

doc_path, url, host, sha, full, notify = sys.argv[1:7]
p = Path(doc_path)
text = p.read_text()
prev_hosts = set(re.findall(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', text))
changed_url = False
if host:
    text2 = re.sub(r'https://[a-zA-Z0-9-]+\.trycloudflare\.com', host, text)
    if text2 != text:
        changed_url = True
        text = text2
# Refresh tip SHA in **Tip:** line if present
text3, n = re.subn(r'(@ `)[0-9a-f]{7,}(`)', rf'\g<1>{sha}\2', text, count=1)
text = text3
p.write_text(text)
if changed_url:
    Path(notify).write_text(f"{url}\nsha={sha}\nfull={full}\n")
    print(f"sync-playtest-link: URL updated -> {host}/?setup=multiplayer (notify {notify})")
else:
    print(f"sync-playtest-link: tip SHA {sha}; URL unchanged")
PY
