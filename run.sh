#!/bin/bash
cd "$(dirname "$0")"
source .venv/bin/activate
python ai_chat_delivery.py --watch &
worker=$!
trap 'kill "$worker" 2>/dev/null || true; wait "$worker" 2>/dev/null || true' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
python app.py
