#!/usr/bin/env python3
"""Sanity-check the generated deliverables (counts, no blank Status in final RTM, blank in pre-execution RTM)."""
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

hdr, pre = rtm('03-RTM-pre-execution.xlsx')
assert all(not r['Status'] and not r['Defect ID'] for r in pre), 'pre-execution RTM must have blank Status/Defect ID'
print('pre-execution RTM:', len(pre), 'rows, Status/Defect ID blank:', True)
hdr, fin = rtm('03-RTM.xlsx')
assert all(r['Status'] for r in fin)
story_ids = {r['User Story ID'] for r in fin}
print('final RTM:', len(fin), 'rows covering', len(story_ids), 'stories; statuses:',
      {s: sum(1 for r in fin if r['Status'] == s) for s in {r['Status'] for r in fin}},
      '| with defects:', [(r['Test Case ID'], r['Defect ID']) for r in fin if r['Defect ID']])
assert len(story_ids) == 20, 'every story must be traced'
print('OK')
