import type { OptionsComponentExts, OptionsFiles, OptionsOverrides, TypedFlatConfigItem } from '../types'

import { GLOB_MDX, GLOB_SRC } from '../globs'
import { ensurePackages, interopDefault } from '../utils'
import { createMarkdownCodeBlocksConfig } from './markdown'

export async function mdx(
  options: OptionsFiles & OptionsComponentExts & OptionsOverrides = {},
): Promise<TypedFlatConfigItem[]> {
  const {
    componentExts = [],
    files = [GLOB_MDX],
    overrides = {},
  } = options

  await ensurePackages([
    'eslint-plugin-mdx',
  ])

  const pluginMdx = await interopDefault(import('eslint-plugin-mdx'))

  return [
    {
      name: 'antfu/mdx/setup',
      plugins: {
        mdx: pluginMdx,
      },
    },
    {
      files,
      languageOptions: {
        ...pluginMdx.configs.flat.languageOptions,
        parserOptions: {
          ecmaFeatures: {
            jsx: true,
          },
        },
      },
      name: 'antfu/mdx/rules',
      processor: pluginMdx.createRemarkProcessor({
        lintCodeBlocks: true,
      }),
      rules: {
        'mdx/remark': 'warn',
        'no-unused-expressions': 'error',
        ...overrides,
      },
    },
    createMarkdownCodeBlocksConfig({
      files: [
        ...files.map(file => `${file}/${GLOB_SRC}`),
        ...files.flatMap(file => componentExts.map(ext => `${file}/**/*.${ext}`)),
      ],
      name: 'antfu/mdx/disables/code',
    }),
  ]
}
