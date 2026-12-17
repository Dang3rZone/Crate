import type { Repo } from './types.ts'

const FIELDS = 'stargazerCount defaultBranchRef { target { ... on Commit { committedDate } } }'

export async function fetchRepos(repos: string[], token: string): Promise<Map<string, Repo>> {
  const fields = repos.map((r, i) => {
    const [owner, name] = r.split('/')
    return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${FIELDS} }`
  })
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: `{${fields.join('\n')}}` }),
  })
  const { data } = await res.json()
  if (!res.ok || !data) throw new Error(`GitHub GraphQL failed: ${res.status}`)
  return new Map(
    repos.flatMap((r, i): [string, Repo][] => {
      const repo = data[`r${i}`]
      const lastCommit = repo?.defaultBranchRef?.target?.committedDate
      return lastCommit ? [[r, { stars: repo.stargazerCount, lastCommit }]] : []
    }),
  )
}
