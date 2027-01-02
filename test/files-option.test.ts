import { describe, expect, it } from 'vitest'
import { antfu } from '../src/factory'

describe('per-integration files option', () => {
  it('forwards custom files globs for react and solid in the same config', async () => {
    const reactFiles = ['packages/react/**/*.tsx']
    const solidFiles = ['packages/solid/**/*.tsx']

    const configs = await antfu({
      react: { files: reactFiles },
      solid: { files: solidFiles },
    })

    const reactConfig = configs.find(c => c.name === 'antfu/react/rules')
    const solidConfig = configs.find(c => c.name === 'antfu/solid/rules')

    expect(reactConfig?.files).toEqual(reactFiles)
    expect(solidConfig?.files).toEqual(solidFiles)
  })

  it('does not leak typescript.files into react rules', async () => {
    const tsFiles = ['packages/ts/**/*.ts']

    const configs = await antfu({
      react: true,
      typescript: { files: tsFiles },
    })

    const tsConfig = configs.find(c => c.name === 'antfu/typescript/rules')
    const reactConfig = configs.find(c => c.name === 'antfu/react/rules')

    expect(tsConfig?.files).toEqual(tsFiles)
    expect(reactConfig?.files).not.toEqual(tsFiles)
  })

  it('forwards custom files globs for all integrations that accept OptionsFiles', async () => {
    const cases = [
      {
        configName: 'antfu/test/rules',
        files: ['packages/app/**/*.spec.ts'],
        option: 'test',
      },
      {
        configName: 'antfu/vue/rules',
        files: ['packages/vue/**/*.vue'],
        option: 'vue',
      },
      {
        configName: 'antfu/nextjs/rules',
        files: ['packages/next/**/*.tsx'],
        option: 'nextjs',
      },
      {
        configName: 'antfu/svelte/rules',
        files: ['packages/svelte/**/*.svelte'],
        option: 'svelte',
      },
      {
        configName: 'antfu/astro/rules',
        files: ['packages/astro/**/*.astro'],
        option: 'astro',
      },
      {
        configName: 'antfu/jsonc/rules',
        files: ['packages/cfg/**/*.json'],
        option: 'jsonc',
      },
      {
        configName: 'antfu/yaml/rules',
        files: ['packages/cfg/**/*.yaml'],
        option: 'yaml',
      },
      {
        configName: 'antfu/toml/rules',
        files: ['packages/cfg/**/*.toml'],
        option: 'toml',
      },
      {
        configName: 'antfu/markdown/rules',
        files: ['docs/**/*.md'],
        option: 'markdown',
      },
      {
        configName: 'antfu/mdx/rules',
        files: ['docs/**/*.mdx'],
        option: 'mdx',
      },
    ] as const

    const configs = await antfu(
      Object.fromEntries(cases.map(({ files, option }) => [
        option,
        { files },
      ])),
    )

    for (const { configName, files } of cases) {
      const target = configs.find(c => c.name === configName)
      expect(target?.files, `expected custom files on ${configName}`).toEqual(files)
    }
  })
})
