import assert from 'node:assert/strict';
import test from 'node:test';
import { renderCard } from '../src/card.ts';
import { parseArgs } from '../src/cli.ts';
import { computeStats, parseJsonl } from '../src/stats.ts';

test('renderCard includes summary and sorted labels', () => {
  const parsed = parseJsonl([
    '{"text":"aa","label":"b"}',
    '{"text":"bb","label":"a"}',
    '{"text":"cc","label":"a"}',
  ].join('\n'));
  const card = renderCard(computeStats(parsed.records, parsed.malformedLines), {
    name: 'Eval runs',
    sourceFile: 'eval.jsonl',
  });
  assert.match(card, /# Eval runs/);
  assert.match(card, /Valid records \| 3/);
  assert.match(card, /\| a \| 2 \|/);
  assert.match(card, /\| b \| 1 \|/);
});

test('renderCard handles missing labels', () => {
  const parsed = parseJsonl('{"text":"sample"}');
  const card = renderCard(computeStats(parsed.records, 0), { sourceFile: 'sample.jsonl' });
  assert.match(card, /Missing labels \| 1/);
  assert.match(card, /\| \(none\) \| 0 \|/);
});

test('parseArgs reads input, output, and name', () => {
  const options = parseArgs(['data.jsonl', '--out', 'CARD.md', '--name', 'Demo']);
  assert.equal(options.inputPath, 'data.jsonl');
  assert.equal(options.outPath, 'CARD.md');
  assert.equal(options.name, 'Demo');
});

test('parseArgs rejects unknown options', () => {
  assert.throws(() => parseArgs(['data.jsonl', '--quiet']), /unknown option/);
});
