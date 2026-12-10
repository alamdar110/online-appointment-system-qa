#!/usr/bin/env node
// MCP server #2 - Automation Agent
// Tool: scaffold_test(testCase, pageObjects?) -> draft NUnit test method that reuses the existing page objects.
//
// Deterministic: it reads the page-object classes from tests/OAS.E2E/Pages (or uses the ones passed in),
// maps each step to the best-matching member by keyword overlap and emits a compilable-looking draft with
// TODO markers wherever it could not map a step. A human finishes and reviews the draft.
import fs from 'node:fs';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ROOT, TestCaseSchema, asText, camelWords } from './lib/common.js';

const PAGES_DIR = path.join(ROOT, 'tests', 'OAS.E2E', 'Pages');

// page class -> keywords that hint a test case uses it
const PAGE_HINTS = {
  LoginPage: ['sign in', 'log in', 'login', 'password'],
  RegisterPage: ['register', 'create account', 'registration'],
  SearchPage: ['search', 'specialty', 'find a provider'],
  SlotPickerPage: ['slot', 'slots', 'available'],
  BookingConfirmationPage: ['confirm', 'book', 'booking', 'reason'],
  MyAppointmentsPage: ['my appointments', 'cancel', 'cancellation'],
  AdminDashboardPage: ['admin', 'dashboard', 'filter'],
  ProviderSchedulePage: ['schedule', 'provider schedule', 'add slot', 'availability'],
};

export function loadPageObjects(dir = PAGES_DIR) {
  const result = {};
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    if (!f.endsWith('.cs')) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const cls = /public class (\w+)/.exec(src)?.[1];
    if (!cls) continue;
    const members = [];
    for (const m of src.matchAll(/public\s+(ILocator|Task(?:<[^>]+>)?)\s+(\w+)\s*(\([^)]*\))?/g)) {
      members.push({ kind: m[1] === 'ILocator' ? 'locator' : 'action', name: m[2], params: m[3] ?? '' });
    }
    result[cls] = members;
  }
  return result;
}

const varName = (cls) => cls.replace(/Page$/, '').replace(/^./, (c) => c.toLowerCase());

function pickPages(tc, pages) {
  const text = `${tc.scenario} ${tc.steps.join(' ')} ${tc.expected} ${tc.preconditions}`.toLowerCase();
  const picked = Object.keys(pages).filter((p) => (PAGE_HINTS[p] ?? []).some((h) => text.includes(h)));
  return picked.length ? picked : ['LoginPage'];
}

function bestMember(step, pageNames, pages) {
  const stepWords = new Set(camelWords(step));
  let best = null;
  for (const p of pageNames) {
    for (const m of pages[p]) {
      const score = camelWords(m.name).filter((w) => stepWords.has(w)).length;
      if (score > 0 && (!best || score > best.score)) best = { page: p, member: m, score };
    }
  }
  return best;
}

function stepCode(step, pageNames, pages) {
  const lower = step.toLowerCase();
  // Generic framing steps need no page-object call (arrange is covered by the TODO(arrange) line above).
  if (/^(arrange|observe|verify)/.test(lower)) return [`// (no UI action - covered by arrange / assertion)`];
  const hit = bestMember(step, pageNames, pages);
  if (!hit) return [`// TODO: no page-object member matches this step`];
  const v = varName(hit.page);
  const { member } = hit;
  if (member.kind === 'action') {
    const args = member.params.replace(/[()]/g, '').split(',').filter(Boolean).map((a) => `/* ${a.trim()} */ default!`);
    return [`await ${v}.${member.name}(${args.join(', ')});`];
  }
  if (/^(press|click|choose|select|view|open)/.test(lower) && /(button|link|slot)/i.test(member.name))
    return [`await ${v}.${member.name}.ClickAsync();`];
  if (/^(enter|type|fill|set|leave)/.test(lower) && /(input|select|field)/i.test(member.name))
    return [`await ${v}.${member.name}.FillAsync("<TODO value>");`];
  return [`// TODO: unclear action for ${v}.${member.name}`];
}

export function scaffoldTest(testCase, pageObjects) {
  const pages = pageObjects && Object.keys(pageObjects).length ? pageObjects : loadPageObjects();
  const pageNames = pickPages(testCase, pages);
  const num = testCase.id.replace(/\D/g, '') || '00';
  const method = `TC${num}_${testCase.scenario.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8).map((w) => w[0].toUpperCase() + w.slice(1)).join('')}`;
  const notes = [];
  const unmapped = [];
  const lines = [];
  lines.push(`[Test, Property("TestCase", "${testCase.id}"), Property("Story", "${testCase.storyId}")]`);
  lines.push(`public async Task ${method}()`, '{');
  lines.push(`    // Scenario     : ${testCase.scenario}`, `    // Preconditions: ${testCase.preconditions}`, `    // Test data    : ${testCase.testData}`);
  lines.push('    // TODO(arrange): seed preconditions through Api (e.g. await Api.BookAsync(...)) and sign in with SignInAsync(...)');
  for (const p of pageNames) lines.push(`    var ${varName(p)} = new ${p}(Page);`);
  testCase.steps.forEach((s, i) => {
    lines.push(`    // Step ${i + 1}: ${s}`);
    const code = stepCode(s, pageNames, pages);
    if (code[0].startsWith('// TODO')) unmapped.push(s);
    code.forEach((c) => lines.push(`    ${c}`));
  });
  lines.push(`    // Expected: ${testCase.expected}`);
  const quoted = [...testCase.expected.matchAll(/(?<!\w)'([^']+)'(?!\w)/g)].map((m) => m[1]);
  const first = varName(pageNames[0]);
  if (quoted.length) {
    const isError = testCase.type === 'Negative';
    const loc = isError ? 'ErrorAlert' : 'StatusMessage';
    lines.push(`    await Expect(${first}.${loc}).ToContainTextAsync("${quoted[0].replace(/<[^>]+>/g, '').replace(/"/g, '\\"')}");`);
  } else {
    lines.push(`    // TODO(assert): add an Expect(...) assertion for the expected result`);
  }
  lines.push('}');
  if (unmapped.length) notes.push(`${unmapped.length} step(s) could not be mapped to a page-object member and need manual completion.`);
  if (testCase.execution === 'Manual') notes.push('Test case is marked Manual - scaffold provided for reference only; do not automate without review.');
  notes.push('Draft only: verify locators, add arranged data and run the test before committing.');
  return { methodName: method, className: 'GeneratedTests', usedPageObjects: pageNames, unmappedSteps: unmapped, notes, code: lines.join('\n') };
}

const server = new McpServer({ name: 'oas-automation-agent', version: '1.0.0' });

server.registerTool(
  'scaffold_test',
  {
    title: 'Scaffold an NUnit + Playwright test method',
    description:
      'Takes one test case (project schema) and the existing page objects (read from tests/OAS.E2E/Pages unless supplied) ' +
      'and returns a draft C# NUnit test method that uses those page objects with ARIA-based locators.',
    inputSchema: {
      testCase: TestCaseSchema.passthrough(),
      pageObjects: z.record(z.string(), z.array(z.object({ kind: z.enum(['locator', 'action']), name: z.string(), params: z.string().optional() }))).optional()
        .describe('Optional map of page class -> members. Defaults to parsing the Pages folder.'),
    },
    outputSchema: {
      methodName: z.string(), className: z.string(), usedPageObjects: z.array(z.string()),
      unmappedSteps: z.array(z.string()), notes: z.array(z.string()), code: z.string(),
    },
  },
  async ({ testCase, pageObjects }) => asText(scaffoldTest(testCase, pageObjects))
);

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  await server.connect(new StdioServerTransport());
}
export { server };
