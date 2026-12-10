#!/usr/bin/env python3
"""Move all issues of the project (stories first, then epics) to Done. Uses .env.jira like jira_create.py."""
import base64, json, os, sys, urllib.parse, urllib.request, urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
for line in open(os.path.join(ROOT, '.env.jira'), encoding='utf-8'):
    if '=' in line and not line.startswith('#'):
        k, v = line.strip().split('=', 1)
        os.environ.setdefault(k, v)
SITE, PROJECT = os.environ['JIRA_SITE'].rstrip('/'), os.environ['JIRA_PROJECT_KEY']
AUTH = 'Basic ' + base64.b64encode(f"{os.environ['JIRA_EMAIL']}:{os.environ['JIRA_API_TOKEN']}".encode()).decode()


def call(method, path, body=None):
    req = urllib.request.Request(SITE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': AUTH, 'Accept': 'application/json', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'{}')


st, res = call('GET', '/rest/api/3/search/jql?' + urllib.parse.urlencode({'jql': f'project = {PROJECT} ORDER BY key ASC', 'fields': 'issuetype,status', 'maxResults': 100}))
issues = res['issues']
issues.sort(key=lambda i: i['fields']['issuetype']['name'] == 'Epic')  # stories before epics
for i in issues:
    key, cur = i['key'], i['fields']['status']['name']
    if i['fields']['status']['statusCategory']['key'] == 'done':
        print(f'{key}: already {cur}'); continue
    _, t = call('GET', f'/rest/api/2/issue/{key}/transitions')
    done = next((x for x in t['transitions'] if x['to']['statusCategory']['key'] == 'done'), None)
    if not done:
        print(f'{key}: no transition to Done from {cur}'); continue
    s, r = call('POST', f'/rest/api/2/issue/{key}/transitions', {'transition': {'id': done['id']}})
    print(f'{key}: {cur} -> {done["to"]["name"]} (HTTP {s})')
