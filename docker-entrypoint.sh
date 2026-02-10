#!/bin/sh
set -e

# ─── Vault Env Loader for Admin Panel ─────────────────────────────────────
# If VAULT_ADDR + VAULT_TOKEN are set, pull env vars from Vault at startup.
# Otherwise, fall through to whatever env is already set (e.g. docker-compose env).

if [ -n "${VAULT_ADDR:-}" ] && [ -n "${VAULT_TOKEN:-}" ]; then
  echo "[admin-panel] Loading env from Vault (${VAULT_ADDR})..."

  # Fetch JSON from Vault KV v2
  SECRETS=$(wget -qO- \
    --header "X-Vault-Token: ${VAULT_TOKEN}" \
    "${VAULT_ADDR}/v1/secret/data/rplus/admin-panel" 2>/dev/null || true)

  if [ -n "$SECRETS" ]; then
    # Parse and export each key=value from .data.data
    # Uses only busybox tools (no jq in Alpine by default)
    for key in NEXT_PUBLIC_API_URL NEXT_PUBLIC_RPLUS_API_URL NEXT_PUBLIC_APP_URL API_URL RPLUS_API_URL; do
      val=$(echo "$SECRETS" | sed -n "s/.*\"${key}\":\"\([^\"]*\)\".*/\1/p")
      if [ -n "$val" ]; then
        export "$key=$val"
        echo "  ✓ ${key}"
      fi
    done
    echo "[admin-panel] Vault env loaded."
  else
    echo "[admin-panel] WARNING: Could not read Vault. Using existing env."
  fi
else
  echo "[admin-panel] No VAULT_ADDR/VAULT_TOKEN — using env from docker-compose."
fi

# Hand off to the main process
exec "$@"
