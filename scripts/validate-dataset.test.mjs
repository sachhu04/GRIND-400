import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { validateDataset } from './validate-dataset.mjs'

const load = (file) => JSON.parse(readFileSync(new URL(`../src/data/${file}.json`, import.meta.url), 'utf8'))

test('the committed dataset contains all rows and valid practice metadata', () => {
  assert.deepEqual(validateDataset(load('problems'), load('practice')), [])
})

test('detects duplicates, missing fields, wrong counts and invalid practice URLs', () => {
  const source = load('problems')
  const practice = load('practice')
  source.pop()
  source[1].id = source[0].id
  source[2].title = source[0].title
  delete source[3].topic
  delete practice[5]
  practice[6].links[0].url = 'https://leetcode.com.example.org/problems/group-anagrams/'
  practice[8].links = practice[8].links.filter(({ premium }) => premium)
  const errors = validateDataset(source, practice).join('\n')
  for (const message of ['Expected 400', 'Duplicate problem ID', 'Duplicate problem title', 'missing a valid ID', 'recognized difficulty', 'invalid practice link', 'free practice alternative']) {
    assert.ok(errors.includes(message), message)
  }
})
