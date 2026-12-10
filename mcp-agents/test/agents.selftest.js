// Self-test: starts each MCP server over stdio, lists its tools and calls the tool once.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
async function open(file) {
  const c = new Client({ name: 'selftest', version: '1.0.0' });
  await c.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(SRC, file)], stderr: 'inherit' }));
  return c;
}
const run = async (name, fn) => { try { await fn(); console.log(`ok   - ${name}`); } catch (e) { console.error(`FAIL - ${name}\n${e.stack}`); process.exitCode = 1; } };

await run('test-design: lists generate_test_cases and returns Phase 3 schema', async () => {
  const c = await open('test-design-server.js');
  assert.deepEqual((await c.listTools()).tools.map((t) => t.name), ['generate_test_cases']);
  const r = await c.callTool({ name: 'generate_test_cases', arguments: { userStories: [{ id: 'US-99', title: 'Reason', priority: 'Could', criteria: [
    { id: 'AC-99.1', given: 'I am confirming a booking', when: 'I enter a reason longer than 200 characters', then: "I see 'Reason must be 200 characters or fewer' and nothing is booked" }] }] } });
  const tcs = r.structuredContent.testCases;
  assert.ok(tcs.length >= 3, 'AC + two boundary cases expected');
  assert.equal(tcs[0].type, 'Negative');
  for (const k of ['id', 'storyId', 'scenario', 'preconditions', 'steps', 'testData', 'expected', 'type', 'priority']) assert.ok(k in tcs[0], k);
  assert.ok(tcs.some((t) => t.type === 'Edge' && /201|200/.test(t.testData)));
  await c.close();
});

await run('automation: scaffold_test returns an NUnit method using page objects', async () => {
  const c = await open('automation-server.js');
  assert.deepEqual((await c.listTools()).tools.map((t) => t.name), ['scaffold_test']);
  const r = await c.callTool({ name: 'scaffold_test', arguments: { testCase: {
    id: 'TC-02', storyId: 'US-01', scenario: 'Sign in is rejected with a wrong password', preconditions: 'Patient exists',
    steps: ['Open /login', 'Enter a valid email and a wrong password', 'Press Sign in'], testData: 'x', expected: "Error 'Invalid email or password' is shown", type: 'Negative', priority: 'High' } } });
  const { code, usedPageObjects } = r.structuredContent;
  assert.ok(usedPageObjects.includes('LoginPage'));
  assert.match(code, /\[Test, Property\("TestCase", "TC-02"\)/);
  assert.match(code, /new LoginPage\(Page\)/);
  assert.match(code, /SignInButton\.ClickAsync/);
  assert.match(code, /ToContainTextAsync\("Invalid email or password"\)/);
  await c.close();
});

await run('defect-analysis: analyze_failure drafts a defect in Phase 8 schema', async () => {
  const c = await open('defect-analysis-server.js');
  assert.deepEqual((await c.listTools()).tools.map((t) => t.name), ['analyze_failure']);
  const r = await c.callTool({ name: 'analyze_failure', arguments: { testName: 'TC22_ConcurrentBookingOfSameSlotRejected',
    errorMessage: 'Expected: 1\n  But was:  2\nslot must hold exactly one active appointment', stackTrace: 'at OAS.E2E.Tests.BookingTests.TC22() in /work/tests/OAS.E2E/Tests/BookingTests.cs:line 52',
    screenshotPath: 'reports/x/TC22.png' } });
  const d = r.structuredContent;
  assert.equal(d.linkedTestCaseIds[0], 'TC-22');
  assert.equal(d.severity, 'Critical');
  assert.equal(d.status, 'New');
  assert.ok(d.stepsToReproduce.length >= 3);
  assert.ok(d.evidence.some((e) => e.includes('BookingTests.cs:52')));
  await c.close();
});

await run('orchestrator: agent 1 output feeds agent 2', async () => {
  const { runDesign, runScaffold } = await import('../src/orchestrate.js');
  const design = await runDesign();
  const drafts = await runScaffold(design);
  assert.ok(design.count >= 40, `expected >=40 drafts, got ${design.count}`);
  assert.ok(drafts.length > 0 && drafts.every((d) => d.code.includes('public async Task')));
});
