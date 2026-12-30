import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { antfu } from '../src'

describe('sort package.json files', () => {
  const createESLint = async (fix = false) => {
    const configs = await antfu({
      typescript: false,
      stylistic: false,
      formatters: false,
      isInEditor: false,
    })

    return new ESLint({
      overrideConfigFile: true,
      overrideConfig: configs as any,
      fix,
    })
  }

  it('keeps negated ignore patterns after include patterns', async () => {
    const eslint = await createESLint(false)
    const code = JSON.stringify({
      files: ['dist', 'src', '!**/*.test*.*'],
    }, null, 2)

    const results = await eslint.lintText(code, { filePath: 'package.json' })
    const sortErrors = results[0].messages.filter(msg => msg.ruleId === 'jsonc/sort-array-values')

    expect(sortErrors).toEqual([])
  })

  it('sorts includes ascending before negated ignores ascending on fix', async () => {
    const eslint = await createESLint(true)
    const code = JSON.stringify({
      files: [
        'src',
        '!**/*.test.ts',
        'dist',
        '!**/*.spec.ts',
      ],
    }, null, 2)

    const results = await eslint.lintText(code, { filePath: 'package.json' })
    const fixed = JSON.parse(results[0].output!)

    expect(fixed.files).toEqual([
      'dist',
      'src',
      '!**/*.spec.ts',
      '!**/*.test.ts',
    ])
  })

  it('still sorts plain include patterns ascending', async () => {
    const eslint = await createESLint(true)
    const code = JSON.stringify({
      files: ['src', 'bin', 'dist'],
    }, null, 2)

    const results = await eslint.lintText(code, { filePath: 'package.json' })
    const fixed = JSON.parse(results[0].output!)

    expect(fixed.files).toEqual(['bin', 'dist', 'src'])
  })
})
