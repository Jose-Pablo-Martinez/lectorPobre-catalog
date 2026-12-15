/**
 * @file error-codes-contract.integration.test.ts
 * @description Verifica la paridad bidireccional exacta entre los códigos de error canónicos
 * de Go (`pkg/constants/errorcodes.go`) y los contratos TypeScript (`types/api.ts`).
 * @satisfies RNF-04 (Contratos de error tipados y consistentes) — IT-CONTRACT-01
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ErrorCode } from '../../types/api';

const GO_ENTRY_PATTERN = /^\s*([A-Z][A-Za-z0-9]*):\s*"([A-Z0-9_]+)",?$/;
const TS_ENTRY_PATTERN = /^\s*([A-Z][A-Za-z0-9]*):\s*'([A-Z0-9_]+)',?$/;

function extractCodeMap(source: string, linePattern: RegExp): Record<string, string> {
  const entries: Record<string, string> = {};
  for (const rawLine of source.split(/\r?\n/)) {
    const match = linePattern.exec(rawLine.trim());
    if (match?.[1] && match[2]) {
      entries[match[1]] = match[2];
    }
  }
  return entries;
}

describe('IT-CONTRACT-01 — Paridad de códigos de error entre Go y TypeScript', () => {
  it('mantiene las mismas claves y cadenas constantes entre pkg/constants/errorcodes.go y types/api.ts', () => {
    const goSource = readFileSync(resolve(process.cwd(), 'pkg/constants/errorcodes.go'), 'utf8');
    const tsSource = readFileSync(resolve(process.cwd(), 'types/api.ts'), 'utf8');

    const goCodes = extractCodeMap(goSource, GO_ENTRY_PATTERN);
    const tsCodesFromFile = extractCodeMap(tsSource, TS_ENTRY_PATTERN);

    expect(Object.keys(goCodes).length).toBeGreaterThanOrEqual(7);
    expect(goCodes).toEqual(tsCodesFromFile);
    expect(goCodes).toEqual(ErrorCode);
  });
});
