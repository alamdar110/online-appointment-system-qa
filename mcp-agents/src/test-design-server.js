#!/usr/bin/env node
// MCP server #1 - Test-Design Agent
// Tool: generate_test_cases(userStories) -> test cases in the Phase 3 schema.
//
// This agent is deterministic and rule-based (no LLM call), so it runs offline and is reproducible.
// Heuristics: one case per acceptance criterion, type inferred from wording, plus an extra boundary
// case whenever a numeric limit (characters / hours / days / minutes) appears in the criterion.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { TestCaseSchema, asText } from './lib/common.js';

const StorySchema = z.object({
  id: z.string(),
  title: z.string(),
  epicId: z.string().optional(),
  role: z.string().optional(),
  priority: z.enum(['Must', 'Should', 'Could']).optional(),
  criteria: z.array(z.object({ id: z.string(), given: z.string(), when: z.string(), then: z.string() })),
});

const NEGATIVE = /(error|denied|refused|rejected|no longer available|cannot|can no longer|not created|no account|stays|redirected|not listed|hidden|not allowed|does not allow)/i;
const NEG_INPUT = /(wrong|unknown|empty|shorter|longer than|in the past|already|existing|invalid|late)/i;
const EDGE = /(no open slots|no providers|no appointments|empty|default|last day|exactly|at least|up to|7 days|2 hours|200 char|8 char|chronological)/i;
const MANUAL = /(screen reader|keyboard|cookie|wait until|passed|announce)/i;
const LIMIT = /(\d+)\s*(characters|hours|days|minutes)/i;
const SECURITY = /(access denied|role|admin|sign in|slot|double|conflict|already|no longer available)/i;

const priorityFor = (story, type, text) => {
  const base = { Must: 'High', Should: 'Medium', Could: 'Low' }[story.priority ?? 'Should'];
  if (story.priority === 'Must' && type === 'Negative' && SECURITY.test(text)) return 'Critical';
  return base;
};

function classify(ac) {
  const all = `${ac.given} ${ac.when} ${ac.then}`;
  if (NEGATIVE.test(ac.then) || NEG_INPUT.test(ac.when)) return 'Negative';
  if (EDGE.test(all)) return 'Edge';
  return 'Positive';
}

function extractTestData(ac) {
  const quoted = [...`${ac.given} ${ac.when} ${ac.then}`.matchAll(/(?<!\w)'([^']+)'(?!\w)/g)].map((m) => m[1]);
  const nums = [...`${ac.given} ${ac.when}`.matchAll(/\b\d+\s*(?:characters|hours|days|minutes)\b/gi)].map((m) => m[0]);
  const all = [...new Set([...nums, ...quoted])];
  return all.length ? all.join('; ') : 'Use seeded demo data (see docs/data/test-cases.json notes)';
}

function boundaryCase(ac) {
  const m = LIMIT.exec(`${ac.given} ${ac.when} ${ac.then}`);
  if (!m) return null;
  const n = Number(m[1]);
  return { n, unit: m[2].toLowerCase() };
}

export function generateTestCases(userStories, startId = 1) {
  let seq = startId;
  const out = [];
  const next = () => `TCG-${String(seq++).padStart(3, '0')}`;
  for (const story of userStories) {
    for (const ac of story.criteria) {
      const type = classify(ac);
      const text = `${ac.given} ${ac.when} ${ac.then}`;
      const manual = MANUAL.test(text);
      out.push({
        id: next(),
        storyId: story.id,
        epicId: story.epicId,
        scenario: `${story.title} - ${ac.when.replace(/^I /, '').replace(/\.$/, '')}`,
        preconditions: ac.given,
        steps: [`Arrange: ${ac.given}`, ...ac.when.split(/ and (?=press|click|enter|choose|select)/i).map((s) => s.replace(/^I /, '')), 'Observe the result'],
        testData: extractTestData(ac),
        expected: ac.then,
        type,
        priority: priorityFor(story, type, text),
        execution: manual ? 'Manual' : 'Automated',
        acceptanceCriterion: ac.id,
      });
      const b = boundaryCase(ac);
      if (b) {
        for (const [delta, label, outcome] of [[0, 'at the limit', 'is accepted'], [1, 'just beyond the limit', 'is rejected with the documented message']]) {
          // For "at least N" limits the valid side is >= N; for "up to / or fewer" it is <= N.
          const atLeast = /at least/i.test(text);
          const value = atLeast ? b.n - delta : b.n + delta;
          const valid = atLeast ? delta === 0 : delta === 0;
          out.push({
            id: next(),
            storyId: story.id,
            epicId: story.epicId,
            scenario: `${story.title} - boundary: ${value} ${b.unit} (${label})`,
            preconditions: ac.given,
            steps: [`Arrange: ${ac.given}`, `Use a value of ${value} ${b.unit}`, 'Submit / perform the action', 'Observe the result'],
            testData: `${value} ${b.unit}`,
            expected: `The boundary value ${valid ? 'is accepted' : 'is rejected'} consistently with: ${ac.then}`,
            type: 'Edge',
            priority: story.priority === 'Must' ? 'High' : 'Medium',
            execution: 'Automated',
            acceptanceCriterion: ac.id,
          });
        }
      }
    }
  }
  return out;
}

const server = new McpServer({ name: 'oas-test-design-agent', version: '1.0.0' });

server.registerTool(
  'generate_test_cases',
  {
    title: 'Generate test cases from user stories',
    description:
      'Takes user stories with Given/When/Then acceptance criteria and returns draft test cases in the project schema ' +
      '(Test Case ID, Related User Story ID, Scenario, Preconditions, Steps, Test Data, Expected Result, Type, Priority). ' +
      'Produces positive, negative and edge/boundary cases. Output is a DRAFT for human review.',
    inputSchema: { userStories: z.array(StorySchema).min(1), startId: z.number().int().positive().optional() },
    outputSchema: { count: z.number(), testCases: z.array(TestCaseSchema.passthrough()) },
  },
  async ({ userStories, startId }) => {
    const testCases = generateTestCases(userStories, startId ?? 1);
    return asText({ count: testCases.length, testCases });
  }
);

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  await server.connect(new StdioServerTransport());
}
export { server };
