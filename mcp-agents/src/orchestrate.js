#!/usr/bin/env node
// Orchestrator: an MCP *client* that starts the three agent servers over stdio and chains them.
//
//   user stories --[generate_test_cases]--> test cases --[scaffold_test]--> NUnit drafts
//   failed TRX results --[analyze_failure]--> defect drafts
//
//   node src/orchestrate.js design                       # agent 1 -> reports/agents/01-generated-test-cases.json
//   node src/orchestrate.js scaffold                     # agent 1 output -> agent 2 -> reports/agents/02-scaffolds/*.cs.txt
//   node src/orchestrate.js analyze <results.trx>        # agent 3 -> reports/agents/03-defect-drafts.json
//   node src/orchestrate.js all [results.trx]            # everything in order
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ROOT, readJson } from './lib/common.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'reports', 'agents');

async function connect(serverFile) {
  const client = new Client({ name: 'oas-orchestrator', version: '1.0.0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(HERE, serverFile)], stderr: 'inherit' }));
  return client;
}
const call = async (client, name, args) => {
  const res = await client.callTool({ name, arguments: args });
  if (res.isError) throw new Error(`${name} failed: ${res.content?.[0]?.text}`);
  return res.structuredContent ?? JSON.parse(res.content[0].text);
};
const write = (rel, data) => {
  const p = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data, null, 2));
  return path.relative(ROOT, p);
};

// ---- Agent 1: user stories -> test cases ------------------------------------------------------
export async function runDesign() {
  const stories = readJson('docs/data/user-stories.json');
  const userStories = stories.epics.flatMap((e) => e.stories.map((s) => ({ ...s, epicId: e.id })));
  const client = await connect('test-design-server.js');
  try {
    const result = await call(client, 'generate_test_cases', { userStories });
    const file = write('01-generated-test-cases.json', result);
    const by = (k) => result.testCases.reduce((a, t) => ((a[t[k]] = (a[t[k]] ?? 0) + 1), a), {});
    console.log(`[agent 1] generate_test_cases: ${userStories.length} stories -> ${result.count} draft test cases`, by('type'), `-> ${file}`);
    return result;
  } finally { await client.close(); }
}

// ---- Agent 2: test cases -> NUnit scaffolds (consumes agent 1 output) -------------------------
export async function runScaffold(design) {
  design ??= JSON.parse(fs.readFileSync(path.join(OUT, '01-generated-test-cases.json'), 'utf8'));
  const client = await connect('automation-server.js');
  try {
    const drafts = [];
    for (const tc of design.testCases.filter((t) => t.execution !== 'Manual')) {
      drafts.push({ tc: tc.id, ...(await call(client, 'scaffold_test', { testCase: tc })) });
    }
    const body = drafts.map((d) => `// ${d.tc}  pages: ${d.usedPageObjects.join(', ')}  unmapped steps: ${d.unmappedSteps.length}\n${d.code}`).join('\n\n');
    const file = write('02-scaffolds/GeneratedTests.cs.txt', `// AGENT DRAFTS - not compiled. Review, complete the TODOs and move into tests/OAS.E2E/Tests.\n\n${body}\n`);
    write('02-scaffolds/summary.json', drafts.map(({ code, ...rest }) => rest));
    const withTodos = drafts.filter((d) => d.unmappedSteps.length).length;
    console.log(`[agent 2] scaffold_test: ${drafts.length} NUnit method drafts (${withTodos} need manual TODO completion) -> ${file}`);
    return drafts;
  } finally { await client.close(); }
}

// ---- TRX parsing -----------------------------------------------------------------------------
const unxml = (s = '') => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
export function parseTrxFailures(trxPath) {
  const xml = fs.readFileSync(trxPath, 'utf8');
  const failures = [];
  // Passed results are self-closing (<UnitTestResult ... />); failed ones carry <Output>/<ErrorInfo> children.
  for (const m of xml.matchAll(/<UnitTestResult\b([^>]*?)(?:\/>|>([\s\S]*?)<\/UnitTestResult>)/g)) {
    const attrs = m[1];
    if (!/outcome="Failed"/.test(attrs) || m[2] === undefined) continue;
    const tag = (t) => unxml(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`).exec(m[2])?.[1] ?? '');
    const stdout = tag('StdOut');
    failures.push({
      testName: /testName="([^"]+)"/.exec(attrs)[1],
      errorMessage: tag('Message'),
      stackTrace: tag('StackTrace'),
      consoleOutput: stdout,
      screenshotPath: /SCREENSHOT: (\S+)/.exec(stdout)?.[1]?.replace(/^\/work\//, ''),
      tracePath: /TRACE: (\S+)/.exec(stdout)?.[1]?.replace(/^\/work\//, ''),
    });
  }
  return failures;
}

// ---- Agent 3: failed results -> defect drafts ------------------------------------------------
export async function runAnalyze(trxPath) {
  const failures = parseTrxFailures(trxPath);
  const client = await connect('defect-analysis-server.js');
  try {
    const drafts = [];
    for (const f of failures) drafts.push(await call(client, 'analyze_failure', f));
    const file = write('03-defect-drafts.json', { sourceTrx: path.relative(ROOT, trxPath), count: drafts.length, defects: drafts });
    console.log(`[agent 3] analyze_failure: ${failures.length} failed test(s) -> ${drafts.length} defect draft(s) -> ${file}`);
    return drafts;
  } finally { await client.close(); }
}

async function main() {
  const [cmd = 'all', arg] = process.argv.slice(2);
  if (cmd === 'design') await runDesign();
  else if (cmd === 'scaffold') await runScaffold();
  else if (cmd === 'analyze') await runAnalyze(path.resolve(ROOT, arg ?? ''));
  else if (cmd === 'all') {
    const design = await runDesign();
    await runScaffold(design);
    if (arg) await runAnalyze(path.resolve(ROOT, arg));
  } else { console.error('usage: orchestrate.js design | scaffold | analyze <trx> | all [trx]'); process.exit(2); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) await main();
