export async function fetchStars(repos: string[], token: string): Promise<Map<string, number>> {
  const fields = repos.map((r, i) => {
    const [owner, name] = r.split('/')
    return `r${i}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { stargazerCount }`
  })
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: `{${fields.join('\n')}}` }),
  })
  const { data } = await res.json()
  if (!res.ok || !data) throw new Error(`GitHub GraphQL failed: ${res.status}`)
  return new Map(repos.flatMap((r, i): [string, number][] => (data[`r${i}`] ? [[r, data[`r${i}`].stargazerCount]] : [])))
}
