import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { antfu } from '../src'

describe('test/no-focused-tests', () => {
  const createESLint = async () => {
    const configs = await antfu({
      typescript: false,
      stylistic: false,
      formatters: false,
      isInEditor: false,
    })

    return new ESLint({
      overrideConfigFile: true,
      overrideConfig: configs as any,
      fix: true,
    })
  }

  const code = [
    `import { describe, it, test } from 'vitest'`,
    ``,
    `describe.only('suite', () => {`,
    `  it.only('case', () => {})`,
    `})`,
    `test.only('another case', () => {})`,
    ``,
  ].join('\n')

  it('should report focused tests', async () => {
    const eslint = await createESLint()

    const results = await eslint.lintText(code, { filePath: 'foo.test.js' })
    const errors = results[0].messages.filter(msg => msg.ruleId === 'test/no-focused-tests')

    expect(errors.map(msg => [msg.line, msg.severity])).toEqual([
      [3, 2],
      [4, 2],
      [6, 2],
    ])
  })

  it('should not remove `.only` when fixing', async () => {
    const eslint = await createESLint()

    const results = await eslint.lintText(code, { filePath: 'foo.test.js' })

    expect(results[0].output ?? code).toContain('it.only(')
  })
})
