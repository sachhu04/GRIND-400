import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const expectedTopics = 31
const expectedProblems = 400
const difficulties = ['Easy', 'Medium', 'Hard', 'Unknown']
const providers = {
  LeetCode: ['leetcode.com', /^\/problems\/[a-z0-9-]+\/$/],
  NeetCode: ['neetcode.io', /^\/problems\/[a-z0-9-]+\/question$/],
  GeeksforGeeks: ['www.geeksforgeeks.org', /^\/problems\/[a-z0-9-]+\/1$/],
  takeUforward: ['takeuforward.org', /^\/practice\/dsa\/[a-z0-9-]+$/],
  Code360: ['www.naukri.com', /^\/code360\/problem-details\/[a-z0-9-]+_\d+$/],
  SPOJ: ['new3.spoj.com', /^\/problems\/[A-Z0-9_]+\/$/],
  InterviewBit: ['www.interviewbit.com', /^\/problems\/[a-z0-9-]+\/$/],
  LintCode: ['www.lintcode.com', /^\/problem\/\d+\/$/],
  CodeBaobab: ['codebaobab.com', /^\/problems\/[a-z0-9-]+$/],
  CSES: ['cses.fi', /^\/problemset\/task\/\d+\/$/],
  'Library Checker': ['judge.yosupo.jp', /^\/problem\/[a-z0-9_]+$/],
}

const isObject = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const isText = (value) => typeof value === 'string' && value.length > 0 && value.trim() === value

function validUrl(link) {
  if (!Object.hasOwn(providers, link.platform) || !isText(link.url)) return false
  try {
    const url = new URL(link.url)
    const [host, path] = providers[link.platform]
    return url.protocol === 'https:' && url.host === host && path.test(url.pathname)
      && !url.username && !url.password && !url.hash && url.href === link.url
  } catch {
    return false
  }
}

export function validateDataset(source, practice) {
  if (!Array.isArray(source) || !isObject(practice)) return ['Expected a problem list and practice metadata keyed by ID.']
  const errors = []
  const ids = new Set()
  const titles = new Set()
  const topics = new Set()
  let previousTopic
  if (source.length !== expectedProblems) errors.push(`Expected ${expectedProblems} problems, found ${source.length}.`)
  for (const [index, row] of source.entries()) {
    if (!isObject(row) || !Number.isInteger(row.id) || !isText(row.title) || !isText(row.topic)) {
      errors.push(`Row ${index + 1} is missing a valid ID, title or topic.`)
      continue
    }
    const { id, title, topic } = row
    if (id !== index + 1) errors.push(`Row ${index + 1} has out-of-sequence ID ${id}.`)
    if (ids.has(id)) errors.push(`Duplicate problem ID ${id}.`)
    if (titles.has(title.toLowerCase())) errors.push(`Duplicate problem title "${title}".`)
    if (topic !== previousTopic && topics.has(topic)) errors.push(`Topic "${topic}" appears in separate groups.`)
    ids.add(id)
    titles.add(title.toLowerCase())
    topics.add(topic)
    previousTopic = topic

    const entry = practice[id]
    if (!isObject(entry) || !difficulties.includes(entry.difficulty) || !Array.isArray(entry.links) || !entry.links.length) {
      errors.push(`Problem ${id} needs a recognized difficulty and at least one practice link.`)
      continue
    }
    const urls = new Set()
    for (const link of entry.links) {
      if (!isObject(link) || !validUrl(link) || (link.label !== undefined && !isText(link.label))
        || (link.premium !== undefined && typeof link.premium !== 'boolean')) {
        errors.push(`Problem ${id} has an invalid practice link.`)
        continue
      }
      if (urls.has(link.url)) errors.push(`Problem ${id} repeats the practice URL ${link.url}.`)
      urls.add(link.url)
    }
    if (entry.links.every((link) => link?.premium === true)) errors.push(`Problem ${id} needs a free practice alternative.`)
  }
  if (topics.size !== expectedTopics) errors.push(`Expected ${expectedTopics} topics, found ${topics.size}.`)
  for (const id of Object.keys(practice)) {
    if (!ids.has(Number(id)) || String(Number(id)) !== id) errors.push(`Practice metadata has an unknown ID "${id}".`)
  }
  return errors
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'))
  const errors = validateDataset(read('problems'), read('practice'))
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
  } else {
    console.log(`Validated ${expectedProblems} problems, ${expectedTopics} topic groups, and practice metadata.`)
  }
}
