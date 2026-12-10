#!/usr/bin/env bash
# Read-only: lists KAN issues with their parent epic and writes docs/07-Jira-Issue-Map.md (no credentials stored).
set -uo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env.jira; set +a
AUTH=$(printf '%s:%s' "$JIRA_EMAIL" "$JIRA_API_TOKEN" | base64 -w0)
curl -s -H "Authorization: Basic $AUTH" -G "$JIRA_SITE/rest/api/3/search/jql" \
  --data-urlencode "jql=project = $JIRA_PROJECT_KEY ORDER BY key ASC" --data-urlencode "maxResults=100" \
  --data-urlencode "fields=summary,issuetype,parent,priority,labels" > /tmp/jira-all.json
SITE="$JIRA_SITE" python3 - <<'EOF'
import json, os
d = json.load(open('/tmp/jira-all.json'))
iss = d['issues']
site = os.environ['SITE']
epics = [i for i in iss if i['fields']['issuetype']['name'] == 'Epic']
stories = [i for i in iss if i['fields']['issuetype']['name'] == 'Story']
linked = [s for s in stories if s['fields'].get('parent')]
print(f'total={len(iss)} epics={len(epics)} stories={len(stories)} stories_with_parent_epic={len(linked)}')
lines = ['# Jira issue map (project KAN)', '', f'Site: {site}', '', '| Jira key | Type | Summary | Parent epic | Priority |', '|---|---|---|---|---|']
for i in iss:
    f = i['fields']
    lines.append(f"| [{i['key']}]({site}/browse/{i['key']}) | {f['issuetype']['name']} | {f['summary']} | {(f.get('parent') or {}).get('key', '')} | {(f.get('priority') or {}).get('name', '')} |")
open('docs/07-Jira-Issue-Map.md', 'w').write('\n'.join(lines) + '\n')
EOF
rm -f /tmp/jira-all.json
