#!/usr/bin/env bash
# Read-only check of the Jira credentials in .env.jira: auth, project and available issue types.
set -uo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env.jira; set +a
AUTH=$(printf '%s:%s' "$JIRA_EMAIL" "$JIRA_API_TOKEN" | base64 -w0)
code=$(curl -s -o /tmp/jira-me.json -w '%{http_code}' -H "Authorization: Basic $AUTH" "$JIRA_SITE/rest/api/2/myself")
echo "auth (GET /myself): HTTP $code"
python3 -c "import json;d=json.load(open('/tmp/jira-me.json'));print('user:', d.get('displayName'), d.get('errorMessages') or '')"
code=$(curl -s -o /tmp/jira-types.json -w '%{http_code}' -H "Authorization: Basic $AUTH" "$JIRA_SITE/rest/api/2/issue/createmeta/$JIRA_PROJECT_KEY/issuetypes")
echo "issue types for $JIRA_PROJECT_KEY: HTTP $code"
python3 -c "
import json
d=json.load(open('/tmp/jira-types.json'))
print([t['name'] for t in d.get('issueTypes', d.get('values', []))] or d)"
rm -f /tmp/jira-me.json /tmp/jira-types.json
