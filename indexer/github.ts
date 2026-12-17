import type { Repo } from './types.ts'

const FIELDS = 'stargazerCount defaultBranchRef { target { ... on Commit { committedDate } } }'
// One query with hundreds of repos times out on GitHub's side, so repos are asked in batches.
const BATCH = 50

async function fetchBatch(repos: string[], token: string): Promise<[string, Repo][]> {
  const fields = repos.map((r, i) => {
    const [owner, name] = r.split('/')
    return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${FIELDS} }`
  })
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: `{${fields.join('\n')}}` }),
  })
  if (!res.ok) throw new Error(`GitHub GraphQL failed: ${res.status}`)
  const { data } = await res.json()
  if (!data) throw new Error('GitHub GraphQL returned no data')
  return repos.flatMap((r, i): [string, Repo][] => {
    const repo = data[`r${i}`]
    const lastCommit = repo?.defaultBranchRef?.target?.committedDate
    return lastCommit ? [[r, { stars: repo.stargazerCount, lastCommit }]] : []
  })
}

export async function fetchRepos(repos: string[], token: string): Promise<Map<string, Repo>> {
  const found: [string, Repo][] = []
  for (let i = 0; i < repos.length; i += BATCH) found.push(...(await fetchBatch(repos.slice(i, i + BATCH), token)))
  return new Map(found)
}
