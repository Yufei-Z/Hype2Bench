#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT="${PORT:-4317}"
url="http://127.0.0.1:$PORT"
if curl --max-time 2 -fs "$url/mark.svg" | cmp -s - public/mark.svg; then
  open "$url"
  exit 0
fi
if ! command -v npm >/dev/null; then
  echo '请安装 Node.js 22.13 或以上版本。'
  exit 1
fi
if [[ ! -d node_modules ]]; then npm ci; fi
npm run build
(
  for attempt in {1..40}; do
    if curl --max-time 1 -fs "$url/mark.svg" | cmp -s - public/mark.svg; then
      open "$url"
      break
    fi
    sleep 0.25
  done
) &
exec node server/index.js
