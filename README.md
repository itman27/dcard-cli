# dcard-cli

Builds a Markdown dataset card from JSONL records and label counts. It reports valid records, malformed lines, missing labels, label distribution, and text length ranges.

```sh
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Run the test suite with `node --experimental-strip-types --test tests/*.test.ts`.
