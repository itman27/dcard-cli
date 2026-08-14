export type JsonObject = Record<string, unknown>;

export interface TextLengthStats {
  min: number;
  max: number;
  mean: number;
}

export interface DatasetStats {
  totalRecords: number;
  malformedLines: number;
  missingLabels: number;
  labelCounts: Record<string, number>;
  textLength: TextLengthStats;
  fields: string[];
}

export interface ParsedJsonl {
  records: JsonObject[];
  malformedLines: number;
}

const LABEL_KEYS = ['label', 'labels', 'target', 'category'];
const TEXT_KEYS = ['text', 'prompt', 'content', 'input'];

function firstValue(record: JsonObject, keys: string[]): unknown {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      return record[key];
    }
  }
  return undefined;
}

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function parseJsonl(source: string): ParsedJsonl {
  const records: JsonObject[] = [];
  let malformedLines = 0;

  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isObject(parsed)) {
        records.push(parsed);
      } else {
        malformedLines += 1;
      }
    } catch {
      malformedLines += 1;
    }
  }

  return { records, malformedLines };
}

export function extractLabels(value: unknown): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => extractLabels(item));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? [trimmed] : [];
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)];
  }
  return [];
}

export function extractText(record: JsonObject): string {
  const value = firstValue(record, TEXT_KEYS);
  return typeof value === 'string' ? value : '';
}

export function computeStats(records: JsonObject[], malformedLines: number): DatasetStats {
  const labelCounts: Record<string, number> = {};
  const fields = new Set<string>();
  let missingLabels = 0;
  let totalChars = 0;
  let min = Infinity;
  let max = 0;

  for (const record of records) {
    for (const key of Object.keys(record)) {
      fields.add(key);
    }

    const labels = extractLabels(firstValue(record, LABEL_KEYS));
    if (labels.length === 0) {
      missingLabels += 1;
    } else {
      for (const label of labels) {
        labelCounts[label] = (labelCounts[label] ?? 0) + 1;
      }
    }

    const length = extractText(record).length;
    totalChars += length;
    min = Math.min(min, length);
    max = Math.max(max, length);
  }

  const count = records.length;
  return {
    totalRecords: count,
    malformedLines,
    missingLabels,
    labelCounts,
    textLength: {
      min: count > 0 ? min : 0,
      max: count > 0 ? max : 0,
      mean: count > 0 ? Number((totalChars / count).toFixed(2)) : 0,
    },
    fields: [...fields].sort(),
  };
}
