// Shared helpers + zod schemas for the three OAS QA MCP agents.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

// ---- Phase 3 test-case schema --------------------------------------------------------------
export const TestCaseShape = {
  id: z.string().describe('Test Case ID, e.g. TC-01'),
  storyId: z.string().describe('Related User Story ID, e.g. US-01'),
  epicId: z.string().optional(),
  scenario: z.string(),
  preconditions: z.string(),
  steps: z.array(z.string()),
  testData: z.string(),
  expected: z.string().describe('Expected Result'),
  type: z.enum(['Positive', 'Negative', 'Edge']),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
  execution: z.enum(['Automated', 'Manual']).optional(),
  automatedTest: z.string().optional(),
};
export const TestCaseSchema = z.object(TestCaseShape);

// ---- Phase 8 defect schema -----------------------------------------------------------------
export const DefectSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  stepsToReproduce: z.array(z.string()),
  expected: z.string(),
  actual: z.string(),
  severity: z.enum(['Critical', 'Major', 'Minor', 'Trivial']),
  priority: z.enum(['P1', 'P2', 'P3', 'P4']),
  status: z.string(),
  linkedTestCaseIds: z.array(z.string()),
  environment: z.string(),
  evidence: z.array(z.string()),
  reviewNotes: z.string(),
});

export const asText = (obj) => ({
  content: [{ type: 'text', text: JSON.stringify(obj, null, 2) }],
  structuredContent: obj,
});

export const camelWords = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
