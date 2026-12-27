#!/usr/bin/env bash
set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project}"

run() { /usr/bin/time -p "$@"; }
run bash -n "$PROJECT_DIR/capture.sh"
run node --check "$PROJECT_DIR/capture.mjs"
run mkdir -p "$CAPTURE_DIR"
run node "$PROJECT_DIR/capture.mjs"
