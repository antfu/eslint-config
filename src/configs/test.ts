import type { OptionsFiles, OptionsIsInEditor, OptionsOverrides, TypedFlatConfigItem } from '../types'

import { GLOB_TESTS } from '../globs'
import { interopDefault } from '../utils'

export async function test(
  options: OptionsFiles & OptionsIsInEditor & OptionsOverrides = {},
): Promise<TypedFlatConfigItem[]> {
  const {
    files = GLOB_TESTS,
    isInEditor = false,
    overrides = {},
  } = options

  const pluginVitest = await interopDefault(import('@vitest/eslint-plugin'))

  return [
    {
      name: 'antfu/test/setup',
      plugins: {
        test: pluginVitest,
      },
    },
    {
      files,
      name: 'antfu/test/rules',
      rules: {
        'test/consistent-test-it': [
          'error',
          { fn: 'it', withinDescribe: 'it' },
        ],
        'test/no-focused-tests': [
          isInEditor ? 'warn' : 'error',
          { fixable: false },
        ],
        'test/no-identical-title': 'error',
        'test/no-import-node-test': 'error',

        'test/prefer-hooks-in-order': 'error',
        'test/prefer-lowercase-title': 'error',

        // Disables
        ...{
          'antfu/no-top-level-await': 'off',
          'e18e/prefer-static-regex': 'off',
          'no-unused-expressions': 'off',
          'node/prefer-global/process': 'off',
          'ts/explicit-function-return-type': 'off',
        },

        ...overrides,
      },
    },
  ]
}
