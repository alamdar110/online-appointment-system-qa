#!/usr/bin/env python3
"""Create the epics and user stories in Jira Cloud using an API token (REST API v2, stdlib only).

Credentials come from environment variables or a gitignored file `.env.jira` in the repo root:
    JIRA_SITE=https://your-site.atlassian.net
    JIRA_EMAIL=you@example.com
    JIRA_API_TOKEN=...            (https://id.atlassian.com/manage-profile/security/api-tokens)
    JIRA_PROJECT_KEY=OAS

    python3 scripts/jira_create.py --dry-run     # prints what would be created, no network calls
    python3 scripts/jira_create.py               # creates epics, then stories under them (skips ones that already exist)
"""
import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DRY = '--dry-run' in sys.argv


def load_env():
    p = os.path.join(ROOT, '.env.jira')
    if os.path.exists(p):
        for line in open(p, encoding='utf-8'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


load_env()
payload = json.load(open(os.path.join(ROOT, 'docs', 'data', 'jira-payload.json'), encoding='utf-8'))
if not DRY:
    missing = [k for k in ('JIRA_SITE', 'JIRA_EMAIL', 'JIRA_API_TOKEN', 'JIRA_PROJECT_KEY') if not os.environ.get(k)]
    if missing:
        sys.exit(f'Missing settings: {", ".join(missing)} (see header of this script / .env.jira.example)')
    SITE = os.environ['JIRA_SITE'].rstrip('/')
    PROJECT = os.environ['JIRA_PROJECT_KEY']
    AUTH = 'Basic ' + base64.b64encode(f"{os.environ['JIRA_EMAIL']}:{os.environ['JIRA_API_TOKEN']}".encode()).decode()


def call(method, path, body=None):
    req = urllib.request.Request(SITE + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': AUTH, 'Accept': 'application/json', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'{}')


def find_existing(summary):
    jql = f'project = "{PROJECT}" AND summary ~ "\\"{summary.split(" ")[0]}\\"" ORDER BY created DESC'
    st, res = call('GET', '/rest/api/2/search?' + urllib.parse.urlencode({'jql': jql, 'fields': 'summary', 'maxResults': 20}))
    for i in res.get('issues', []) if st == 200 else []:
        if i['fields']['summary'] == summary:
            return i['key']
    return None


def create(fields):
    st, res = call('POST', '/rest/api/2/issue', {'fields': fields})
    if st == 400 and 'priority' in json.dumps(res.get('errors', {})):  # project without a Priority field/scheme
        fields.pop('priority', None)
        st, res = call('POST', '/rest/api/2/issue', {'fields': fields})
    if st not in (200, 201):
        sys.exit(f'FAILED creating "{fields["summary"]}": HTTP {st} {json.dumps(res)[:500]}')
    return res['key']


created = {}
for epic in payload['epics']:
    if DRY:
        print(f"[dry-run] Epic   {epic['summary']}")
        for s in epic['stories']:
            print(f"[dry-run]   Story {s['summary']}  priority={s['priority']} points={s['storyPoints']}")
        continue
    key = find_existing(epic['summary'])
    if key:
        print(f'exists  {key}  {epic["summary"]}')
    else:
        key = create({'project': {'key': PROJECT}, 'issuetype': {'name': 'Epic'}, 'summary': epic['summary'], 'description': epic['description']})
        print(f'created {key}  {epic["summary"]}')
    created[epic['key']] = key
    for s in epic['stories']:
        skey = find_existing(s['summary'])
        if skey:
            print(f'exists    {skey}  {s["summary"]}')
            continue
        skey = create({'project': {'key': PROJECT}, 'issuetype': {'name': 'Story'}, 'summary': s['summary'],
                       'description': s['description'] + f"\nStory points (estimate): {s['storyPoints']}",
                       'priority': {'name': s['priority']}, 'labels': s['labels'], 'parent': {'key': key}})
        print(f'created   {skey}  {s["summary"]}')
if DRY:
    print(f"[dry-run] {len(payload['epics'])} epics, {sum(len(e['stories']) for e in payload['epics'])} stories - nothing sent")
