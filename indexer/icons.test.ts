import { expect, it } from 'vitest'
import { iconFile } from './icons.ts'

it('turns a data URL icon into a file named by its key', () => {
  const file = iconFile('0a1b', 'data:image/png;base64,iVBORw0K')
  expect(file?.name).toBe('0a1b.png')
  expect(file?.bytes.subarray(1, 4).toString()).toBe('PNG')
  expect(iconFile('0a1b', 'data:image/svg+xml;base64,PHN2Zy8+')?.name).toBe('0a1b.svg')
})

it('skips icons it cannot name safely', () => {
  expect(iconFile('0a1b', 'https://example.com/icon.png')).toBeUndefined()
  expect(iconFile('0a1b', 'data:text/html;base64,PGI+')).toBeUndefined()
  expect(iconFile('../x', 'data:image/png;base64,iVBORw0K')).toBeUndefined()
})
