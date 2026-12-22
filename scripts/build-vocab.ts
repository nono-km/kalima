// Builds src/data/vocab.json from the raw dataset. Run with: npm run build:vocab
// Deterministic: same input → byte-identical output.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildVocabDataset, type RawDataset } from './vocab/transform.ts'

const RAW_DATASET_PATH = resolve(import.meta.dirname, '../data/raw/quran_vocab_v1_1.json')
const OUTPUT_PATH = resolve(import.meta.dirname, '../src/data/vocab.json')

const raw = JSON.parse(readFileSync(RAW_DATASET_PATH, 'utf-8')) as RawDataset
const dataset = buildVocabDataset(raw)

mkdirSync(dirname(OUTPUT_PATH), { recursive: true })
writeFileSync(OUTPUT_PATH, JSON.stringify(dataset, null, 2) + '\n', 'utf-8')

console.log(`vocab.json written: ${dataset.entries.length} entries (dataset v${dataset.datasetVersion})`)
