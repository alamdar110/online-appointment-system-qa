#!/usr/bin/env python3
"""Small Jira REST helper for the pipeline agents (fallback when the mcp-atlassian MCP server is not connected).
Credentials come from environment variables or the gitignored .env.jira; nothing secret is ever printed.

  jira_cli.py get KEY                      issue as JSON (summary, description, status, links, comments)
  jira_cli.py search "JQL"                 key | type | status | summary
  jira_cli.py linktypes                    available issue link types
  jira_cli.py create-bug --summary S --body-file F [--priority High] [--label L ...]
  jira_cli.py link BUGKEY STORYKEY [--type Relates]
  jira_cli.py comment KEY --body-file F

Write commands are deliberately narrow: only Bug issues are created, only existing issues get a comment/link,
and there is no edit or delete command.
"""
import argparse, base64, json, os, sys, urllib.error, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
envfile = os.path.join(ROOT, '.env.jira')
if os.path.exists(envfile):
    for line in open(envfile, encoding='utf-8'):
        if '=' in line and not line.startswith('#'):
            k, v = line.strip().split('=', 1)
            os.environ.setdefault(k, v)
SITE = (os.environ.get('JIRA_URL') or os.environ.get('JIRA_SITE', '')).rstrip('/')
USER = os.environ.get('JIRA_USERNAME') or os.environ.get('JIRA_EMAIL', '')
TOKEN = os.environ.get('JIRA_API_TOKEN', '')
PROJECT = os.environ.get('JIRA_PROJECT_KEY', 'KAN')
if not (SITE and USER and TOKEN):
    sys.exit('Missing JIRA_SITE/JIRA_EMAIL/JIRA_API_TOKEN (set them or fill .env.jira). Nothing was called.')
AUTH = 'Basic ' + base64.b64encode(f'{USER}:{TOKEN}'.encode()).decode()


def call(method, path, body=None):
    req = urllib.request.Request(SITE + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': AUTH, 'Accept': 'application/json', 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw or b'{}')
        except ValueError:
            return e.code, {'raw': raw[:300].decode('utf-8', 'replace')}


def need(status, data, ok=(200, 201, 204)):
    if status not in ok:
        sys.exit(f'Jira returned HTTP {status}: {json.dumps(data)[:400]}')
    return data


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    g = sub.add_parser('get'); g.add_argument('key')
    s = sub.add_parser('search'); s.add_argument('jql')
    sub.add_parser('linktypes')
    c = sub.add_parser('create-bug'); c.add_argument('--summary', required=True); c.add_argument('--body-file', required=True)
    c.add_argument('--priority', default='High'); c.add_argument('--label', action='append', default=[])
    l = sub.add_parser('link'); l.add_argument('bug'); l.add_argument('story'); l.add_argument('--type', default='Relates')
    m = sub.add_parser('comment'); m.add_argument('key'); m.add_argument('--body-file', required=True)
    a = ap.parse_args()

    if a.cmd == 'get':
        d = need(*call('GET', f'/rest/api/2/issue/{a.key}?fields=summary,description,status,priority,labels,issuetype,parent,issuelinks,comment,attachment,created,updated'))
        f = d['fields']
        print(json.dumps({
            'key': d['key'], 'summary': f['summary'], 'type': f['issuetype']['name'], 'status': f['status']['name'],
            'priority': (f.get('priority') or {}).get('name'), 'labels': f.get('labels'),
            'parent': (f.get('parent') or {}).get('key'), 'created': f.get('created'), 'updated': f.get('updated'),
            'description': f.get('description'),
            'issuelinks': [{'type': x['type']['name'], 'dir': 'out' if 'outwardIssue' in x else 'in',
                            'key': (x.get('outwardIssue') or x.get('inwardIssue'))['key'],
                            'summary': (x.get('outwardIssue') or x.get('inwardIssue'))['fields']['summary']} for x in f.get('issuelinks', [])],
            'comments': [{'author': x['author']['displayName'], 'created': x['created'], 'body': x['body']} for x in f['comment']['comments']],
            'attachments': [x['filename'] for x in f.get('attachment', [])]}, indent=2, ensure_ascii=False))
    elif a.cmd == 'search':
        d = need(*call('GET', '/rest/api/3/search/jql?' + urllib.parse.urlencode({'jql': a.jql, 'fields': 'summary,issuetype,status', 'maxResults': 50})))
        for i in d['issues']:
            print(f"{i['key']} | {i['fields']['issuetype']['name']} | {i['fields']['status']['name']} | {i['fields']['summary']}")
        print(f"({len(d['issues'])} match(es))")
    elif a.cmd == 'linktypes':
        d = need(*call('GET', '/rest/api/2/issueLinkType'))
        for t in d['issueLinkTypes']:
            print(f"{t['name']} | out: {t['outward']} | in: {t['inward']}")
    elif a.cmd == 'create-bug':
        body = open(a.body_file, encoding='utf-8').read()
        fields = {'project': {'key': PROJECT}, 'issuetype': {'name': 'Bug'}, 'summary': a.summary, 'description': body, 'labels': a.label}
        st, d = call('POST', '/rest/api/2/issue', {'fields': {**fields, 'priority': {'name': a.priority}}})
        if st == 400 and 'priority' in json.dumps(d):  # team-managed projects may not expose priority on Bug
            st, d = call('POST', '/rest/api/2/issue', {'fields': fields})
        d = need(st, d)
        print(d['key'])
    elif a.cmd == 'link':
        need(*call('POST', '/rest/api/2/issueLink', {'type': {'name': a.type}, 'inwardIssue': {'key': a.bug}, 'outwardIssue': {'key': a.story}}))
        print(f'linked {a.bug} -> {a.story} ({a.type})')
    elif a.cmd == 'comment':
        d = need(*call('POST', f'/rest/api/2/issue/{a.key}/comment', {'body': open(a.body_file, encoding='utf-8').read()}))
        print('comment id', d['id'])


if __name__ == '__main__':
    main()
