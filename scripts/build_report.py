#!/usr/bin/env python3
"""Builds the automated test report from the NUnit TRX files of both runs.

  docs/05-Automated-Test-Report.html   (self-contained, open in a browser)
  docs/05-Automated-Test-Report.md
No numbers are typed by hand: everything comes from reports/*/results.trx, docs/data/*.json.
"""
import html
import json
import os
import re
import xml.etree.ElementTree as ET
from collections import OrderedDict
from datetime import datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
NS = {'t': 'http://microsoft.com/schemas/VisualStudio/TeamTest/2010'}
RUNS = [('run-1-baseline', 'Run 1 - Baseline (original app)'), ('run-2-fault-injected', 'Run 2 - Fault injected (slot-conflict check removed)')]


def load(rel):
    return json.load(open(os.path.join(ROOT, rel), encoding='utf-8'))


def secs(d):
    h, m, s = d.split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)


def read_trx(run):
    root = ET.parse(os.path.join(ROOT, 'reports', run, 'results.trx')).getroot()
    res = {}
    for r in root.iterfind('.//t:UnitTestResult', NS):
        msg = r.find('.//t:ErrorInfo/t:Message', NS)
        res[r.get('testName')] = dict(outcome='Passed' if r.get('outcome') == 'Passed' else 'Failed', seconds=secs(r.get('duration')),
                                      message=(msg.text or '').strip() if msg is not None else '')
    start = root.find('.//t:Times', NS)
    return res, (start.get('start') if start is not None else '')


stories = load('docs/data/user-stories.json')
tcs = load('docs/data/test-cases.json')['testCases']
defects = load('docs/data/defects.json')['defects']
epics = OrderedDict((e['id'], e['name']) for e in stories['epics'])
defect_for = {}
for d in defects:
    for tc in d['linkedTestCaseIds']:
        defect_for.setdefault(tc, []).append(d['id'])
data = {run: read_trx(run) for run, _ in RUNS}


def summary(run):
    res = data[run][0]
    p = sum(r['outcome'] == 'Passed' for r in res.values())
    return dict(total=len(res), passed=p, failed=len(res) - p, rate=100.0 * p / len(res), seconds=sum(r['seconds'] for r in res.values()))


S = {run: summary(run) for run, _ in RUNS}
rows = []  # (epic, tc, method, r1, r2)
for t in tcs:
    m = t['automatedTest'].split('.')[-1]
    rows.append((t['epicId'], t, m, data[RUNS[0][0]][0].get(m), data[RUNS[1][0]][0].get(m)))
missing = [r[1]['id'] for r in rows if r[3] is None or r[4] is None]
assert not missing, f'test cases without a result in a TRX: {missing}'
fails = [r for r in rows if r[4]['outcome'] == 'Failed' or r[3]['outcome'] == 'Failed']
gen = datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')


def first_lines(msg, n=3):
    return ' / '.join([l.strip() for l in msg.splitlines() if l.strip()][:n])


# ----------------------------------------------------------------------------- HTML
def badge(o):
    return f'<span class="b {"p" if o == "Passed" else "f"}">{o}</span>'


h = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Automated Test Report - Online Appointment System</title><style>',
     'body{font-family:Segoe UI,Arial,sans-serif;margin:24px auto;max-width:1100px;color:#1c2733}h1{margin-bottom:0}.sub{color:#667;margin-top:4px}',
     '.cards{display:flex;gap:16px;flex-wrap:wrap;margin:20px 0}.card{flex:1;min-width:300px;border:1px solid #d0d7de;border-radius:8px;padding:14px 18px}',
     '.big{font-size:34px;font-weight:700}.ok{color:#1a7f37}.bad{color:#cf222e}',
     'table{border-collapse:collapse;width:100%;margin:8px 0 24px;font-size:14px}th,td{border:1px solid #d0d7de;padding:6px 9px;text-align:left;vertical-align:top}',
     'th{background:#f0f4f8}.b{padding:2px 8px;border-radius:10px;font-size:12px;font-weight:600}.p{background:#dafbe1;color:#1a7f37}.f{background:#ffebe9;color:#cf222e}',
     'h2{margin-top:32px;border-bottom:2px solid #d0d7de;padding-bottom:4px}code{background:#f3f4f6;padding:1px 4px;border-radius:4px}pre{background:#f6f8fa;padding:10px;overflow:auto;font-size:12px}',
     '</style></head><body>',
     '<h1>Automated Test Report</h1>', f'<p class="sub">Online Appointment System (MediBook) &middot; Playwright C# + NUnit &middot; generated {gen} from the TRX output of both runs</p>',
     '<div class="cards">']
for run, title in RUNS:
    s = S[run]
    h.append(f'<div class="card"><b>{html.escape(title)}</b><div class="big {"ok" if s["failed"] == 0 else "bad"}">{s["rate"]:.1f}%</div>'
             f'<div>{s["passed"]} passed &middot; {s["failed"]} failed &middot; {s["total"]} total &middot; {s["seconds"]:.0f}s test time</div>'
             f'<div><a href="../reports/{run}/report.html">HTML report</a> &middot; <a href="../reports/{run}/results.trx">TRX</a> &middot; <a href="../reports/{run}/console.log">console log</a></div></div>')
h.append('</div>')
h.append(f'<p>All <b>{len(tcs)}</b> designed test cases are automated (no manual testing). Epics covered: {len(epics)}; user stories: {len({t["storyId"] for t in tcs})}.</p>')

h.append('<h2>Results by epic</h2><table><tr><th>Epic</th><th>Tests</th><th>Run 1 passed</th><th>Run 2 passed</th></tr>')
for eid, ename in epics.items():
    er = [r for r in rows if r[0] == eid]
    h.append(f'<tr><td>{eid} {html.escape(ename)}</td><td>{len(er)}</td><td>{sum(r[3]["outcome"] == "Passed" for r in er)}/{len(er)}</td><td>{sum(r[4]["outcome"] == "Passed" for r in er)}/{len(er)}</td></tr>')
h.append('</table>')

h.append('<h2>All tests</h2><table><tr><th>TC</th><th>Story</th><th>Scenario</th><th>Type</th><th>Priority</th><th>Run 1</th><th>Run 2</th><th>Defect</th></tr>')
for eid, ename in epics.items():
    h.append(f'<tr><th colspan="8">{eid} {html.escape(ename)}</th></tr>')
    for _, t, m, r1, r2 in [r for r in rows if r[0] == eid]:
        h.append(f'<tr><td>{t["id"]}</td><td>{t["storyId"]}</td><td>{html.escape(t["scenario"])}<br><code>{m}</code></td><td>{t["type"]}</td><td>{t["priority"]}</td>'
                 f'<td>{badge(r1["outcome"])}</td><td>{badge(r2["outcome"])}</td><td>{", ".join(defect_for.get(t["id"], []))}</td></tr>')
h.append('</table>')

h.append('<h2>Failures</h2>')
if not fails:
    h.append('<p>No failures.</p>')
for _, t, m, r1, r2 in fails:
    h.append(f'<h3>{t["id"]} {html.escape(t["scenario"])} <small>({", ".join(defect_for.get(t["id"], [])) or "no defect"})</small></h3>'
             f'<p>Run 2 error: <code>{html.escape(first_lines(r2["message"]))}</code></p>'
             f'<p><a href="../reports/run-2-fault-injected/artifacts/{m}.png">failure screenshot</a> &middot; <a href="../reports/run-2-fault-injected/artifacts/{m}.trace.zip">Playwright trace</a></p>')
h.append('<h2>Defects</h2><table><tr><th>ID</th><th>Title</th><th>Severity</th><th>Priority</th><th>Linked test cases</th></tr>')
for d in defects:
    h.append(f'<tr><td>{d["id"]}</td><td>{html.escape(d["title"])}</td><td>{d["severity"]}</td><td>{d["priority"]}</td><td>{", ".join(d["linkedTestCaseIds"])}</td></tr>')
h.append('</table>')
h.append('<p class="sub">Run 2 deliberately removes the slot-conflict check from <code>Store.book()</code> (fault-injection/remove-slot-conflict-check.patch) to prove the suite detects regressions.</p></body></html>')
open(os.path.join(ROOT, 'docs', '05-Automated-Test-Report.html'), 'w', encoding='utf-8').write('\n'.join(h))

# ----------------------------------------------------------------------------- Markdown
md = ['# Automated Test Report', '', f'Generated {gen} from the TRX output of both runs. All {len(tcs)} test cases are automated.', '',
      '| Run | Passed | Failed | Total | Pass rate | HTML report | TRX |', '|---|---|---|---|---|---|---|']
for run, title in RUNS:
    s = S[run]
    md.append(f'| {title} | {s["passed"]} | {s["failed"]} | {s["total"]} | **{s["rate"]:.1f}%** | [report](../reports/{run}/report.html) | [trx](../reports/{run}/results.trx) |')
md += ['', '## Results by epic', '', '| Epic | Tests | Run 1 passed | Run 2 passed |', '|---|---|---|---|']
for eid, ename in epics.items():
    er = [r for r in rows if r[0] == eid]
    md.append(f'| {eid} {ename} | {len(er)} | {sum(r[3]["outcome"] == "Passed" for r in er)}/{len(er)} | {sum(r[4]["outcome"] == "Passed" for r in er)}/{len(er)} |')
md += ['', '## Failures', '']
for _, t, m, r1, r2 in fails:
    md.append(f'- **{t["id"]}** {t["scenario"]} - {", ".join(defect_for.get(t["id"], [])) or "no defect"}: `{first_lines(r2["message"])}`')
md += ['', '## Defects', '', '| ID | Title | Severity | Priority | Test cases |', '|---|---|---|---|---|']
for d in defects:
    md.append(f'| {d["id"]} | {d["title"]} | {d["severity"]} | {d["priority"]} | {", ".join(d["linkedTestCaseIds"])} |')
open(os.path.join(ROOT, 'docs', '05-Automated-Test-Report.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print('report:', {r: (S[r]['passed'], S[r]['total'], round(S[r]['rate'], 1)) for r, _ in RUNS})
