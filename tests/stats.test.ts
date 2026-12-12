import assert from 'node:assert/strict';
import test from 'node:test';
import { computeStats, extractLabels, parseJsonl } from '../src/stats.ts';

test('parseJsonl skips blank lines and counts malformed rows', () => {
  const source = [
    '{"text":"alpha","label":"good"}',
    '',
    'not json',
    '{"text":"beta","label":"bad"}',
  ].join('\n');
  const parsed = parseJsonl(source);
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.malformedLines, 1);
});

test('parseJsonl counts non-object JSON values', () => {
  const parsed = parseJsonl('42\n["a"]\n{"text":"ok"}\n');
  assert.equal(parsed.records.length, 1);
  assert.equal(parsed.malformedLines, 2);
});

test('extractLabels handles strings, arrays, and empty values', () => {
  assert.deepEqual(extractLabels(' good '), ['good']);
  assert.deepEqual(extractLabels(['a', 'b']), ['a', 'b']);
  assert.deepEqual(extractLabels(''), []);
  assert.deepEqual(extractLabels(null), []);
});

test('computeStats reports labels and text length', () => {
  const parsed = parseJsonl([
    '{"text":"one","label":"a"}',
    '{"text":"three","label":["a","b"]}',
    '{"prompt":"four"}',
  ].join('\n'));
  const stats = computeStats(parsed.records, parsed.malformedLines);
  assert.equal(stats.totalRecords, 3);
  assert.equal(stats.missingLabels, 1);
  assert.equal(stats.labelCounts.a, 2);
  assert.equal(stats.labelCounts.b, 1);
  assert.equal(stats.textLength.min, 3);
  assert.equal(stats.textLength.max, 5);
  assert.equal(stats.textLength.mean, 4);
  assert.deepEqual(stats.fields, ['label', 'prompt', 'text']);
});

test('computeStats handles an empty dataset', () => {
  const stats = computeStats([], 0);
  assert.equal(stats.totalRecords, 0);
  assert.equal(stats.textLength.mean, 0);
  assert.deepEqual(stats.fields, []);
});
