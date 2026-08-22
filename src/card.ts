import type { DatasetStats } from './stats.ts';

export interface CardOptions {
  name?: string;
  sourceFile?: string;
}

function cleanInline(value: string): string {
  return value.replace(/`/g, "'").replace(/\s+/g, ' ').trim();
}

function cleanCell(value: string): string {
  return cleanInline(value).replaceAll('|', '/');
}

export function renderCard(stats: DatasetStats, options: CardOptions = {}): string {
  const title = cleanInline(options.name ?? 'Dataset Card');
  const source = cleanInline(options.sourceFile ?? 'input.jsonl');
  const lines: string[] = [
    `# ${title}`,
    '',
    `Generated from \`${source}\`.`,
    '',
    '## Summary',
    '',
    '| Metric | Value |',
    '| --- | ---: |',
    `| Valid records | ${stats.totalRecords} |`,
    `| Malformed lines | ${stats.malformedLines} |`,
    `| Missing labels | ${stats.missingLabels} |`,
    `| Fields | ${stats.fields.length} |`,
    '',
    '## Label distribution',
    '',
    '| Label | Count |',
    '| --- | ---: |',
  ];

  const labels = Object.entries(stats.labelCounts).sort((a, b) => {
    if (b[1] !== a[1]) {
      return b[1] - a[1];
    }
    return a[0].localeCompare(b[0]);
  });

  if (labels.length === 0) {
    lines.push('| (none) | 0 |');
  } else {
    for (const [label, count] of labels) {
      lines.push(`| ${cleanCell(label)} | ${count} |`);
    }
  }

  lines.push(
    '',
    '## Text length',
    '',
    '| Metric | Characters |',
    '| --- | ---: |',
    `| Min | ${stats.textLength.min} |`,
    `| Max | ${stats.textLength.max} |`,
    `| Mean | ${stats.textLength.mean} |`,
    '',
    '## Fields',
    '',
  );

  if (stats.fields.length === 0) {
    lines.push('- (none)');
  } else {
    for (const field of stats.fields) {
      lines.push(`- \`${cleanInline(field)}\``);
    }
  }

  lines.push(
    '',
    '## Notes',
    '',
    '- Counts come from non-empty JSONL lines.',
    '- Labels are read from label, labels, target, or category.',
    '- Text length uses the text, prompt, content, or input field.',
    '',
  );

  return lines.join('\n');
}
