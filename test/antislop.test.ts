import type { OptionsConfig, TypedFlatConfigItem } from '../src'
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { antfu, parserPlain } from '../src'

const EM_DASH = '\u2014'

async function createESLint(
  options: OptionsConfig = {},
  ...userConfigs: TypedFlatConfigItem[]
) {
  const configs = await antfu(
    {
      gitignore: false,
      antislop: true,
      ...options,
    },
    ...userConfigs,
  )

  return new ESLint({
    overrideConfigFile: true,
    overrideConfig: configs as any,
  })
}

function getEmDashMessages(messages: ESLint.LintResult['messages']) {
  return messages.filter(msg => msg.ruleId === 'slop/no-em-dash')
}

function getFatalMessages(messages: ESLint.LintResult['messages']) {
  return messages.filter(msg => msg.fatal)
}

describe('antislop integration', () => {
  it('ignores unconfigured non-JS files when formatters and framework integrations are off', async () => {
    const eslint = await createESLint({
      astro: false,
      formatters: false,
      svelte: false,
      typescript: true,
      vue: false,
    })

    const ignoredPaths = [
      'a.css',
      'b.scss',
      'c.less',
      'd.pcss',
      'e.html',
      'f.graphql',
      'g.gql',
      'h.xml',
      'i.svg',
      'j.vue',
      'k.svelte',
      'l.astro',
    ]

    for (const filePath of ignoredPaths) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(true)
    }

    const lintedSamples: Array<[string, string]> = [
      ['app.js', `export const text = 'Hello ${EM_DASH} world'\n`],
      ['app.ts', `export const text: string = 'Hello ${EM_DASH} world'\n`],
      ['README.md', `# Heading\n\nHello ${EM_DASH} world.\n`],
      ['data.json', `{\n  "text": "Hello ${EM_DASH} world"\n}\n`],
      ['data.json5', `{\n  // ${EM_DASH}\n  text: 'ok',\n}\n`],
      ['data.jsonc', `{\n  // ${EM_DASH}\n  "text": "ok"\n}\n`],
      ['config.yaml', `text: 'Hello ${EM_DASH} world'\n`],
      ['config.toml', `text = "Hello ${EM_DASH} world"\n`],
    ]

    for (const [filePath, code] of lintedSamples) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(false)
      const [result] = await eslint.lintText(code, { filePath })
      expect(getFatalMessages(result.messages), filePath).toEqual([])
      expect(getEmDashMessages(result.messages), filePath).toHaveLength(1)
    }
  })

  it('ignores markdown and data formats when their integrations are disabled', async () => {
    const eslint = await createESLint({
      astro: false,
      formatters: false,
      jsonc: false,
      markdown: false,
      svelte: false,
      toml: false,
      typescript: true,
      vue: false,
      yaml: false,
    })

    const ignoredPaths = [
      'README.md',
      'data.json',
      'data.json5',
      'data.jsonc',
      'config.yaml',
      'config.toml',
    ]

    for (const filePath of ignoredPaths) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(true)
    }

    for (const [filePath, code] of [
      ['app.js', `export const text = 'Hello ${EM_DASH} world'\n`],
      ['app.ts', `export const text: string = 'Hello ${EM_DASH} world'\n`],
    ] as const) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(false)
      const [result] = await eslint.lintText(code, { filePath })
      expect(getFatalMessages(result.messages), filePath).toEqual([])
      expect(getEmDashMessages(result.messages), filePath).toHaveLength(1)
    }
  })

  it('lints formatter-covered files cleanly without JSX rule leakage on XML', async () => {
    const eslint = await createESLint({
      astro: false,
      formatters: true,
      stylistic: true,
      svelte: false,
      vue: false,
    })

    const enabledFiles = [
      'a.css',
      'b.scss',
      'c.less',
      'd.pcss',
      'e.html',
      'f.graphql',
      'g.xml',
      'h.svg',
      'i.astro',
    ]

    for (const filePath of enabledFiles) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(false)
    }

    const cleanXml = '<store>\n  <user Name="John" />\n</store>\n'
    const [cleanXmlResult] = await eslint.lintText(cleanXml, { filePath: 'g.xml' })
    expect(getFatalMessages(cleanXmlResult.messages)).toEqual([])
    expect(cleanXmlResult.messages.filter(msg => msg.ruleId === 'style/jsx-tag-spacing')).toEqual([])

    const unspacedXml = '<store>\n  <user Name="John"/>\n</store>\n'
    const [unspacedXmlResult] = await eslint.lintText(unspacedXml, { filePath: 'g.xml' })
    expect(getFatalMessages(unspacedXmlResult.messages)).toEqual([])
    expect(unspacedXmlResult.messages.filter(msg => msg.ruleId === 'style/jsx-tag-spacing')).toEqual([])

    const emDashSamples: Array<[string, string]> = [
      ['a.css', `body {\n  content: '${EM_DASH}';\n}\n`],
      ['b.scss', `$label: '${EM_DASH}';\nbody {\n  content: $label;\n}\n`],
      ['c.less', `@label: '${EM_DASH}';\nbody {\n  content: @label;\n}\n`],
      ['d.pcss', `body {\n  content: '${EM_DASH}';\n}\n`],
      ['e.html', `<!doctype html>\n<p>Hello ${EM_DASH} world</p>\n`],
      ['f.graphql', `"""\nHello ${EM_DASH} world\n"""\ntype Query {\n  hello: String\n}\n`],
      ['g.xml', `<store>\n  <!-- ${EM_DASH} -->\n  <user Name="John" />\n</store>\n`],
      ['h.svg', `<svg xmlns="http://www.w3.org/2000/svg">\n  <!-- ${EM_DASH} -->\n</svg>\n`],
      ['i.astro', `---\nconst title = '${EM_DASH}'\n---\n\n<div>{title}</div>\n`],
    ]

    for (const [filePath, code] of emDashSamples) {
      const [result] = await eslint.lintText(code, { filePath })
      expect(getFatalMessages(result.messages), filePath).toEqual([])
      expect(getEmDashMessages(result.messages), filePath).toHaveLength(1)
    }
  })

  it('respects selective formatters options', async () => {
    const eslint = await createESLint({
      formatters: {
        css: true,
        graphql: false,
        html: false,
        xml: false,
      },
      svelte: false,
      vue: false,
    })

    for (const [filePath, code] of [
      ['a.css', `body {\n  content: '${EM_DASH}';\n}\n`],
      ['b.scss', `$label: '${EM_DASH}';\n`],
      ['c.less', `@label: '${EM_DASH}';\n`],
    ] as const) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(false)
      const [result] = await eslint.lintText(code, { filePath })
      expect(getFatalMessages(result.messages), filePath).toEqual([])
      expect(getEmDashMessages(result.messages), filePath).toHaveLength(1)
    }

    for (const filePath of ['e.html', 'f.graphql', 'g.xml']) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(true)
    }
  })

  it('lints enabled framework integrations and catches em dashes', async () => {
    const eslint = await createESLint({
      angular: true,
      astro: true,
      formatters: false,
      svelte: true,
      typescript: true,
      vue: true,
    })

    const frameworkSamples: Array<[string, string]> = [
      [
        'Component.vue',
        `<template>\n  <div>Hello ${EM_DASH} world</div>\n</template>\n`,
      ],
      [
        'Component.svelte',
        `<script>\n  const label = 'Hello ${EM_DASH} world'\n</script>\n\n<p>{label}</p>\n`,
      ],
      [
        'Page.astro',
        `---\nconst greeting = 'Hello ${EM_DASH} world'\n---\n\n<div>{greeting}</div>\n`,
      ],
      [
        'template.html',
        `<div>Hello ${EM_DASH} world</div>\n`,
      ],
    ]

    for (const [filePath, code] of frameworkSamples) {
      expect(await eslint.isPathIgnored(filePath), filePath).toBe(false)
      const [result] = await eslint.lintText(code, { filePath })
      expect(getFatalMessages(result.messages), filePath).toEqual([])
      expect(getEmDashMessages(result.messages), filePath).toHaveLength(1)
    }
  })

  it('avoids duplicate em-dash reports on virtual processor sub-files', async () => {
    const mdEslint = await createESLint({
      formatters: false,
      jsonc: true,
      markdown: true,
    })
    const mdCode = [
      '# Example',
      '',
      '```js',
      `export const first = 'alpha ${EM_DASH} beta'`,
      '```',
      '',
      '```json',
      '{',
      `  "second": "gamma ${EM_DASH} delta"`,
      '}',
      '```',
      '',
    ].join('\n')
    const [mdResult] = await mdEslint.lintText(mdCode, { filePath: 'README.md' })
    expect(getFatalMessages(mdResult.messages)).toEqual([])
    expect(getEmDashMessages(mdResult.messages)).toHaveLength(2)

    const vueEslint = await createESLint({
      formatters: true,
      vue: true,
    })
    const vueCode = [
      '<template>',
      '  <div>Hello</div>',
      '</template>',
      '',
      '<style>',
      `/* ${EM_DASH} */`,
      '</style>',
      '',
    ].join('\n')
    const [vueResult] = await vueEslint.lintText(vueCode, { filePath: 'App.vue' })
    expect(getFatalMessages(vueResult.messages)).toEqual([])
    expect(getEmDashMessages(vueResult.messages)).toHaveLength(1)

    const astroEslint = await createESLint({
      astro: true,
      formatters: false,
    })
    const astroCode = [
      '---',
      'const title = \'Demo\'',
      '---',
      '',
      '<div>{title}</div>',
      '<script>',
      `console.log('${EM_DASH}')`,
      '</script>',
      '',
    ].join('\n')
    const [astroResult] = await astroEslint.lintText(astroCode, { filePath: 'Page.astro' })
    expect(getFatalMessages(astroResult.messages)).toEqual([])
    expect(getEmDashMessages(astroResult.messages)).toHaveLength(1)

    const angularEslint = await createESLint({
      angular: true,
      formatters: false,
      typescript: true,
    })
    const angularCode = [
      'import { Component } from \'@angular/core\'',
      '',
      '@Component({',
      '  selector: \'app-demo\',',
      `  template: '<div>hello ${EM_DASH} world</div>',`,
      '})',
      'export class DemoComponent {}',
      '',
    ].join('\n')
    const [angularResult] = await angularEslint.lintText(angularCode, { filePath: 'demo.component.ts' })
    expect(getFatalMessages(angularResult.messages)).toEqual([])
    expect(getEmDashMessages(angularResult.messages)).toHaveLength(1)
  })

  it('applies slop/no-em-dash to user-supplied custom language configs', async () => {
    const eslint = await createESLint(
      {
        formatters: false,
      },
      {
        files: ['**/*.custom'],
        languageOptions: {
          parser: parserPlain,
        },
      },
    )

    expect(await eslint.isPathIgnored('foo.custom')).toBe(false)
    const [result] = await eslint.lintText(`hello ${EM_DASH} world\n`, { filePath: 'foo.custom' })
    expect(getFatalMessages(result.messages)).toEqual([])
    expect(getEmDashMessages(result.messages)).toHaveLength(1)
  })

  it('respects antislop slop: false and antislop: false', async () => {
    for (const antislopOption of [
      { slop: false, sonarjs: true },
      false,
    ] as const) {
      const eslint = await createESLint({
        antislop: antislopOption,
        astro: false,
        formatters: false,
        svelte: false,
        typescript: true,
        vue: false,
      })

      for (const filePath of [
        'a.css',
        'e.html',
        'f.graphql',
        'h.xml',
      ]) {
        expect(await eslint.isPathIgnored(filePath), filePath).toBe(true)
      }

      const [tsResult] = await eslint.lintText(`export const text = 'Hello ${EM_DASH} world'\n`, { filePath: 'app.ts' })
      expect(getEmDashMessages(tsResult.messages)).toEqual([])

      const [mdResult] = await eslint.lintText(`# Title\n\nHello ${EM_DASH} world.\n`, { filePath: 'README.md' })
      expect(getEmDashMessages(mdResult.messages)).toEqual([])
    }
  })

  it('keeps JS-only antislop rules scoped to JS/TS without crashing markdown', async () => {
    const eslint = await createESLint({
      formatters: false,
      markdown: true,
      typescript: true,
    })

    const tsCode = [
      'export type UserId = string',
      '',
      'export function pickValue(flag: boolean): number {',
      '  if (flag)',
      '    return 1',
      '  else',
      '    return 1',
      '}',
      '',
    ].join('\n')

    const [tsResult] = await eslint.lintText(tsCode, { filePath: 'boundary.ts' })
    expect(getFatalMessages(tsResult.messages)).toEqual([])
    expect(tsResult.messages.some(msg => msg.ruleId === 'slop/no-trivial-type-aliases')).toBe(true)
    expect(tsResult.messages.some(msg => msg.ruleId === 'sonarjs/no-all-duplicated-branches')).toBe(true)

    const [mdResult] = await eslint.lintText(`# Notes\n\nHello ${EM_DASH} world.\n`, { filePath: 'notes.md' })
    expect(getFatalMessages(mdResult.messages)).toEqual([])
    expect(getEmDashMessages(mdResult.messages)).toHaveLength(1)
    expect(mdResult.messages.some(msg => msg.ruleId?.startsWith('sonarjs/'))).toBe(false)
    expect(mdResult.messages.some(msg => msg.ruleId?.startsWith('slop/') && msg.ruleId !== 'slop/no-em-dash')).toBe(false)
  })
})
