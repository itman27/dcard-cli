import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { computeStats, parseJsonl } from './stats.ts';
import { renderCard } from './card.ts';

export interface CliOptions {
  inputPath: string;
  outPath: string | null;
  name: string | null;
}

export const USAGE = 'Usage: dcard <data.jsonl> [--out CARD.md] [--name NAME]';

export function parseArgs(argv: string[]): CliOptions {
  let inputPath = '';
  let outPath: string | null = null;
  let name: string | null = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--out' || arg === '-o') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--out requires a path');
      }
      outPath = value;
      index += 1;
    } else if (arg === '--name') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--name requires a value');
      }
      name = value;
      index += 1;
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (inputPath.length === 0) {
      inputPath = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }

  if (inputPath.length === 0) {
    throw new Error('missing input JSONL path');
  }

  return { inputPath, outPath, name };
}

export async function run(argv: string[]): Promise<number> {
  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(USAGE);
    return 0;
  }

  try {
    const options = parseArgs(argv);
    const source = await readFile(options.inputPath, 'utf8');
    const parsed = parseJsonl(source);
    const stats = computeStats(parsed.records, parsed.malformedLines);
    const fallback = basename(options.inputPath).replace(/\.jsonl$/i, '');
    const markdown = renderCard(stats, {
      name: options.name ?? `${fallback} dataset`,
      sourceFile: options.inputPath,
    });

    if (options.outPath) {
      await writeFile(options.outPath, markdown, 'utf8');
      console.log(`Wrote ${options.outPath}`);
    } else {
      process.stdout.write(markdown);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    console.error(USAGE);
    return 2;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  const code = await run(process.argv.slice(2));
  process.exitCode = code;
}
