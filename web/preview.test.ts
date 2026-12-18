import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('points the link preview at an image the site publishes', () => {
  const image = /property="og:image" content="https:\/\/dang3rzone\.github\.io\/Crate\/([\w.-]+)"/.exec(readFileSync('web/index.html', 'utf8'))?.[1]
  expect(image && existsSync(`web/public/${image}`)).toBe(true)
})
