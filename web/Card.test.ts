// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { tapeColor } from './Card.tsx'

it('gives a category the same tape colour every time', () => {
  expect(tapeColor('Networking & Servers')).toBe(tapeColor('Networking & Servers'))
  expect(new Set(['Loaders', 'Exploit', 'Emulator', 'Homebrew'].map(tapeColor)).size).toBeGreaterThan(1)
})
