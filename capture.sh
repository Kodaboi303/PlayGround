#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"

run() {
  /usr/bin/time -p "$@"
}

if [[ ! -f "${RUNTIME_DIR:-}/scripts/default-capture.mjs" ]]; then
  echo "Capture runtime is unavailable at ${RUNTIME_DIR:-<unset>}/scripts/default-capture.mjs" >&2
  exit 75
fi

run mkdir -p "$CAPTURE_DIR"
export CAPTURE_STRICT=1
export CAPTURE_READY_SELECTOR="${CAPTURE_READY_SELECTOR:-#game-canvas}"
# default-capture launches and closes its own headed Chromium instance. Navigation
# and browser infrastructure failures are classified there as temporary (exit 75).
run node "${RUNTIME_DIR}/scripts/default-capture.mjs"
