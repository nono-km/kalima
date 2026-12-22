import vocab from '../data/vocab.json'
import { findHomographIds, type VocabDataset } from '../domain/vocab'

export const dataset = vocab as VocabDataset
export const homographIds = findHomographIds(dataset.entries)
