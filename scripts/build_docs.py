#!/usr/bin/env python3
"""Generate the QA deliverables from the JSON sources in docs/data.

  python3 scripts/build_docs.py stories     -> docs/01-User-Stories.docx
  python3 scripts/build_docs.py testcases   -> docs/02-Test-Cases.xlsx + docs/02-Test-Cases.md
  python3 scripts/build_docs.py rtm         -> docs/03-RTM.xlsx (Status / Defect ID blank)
  python3 scripts/build_docs.py rtm --final -> docs/03-RTM.xlsx with Status from TRX results + Defect IDs
  python3 scripts/build_docs.py defects     -> docs/04-Defect-Log.xlsx + docs/04-Defect-Log.md
"""
import json
import os
import sys
import xml.etree.ElementTree as ET
from collections import OrderedDict

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Pt, RGBColor
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DATA = os.path.join(ROOT, 'docs', 'data')
DOCS = os.path.join(ROOT, 'docs')


def load(name):
    with open(os.path.join(DATA, name), encoding='utf-8') as f:
        return json.load(f)


# --------------------------------------------------------------------------- Word: user stories
def shade(cell, hex_color):
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_color)
    tc_pr.append(shd)


def build_stories():
    data = load('user-stories.json')
    doc = Document()
    st = doc.styles['Normal']
    st.font.name = 'Calibri'
    st.font.size = Pt(10.5)

    doc.add_heading('Online Appointment System (MediBook)', 0)
    doc.add_paragraph('User Stories, Epics, Themes and Acceptance Criteria').runs[0].bold = True
    doc.add_paragraph('Advance Quality Assurance - Final Project  |  Version ' + data['version'])

    stories = [s for e in data['epics'] for s in e['stories']]
    doc.add_heading('1. Scope', 1)
    doc.add_paragraph(
        'MediBook is a minimal web application used as the system under test. It supports three roles '
        '(Patient, Provider, Admin): searching providers by specialty and date, viewing and booking open time '
        'slots, cancelling an appointment up to 2 hours before its start time, a provider schedule and an admin '
        'dashboard listing all appointments. Payment is out of scope.')
    doc.add_paragraph(
        f"This document contains {len(data['themes'])} themes, {len(data['epics'])} epics and {len(stories)} user stories. "
        'Acceptance criteria are written in Given / When / Then form and are the basis of the test design (02-Test-Cases.xlsx) '
        'and the Requirements Traceability Matrix (03-RTM.xlsx).')

    doc.add_heading('2. Hierarchy overview', 1)
    t = doc.add_table(rows=1, cols=4)
    t.style = 'Light Grid Accent 1'
    for i, h in enumerate(['Theme', 'Epic', 'User stories', 'Priority (MoSCoW)']):
        t.rows[0].cells[i].text = h
    themes = {th['id']: th for th in data['themes']}
    for e in data['epics']:
        r = t.add_row().cells
        r[0].text = f"{e['theme']} {themes[e['theme']]['name']}"
        r[1].text = f"{e['id']} {e['name']}"
        r[2].text = ', '.join(s['id'] for s in e['stories'])
        r[3].text = ', '.join(s['priority'] for s in e['stories'])

    doc.add_heading('3. Themes', 1)
    for th in data['themes']:
        p = doc.add_paragraph(style='List Bullet')
        p.add_run(f"{th['id']} {th['name']}: ").bold = True
        p.add_run(th['description'])

    doc.add_heading('4. Epics and user stories', 1)
    for e in data['epics']:
        doc.add_heading(f"{e['id']}  {e['name']}  ({e['theme']} {themes[e['theme']]['name']})", 2)
        doc.add_paragraph().add_run(e['description']).italic = True
        for s in e['stories']:
            doc.add_heading(f"{s['id']}  {s['title']}", 3)
            p = doc.add_paragraph()
            p.add_run('As a ').italic = True
            p.add_run(s['role']).bold = True
            p.add_run(', I want ').italic = True
            p.add_run(s['want'])
            p.add_run(', so that ').italic = True
            p.add_run(s['benefit'] + '.')
            doc.add_paragraph(f"Priority: {s['priority']}    Story points: {s['points']}")
            tbl = doc.add_table(rows=1, cols=4)
            tbl.style = 'Table Grid'
            tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
            for i, h in enumerate(['AC ID', 'Given', 'When', 'Then']):
                c = tbl.rows[0].cells[i]
                c.text = h
                c.paragraphs[0].runs[0].bold = True
                shade(c, 'D9E2F3')
            for ac in s['criteria']:
                r = tbl.add_row().cells
                r[0].text, r[1].text, r[2].text, r[3].text = ac['id'], ac['given'], ac['when'], ac['then']
            doc.add_paragraph()

    doc.add_heading('5. Definition of Done', 1)
    for item in ['All acceptance criteria have at least one linked test case in the RTM',
                 'Automated UI tests pass in the Dockerised Playwright suite',
                 'Manual test cases executed and recorded, or deferred with a reason',
                 'No open Critical or High severity defects against the story']:
        doc.add_paragraph(item, style='List Bullet')

    out = os.path.join(DOCS, '01-User-Stories.docx')
    doc.save(out)
    print(f'wrote {out} ({len(stories)} stories)')


# --------------------------------------------------------------------------- Excel helpers
HDR_FILL = PatternFill('solid', fgColor='1F4E78')
HDR_FONT = Font(color='FFFFFF', bold=True)
EPIC_FILL = PatternFill('solid', fgColor='DDEBF7')
THIN = Side(style='thin', color='BFBFBF')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
STATUS_FILL = {'Pass': 'C6EFCE', 'Fail': 'FFC7CE', 'Not Run': 'FFEB9C'}


def write_sheet(ws, headers, rows, widths, group_col=None):
    ws.append(headers)
    for c in ws[1]:
        c.fill, c.font, c.border = HDR_FILL, HDR_FONT, BORDER
        c.alignment = Alignment(wrap_text=True, vertical='center')
    for row in rows:
        if isinstance(row, tuple) and row and row[0] == '__group__':
            ws.append([row[1]])
            r = ws.max_row
            ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=len(headers))
            ws.cell(r, 1).fill, ws.cell(r, 1).font = EPIC_FILL, Font(bold=True)
            continue
        ws.append(row)
        for c in ws[ws.max_row]:
            c.alignment = Alignment(wrap_text=True, vertical='top')
            c.border = BORDER
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = 'A2'


# --------------------------------------------------------------------------- Test cases
def build_testcases():
    stories = load('user-stories.json')
    tcs = load('test-cases.json')['testCases']
    epics = OrderedDict((e['id'], e['name']) for e in stories['epics'])
    wb = Workbook()
    ws = wb.active
    ws.title = 'Test Cases'
    headers = ['Test Case ID', 'Related User Story ID', 'Scenario', 'Preconditions', 'Steps', 'Test Data',
               'Expected Result', 'Type', 'Priority', 'Execution']
    rows = []
    md = ['# Test Cases - Online Appointment System', '',
          load('test-cases.json')['notes'], '']
    for eid, ename in epics.items():
        rows.append(('__group__', f'{eid} {ename}'))
        md += [f'## {eid} {ename}', '',
               '| Test Case ID | Story | Scenario | Preconditions | Steps | Test Data | Expected Result | Type | Priority | Execution |',
               '|---|---|---|---|---|---|---|---|---|---|']
        for t in [t for t in tcs if t['epicId'] == eid]:
            steps = '\n'.join(f'{i}. {s}' for i, s in enumerate(t['steps'], 1))
            rows.append([t['id'], t['storyId'], t['scenario'], t['preconditions'], steps, t['testData'],
                         t['expected'], t['type'], t['priority'], t['execution']])
            md.append('| ' + ' | '.join(x.replace('|', '/').replace('\n', '<br>') for x in [
                t['id'], t['storyId'], t['scenario'], t['preconditions'], '<br>'.join(f'{i}. {s}' for i, s in enumerate(t['steps'], 1)),
                t['testData'], t['expected'], t['type'], t['priority'], t['execution']]) + ' |')
        md.append('')
    write_sheet(ws, headers, rows, [11, 11, 34, 30, 45, 30, 45, 10, 10, 11])

    # summary sheet
    s = wb.create_sheet('Summary')
    s.append(['Metric', 'Value'])
    for c in s[1]:
        c.fill, c.font = HDR_FILL, HDR_FONT
    from collections import Counter
    s.append(['Total test cases', len(tcs)])
    for k, v in sorted(Counter(t['type'] for t in tcs).items()):
        s.append([f'Type: {k}', v])
    for k, v in sorted(Counter(t['priority'] for t in tcs).items()):
        s.append([f'Priority: {k}', v])
    for k, v in sorted(Counter(t['execution'] for t in tcs).items()):
        s.append([f'Execution: {k}', v])
    s.column_dimensions['A'].width = 28
    wb.save(os.path.join(DOCS, '02-Test-Cases.xlsx'))
    with open(os.path.join(DOCS, '02-Test-Cases.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md))
    print(f'wrote docs/02-Test-Cases.xlsx and .md ({len(tcs)} test cases)')


# --------------------------------------------------------------------------- TRX parsing
def trx_outcomes(path):
    """Return {MethodName: 'Pass'|'Fail'|'Not Run'} from an NUnit TRX file."""
    if not path or not os.path.exists(path):
        return {}
    ns = {'t': 'http://microsoft.com/schemas/VisualStudio/TeamTest/2010'}
    root = ET.parse(path).getroot()
    out = {}
    for r in root.iterfind('.//t:UnitTestResult', ns):
        name = r.get('testName').split('.')[-1]
        outcome = r.get('outcome')
        out[name] = {'Passed': 'Pass', 'Failed': 'Fail'}.get(outcome, 'Not Run')
    return out


# --------------------------------------------------------------------------- RTM
def build_rtm(final=False):
    stories = load('user-stories.json')
    tcs = load('test-cases.json')['testCases']
    run1 = trx_outcomes(os.path.join(ROOT, 'reports', 'run-1-baseline', 'results.trx')) if final else {}
    run2 = trx_outcomes(os.path.join(ROOT, 'reports', 'run-2-fault-injected', 'results.trx')) if final else {}
    defects = load('defects.json')['defects'] if final and os.path.exists(os.path.join(DATA, 'defects.json')) else []
    defect_by_tc = {}
    for d in defects:
        for tc in d['linkedTestCaseIds']:
            defect_by_tc.setdefault(tc, []).append(d['id'])

    wb = Workbook()
    ws = wb.active
    ws.title = 'RTM'
    headers = ['Theme', 'Epic', 'User Story ID', 'User Story', 'Acceptance Criteria', 'Test Case ID', 'Test Scenario',
               'Type', 'Priority', 'Automated (Yes/No)', 'Automated Test']
    if final:
        headers += ['Baseline Run (Run 1)']
    headers += ['Status', 'Defect ID']
    rows = []
    for e in stories['epics']:
        rows.append(('__group__', f"{e['id']} {e['name']}"))
        for s in e['stories']:
            linked = [t for t in tcs if t['storyId'] == s['id']]
            acs = ', '.join(a['id'] for a in s['criteria'])
            for t in linked:
                method = t['automatedTest'].split('.')[-1] if t['automatedTest'] else ''
                status, base = '', ''
                if final:
                    if t['execution'] == 'Manual':
                        status = base = 'Not Run'
                    else:
                        base = run1.get(method, 'Not Run')
                        status = run2.get(method, 'Not Run')
                row = [e['theme'], e['id'], s['id'], s['title'], acs, t['id'], t['scenario'], t['type'], t['priority'],
                       'Yes' if t['execution'] == 'Automated' else 'No', t['automatedTest'] or '(manual)']
                if final:
                    row.append(base)
                row += [status, ', '.join(defect_by_tc.get(t['id'], []))]
                rows.append(row)
    widths = [8, 8, 10, 30, 22, 10, 40, 9, 9, 11, 48] + ([12] if final else []) + [10, 12]
    write_sheet(ws, headers, rows, widths)
    if final:
        for row in ws.iter_rows(min_row=2):
            for c in row:
                if isinstance(c.value, str) and c.value in STATUS_FILL and c.column >= len(headers) - 2:
                    c.fill = PatternFill('solid', fgColor=STATUS_FILL[c.value])

    # coverage per story
    cov = wb.create_sheet('Story Coverage')
    cov_rows = []
    for e in stories['epics']:
        for s in e['stories']:
            linked = [t for t in tcs if t['storyId'] == s['id']]
            auto = [t for t in linked if t['execution'] == 'Automated']
            row = [s['id'], s['title'], e['id'], len(linked), len(auto), len(linked) - len(auto),
                   ', '.join(t['id'] for t in linked)]
            if final:
                fails = [t['id'] for t in auto if run2.get(t['automatedTest'].split('.')[-1]) == 'Fail']
                row += ['Fail' if fails else 'Pass' if auto else 'Not Run',
                        ', '.join(sorted({d for t in linked for d in defect_by_tc.get(t['id'], [])}))]
            cov_rows.append(row)
    ch = ['User Story ID', 'Title', 'Epic', '# Test Cases', '# Automated', '# Manual', 'Test Case IDs']
    if final:
        ch += ['Story Status', 'Defect IDs']
    write_sheet(cov, ch, cov_rows, [12, 34, 8, 12, 12, 10, 30, 12, 14])
    wb.save(os.path.join(DOCS, '03-RTM.xlsx'))

    # markdown mirror
    md = ['# Requirements Traceability Matrix', '',
          f"Generated {'after execution (final)' if final else 'before execution - Status and Defect ID intentionally blank'}.", '',
          '| ' + ' | '.join(headers) + ' |', '|' + '---|' * len(headers)]
    for r in rows:
        if isinstance(r, tuple):
            md.append(f'| **{r[1]}** |' + ' |' * (len(headers) - 1))
        else:
            md.append('| ' + ' | '.join(str(x) for x in r) + ' |')
    with open(os.path.join(DOCS, '03-RTM.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md) + '\n')
    print(f"wrote docs/03-RTM.xlsx and .md (final={final}, rows={sum(1 for r in rows if not isinstance(r, tuple))})")


# --------------------------------------------------------------------------- Defect log
def build_defects():
    d = load('defects.json')
    wb = Workbook()
    ws = wb.active
    ws.title = 'Defect Log'
    headers = ['Defect ID', 'Title', 'Description', 'Steps to Reproduce', 'Expected', 'Actual', 'Severity', 'Priority',
               'Status', 'Linked Test Case ID', 'Environment', 'Evidence', 'Review notes (agent draft -> final)']
    rows = []
    md = ['# Defect Log', '', d.get('context', ''), '']
    for x in d['defects']:
        steps = '\n'.join(f'{i}. {s}' for i, s in enumerate(x['stepsToReproduce'], 1))
        rows.append([x['id'], x['title'], x['description'], steps, x['expected'], x['actual'], x['severity'], x['priority'],
                     x['status'], ', '.join(x['linkedTestCaseIds']), x['environment'], '\n'.join(x['evidence']), x.get('reviewNotes', '')])
        md += [f"## {x['id']} - {x['title']}", '',
               '| Field | Value |', '|---|---|',
               f"| Severity / Priority | {x['severity']} / {x['priority']} |",
               f"| Status | {x['status']} |",
               f"| Linked Test Case ID | {', '.join(x['linkedTestCaseIds'])} |",
               f"| Environment | {x['environment']} |", '',
               '**Description**', '', x['description'], '',
               '**Steps to Reproduce**', ''] + [f'{i}. {s}' for i, s in enumerate(x['stepsToReproduce'], 1)] + [
               '', f"**Expected:** {x['expected']}", '', f"**Actual:** {x['actual']}", '',
               '**Evidence**', ''] + [f'- `{e}`' for e in x['evidence']] + ['', f"**Review notes:** {x.get('reviewNotes', '')}", '']
    write_sheet(ws, headers, rows, [10, 34, 45, 45, 35, 35, 10, 9, 9, 12, 28, 40, 45])
    wb.save(os.path.join(DOCS, '04-Defect-Log.xlsx'))
    with open(os.path.join(DOCS, '04-Defect-Log.md'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(md))
    print(f"wrote docs/04-Defect-Log.xlsx and .md ({len(d['defects'])} defects)")


# --------------------------------------------------------------------------- Jira import
def build_jira():
    """CSV for Jira's external CSV importer (Issue Id / Parent Id hierarchy) + JSON payload for the Atlassian MCP."""
    import csv
    data = load('user-stories.json')
    themes = {t['id']: t['name'] for t in data['themes']}
    prio = {'Must': 'High', 'Should': 'Medium', 'Could': 'Low'}
    rows, payload = [], []
    n = 0
    for e in data['epics']:
        n += 1
        eid = n
        edesc = f"{e['description']}\n\nTheme: {e['theme']} {themes[e['theme']]}"
        rows.append([eid, '', 'Epic', f"{e['id']} {e['name']}", edesc, 'Medium', f"{e['theme']} {e['id']}", ''])
        pe = {'key': e['id'], 'issueType': 'Epic', 'summary': f"{e['id']} {e['name']}", 'description': edesc, 'stories': []}
        for s in e['stories']:
            n += 1
            ac = '\n'.join(f"*{a['id']}*\nGiven {a['given']}\nWhen {a['when']}\nThen {a['then']}\n" for a in s['criteria'])
            desc = f"As a {s['role']}, I want {s['want']}, so that {s['benefit']}.\n\nPriority (MoSCoW): {s['priority']}\n\nAcceptance Criteria:\n{ac}"
            rows.append([n, eid, 'Story', f"{s['id']} {s['title']}", desc, prio[s['priority']], f"{e['theme']} {e['id']} {s['id']}", s['points']])
            pe['stories'].append({'key': s['id'], 'issueType': 'Story', 'summary': f"{s['id']} {s['title']}", 'description': desc,
                                  'priority': prio[s['priority']], 'labels': [e['id'], s['id']], 'storyPoints': s['points']})
        payload.append(pe)
    with open(os.path.join(DOCS, '06-Jira-Import.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f)
        w.writerow(['Issue Id', 'Parent Id', 'Issue Type', 'Summary', 'Description', 'Priority', 'Labels', 'Story Points'])
        w.writerows(rows)
    with open(os.path.join(DATA, 'jira-payload.json'), 'w', encoding='utf-8') as f:
        json.dump({'epics': payload}, f, indent=2)
    print(f"wrote docs/06-Jira-Import.csv and docs/data/jira-payload.json ({len(payload)} epics, {n - len(payload)} stories)")


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd == 'jira':
        build_jira()
    if cmd in ('stories', 'all'):
        build_stories()
    if cmd in ('testcases', 'all'):
        build_testcases()
    if cmd in ('rtm', 'all'):
        build_rtm(final='--final' in sys.argv)
    if cmd == 'defects':
        build_defects()
