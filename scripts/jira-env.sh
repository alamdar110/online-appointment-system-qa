#!/usr/bin/env bash
# Source this before starting Claude Code so the mcp-atlassian server in .mcp.json gets its settings
# from environment variables (no secrets live in .mcp.json):
#   source scripts/jira-env.sh && claude
# Reads the gitignored .env.jira; prints variable NAMES only.
_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
set -a; . "$_root/.env.jira"; set +a
export JIRA_URL="${JIRA_SITE%/}"
export JIRA_USERNAME="$JIRA_EMAIL"
echo "exported: JIRA_URL JIRA_USERNAME JIRA_API_TOKEN (values hidden)"
