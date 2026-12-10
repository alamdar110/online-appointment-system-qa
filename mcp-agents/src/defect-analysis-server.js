#!/usr/bin/env node
// MCP server #3 - Defect-Analysis Agent
// Tool: analyze_failure(testName, errorMessage, stackTrace?, screenshotPath?, ...) -> draft defect report (Phase 8 schema).
//
// Deterministic: parses the NUnit / Playwright assertion output, looks up the linked test case for steps and
// priority, and drafts the defect. The draft is intentionally a first pass - a human reviews and corrects it.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { DefectSchema, readJson, asText } from './lib/common.js';

let draftSeq = 0;

function findTestCase(testName, testCaseId) {
  const all = readJson('docs/data/test-cases.json').testCases;
  const id = testCaseId ?? (/TC(\d{2})/.exec(testName)?.[1] ? `TC-${/TC(\d{2})/.exec(testName)[1]}` : undefined);
  return all.find((t) => t.id === id);
}

export function parseFailure(message = '', stack = '') {
  const clean = message.replace(/\r/g, '');
  const out = { expected: undefined, actual: undefined, kind: 'unknown', locator: undefined, firstLine: clean.split('\n')[0]?.trim() ?? '' };
  // Playwright .NET: "Assertion Failed\n  Expected: ... Received: ..."  /  "Locator expected to have text ..."
  const pw = /Expected(?: string| value)?:\s*(.+)\n[\s\S]*?(?:Received|Actual)(?: string| value)?:\s*(.+)/i.exec(clean);
  // NUnit: "Expected: X\n  But was:  Y"
  const nu = /Expected:\s*(.+)\n\s*But was:\s*(.+)/i.exec(clean);
  const m = pw ?? nu;
  if (m) { out.expected = m[1].trim(); out.actual = m[2].trim(); out.kind = nu && !pw ? 'nunit-assertion' : 'playwright-assertion'; }
  const loc = /Locator:\s*(.+)/i.exec(clean);
  if (loc) out.locator = loc[1].trim();
  if (/Timeout \d+ms exceeded|Test timeout/i.test(clean)) out.kind = out.kind === 'unknown' ? 'timeout' : out.kind;
  if (/Expected: (?:\d+)\s*\n.*But was/.test(clean)) out.kind = 'nunit-assertion';
  const frame = /in (\S+\.cs):line (\d+)/.exec(stack || clean);
  if (frame) out.location = `${frame[1].split(/[\\/]/).pop()}:${frame[2]}`;
  return out;
}

function severityFor(tc, parsed, text) {
  const byPriority = { Critical: 'Critical', High: 'Major', Medium: 'Minor', Low: 'Trivial' };
  let sev = byPriority[tc?.priority ?? 'Medium'];
  if (/(no longer available|already have an appointment|double|two appointments|exactly one|slot must hold)/i.test(text)) sev = 'Critical';
  return sev;
}
const priorityFromSeverity = { Critical: 'P1', Major: 'P2', Minor: 'P3', Trivial: 'P4' };

export function analyzeFailure(input) {
  const { testName, errorMessage = '', stackTrace = '', screenshotPath, tracePath, consoleOutput = '', environment } = input;
  const tc = findTestCase(testName, input.testCaseId);
  const parsed = parseFailure(errorMessage, stackTrace);
  const text = `${errorMessage} ${tc?.scenario ?? ''} ${tc?.expected ?? ''}`;
  const severity = severityFor(tc, parsed, text);
  const expected = tc?.expected ?? parsed.expected ?? 'Behaviour described by the linked acceptance criterion';
  const actual = parsed.actual
    ? `${parsed.actual}${parsed.expected ? ` (assertion expected: ${parsed.expected})` : ''}`
    : parsed.kind === 'timeout' ? 'Expected UI state never appeared within the timeout' : parsed.firstLine || 'Test failed (see evidence)';
  const evidence = [`Test: ${testName}`, parsed.location ? `Failing line: ${parsed.location}` : null, screenshotPath ? `Screenshot: ${screenshotPath}` : null,
    tracePath ? `Trace: ${tracePath}` : null].filter(Boolean);
  return DefectSchema.parse({
    id: `DEF-DRAFT-${String(++draftSeq).padStart(2, '0')}`,
    title: tc ? `${tc.scenario} - automated check failed` : `Automated test ${testName} failed`,
    description:
      `Automated test ${testName}${tc ? ` (${tc.id}, story ${tc.storyId})` : ''} failed. ` +
      `Failure type: ${parsed.kind}. ${parsed.firstLine ? `First line of output: "${parsed.firstLine}". ` : ''}` +
      (consoleOutput ? `Console output: ${consoleOutput.slice(0, 300)}` : ''),
    stepsToReproduce: tc ? tc.steps : ['Re-run the failing test and observe the failure'],
    expected,
    actual,
    severity,
    priority: priorityFromSeverity[severity],
    status: 'New',
    linkedTestCaseIds: tc ? [tc.id] : [],
    environment: environment ?? 'Dockerised Node/Express app, Chromium (Playwright 1.49), .NET 8 / NUnit 4',
    evidence,
    reviewNotes: 'AGENT DRAFT - not yet reviewed. Root cause and defect grouping must be confirmed by a tester.',
  });
}

const server = new McpServer({ name: 'oas-defect-analysis-agent', version: '1.0.0' });

server.registerTool(
  'analyze_failure',
  {
    title: 'Analyse a failed test and draft a defect report',
    description:
      'Takes the output of a failed automated test (error message, stack trace, screenshot/trace path) and returns a draft defect report ' +
      '(Defect ID, Title, Description, Steps to Reproduce, Expected vs Actual, Severity, Priority, Status, Linked Test Case ID). ' +
      'The linked test case is looked up from docs/data/test-cases.json by test name or testCaseId.',
    inputSchema: {
      testName: z.string(),
      errorMessage: z.string().optional(),
      stackTrace: z.string().optional(),
      screenshotPath: z.string().optional(),
      tracePath: z.string().optional(),
      consoleOutput: z.string().optional(),
      testCaseId: z.string().optional(),
      environment: z.string().optional(),
    },
    outputSchema: DefectSchema.shape,
  },
  async (args) => asText(analyzeFailure(args))
);

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  await server.connect(new StdioServerTransport());
}
export { server };
