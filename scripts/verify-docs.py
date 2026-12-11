#!/usr/bin/env python3
"""Sanity-check the generated deliverables (counts, single living RTM with Run 1 / Run 2 columns, every test case mapped to a story)."""
import os
from docx import Document
from openpyxl import load_workbook

D = os.path.join(os.path.dirname(__file__), '..', 'docs')
doc = Document(os.path.join(D, '01-User-Stories.docx'))
h = [p.text for p in doc.paragraphs if p.style.name.startswith('Heading')]
stories = [x for x in h if x.startswith('US-')]
epics = [x for x in h if x.startswith('EP-')]
acs = sum(len(t.rows) - 1 for t in doc.tables[1:])
print(f'docx: {len(epics)} epics, {len(stories)} stories, {acs} acceptance criteria, {len(doc.tables)} tables')
assert len(stories) == 20 and len(epics) == 8

tc = load_workbook(os.path.join(D, '02-Test-Cases.xlsx'))['Test Cases']
rows = [r for r in tc.iter_rows(min_row=2, values_only=True) if r[0] and str(r[0]).startswith('TC-')]
print('test cases:', len(rows), '| header:', [c.value for c in tc[1]])
assert 25 <= len(rows) <= 40

def rtm(name):
    ws = load_workbook(os.path.join(D, name))['RTM']
    hdr = [c.value for c in ws[1]]
    data = [dict(zip(hdr, r)) for r in ws.iter_rows(min_row=2, values_only=True) if r[5] and str(r[5]).startswith('TC-')]
    return hdr, data

hdr, fin = rtm('03-RTM.xlsx')
assert 'Status' not in hdr and 'Baseline Run (Run 1)' in hdr and 'Fault-injected Run (Run 2)' in hdr, hdr
assert all(r['Baseline Run (Run 1)'] and r['Fault-injected Run (Run 2)'] for r in fin)
assert all(r['User Story ID'] and str(r['User Story ID']).startswith('US-') for r in fin), 'every test case must map to a story'
assert len({r['Test Case ID'] for r in fin}) == len(fin) == len(rows), 'RTM must contain every test case exactly once'
story_ids = {r['User Story ID'] for r in fin}
by = {r['Test Case ID']: r for r in fin}
for tcid in ('TC-22', 'TC-23'):
    assert by[tcid]['Baseline Run (Run 1)'] == 'Pass' and by[tcid]['Fault-injected Run (Run 2)'] == 'Fail', by[tcid]
assert by['TC-22']['Defect ID'] == 'DEF-001' and by['TC-23']['Defect ID'] == 'DEF-001, DEF-002', (by['TC-22']['Defect ID'], by['TC-23']['Defect ID'])
for col in ('Baseline Run (Run 1)', 'Fault-injected Run (Run 2)'):
    print(col + ':', {s: sum(1 for r in fin if r[col] == s) for s in {r[col] for r in fin}})
print('RTM:', len(fin), 'test cases mapped to', len(story_ids), 'stories | with defects:', [(r['Test Case ID'], r['Defect ID']) for r in fin if r['Defect ID']])
assert len(story_ids) == 20, 'every story must be traced'
print('OK')
