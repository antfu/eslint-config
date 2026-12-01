import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { antfu } from '../src'

describe('svelte 5 runes', () => {
  it('supports $props and $state in .svelte and .svelte.ts files without errors', async () => {
    for (const typescript of [false, true]) {
      const configs = await antfu({
        formatters: false,
        markdown: false,
        stylistic: false,
        svelte: true,
        typescript,
      })

      const eslint = new ESLint({
        overrideConfig: configs as any,
        overrideConfigFile: true,
      })

      const svelteComponent = `<script${typescript ? ' lang="ts"' : ''}>
  const props = $props()
  const count = $state(0)
  const doubled = $derived(count * 2)
</script>

<p>{props.label}: {doubled}</p>
`
      const componentResults = await eslint.lintText(svelteComponent, { filePath: 'Component.svelte' })
      expect(componentResults[0].messages, `typescript=${typescript} Component.svelte`).toEqual([])

      const svelteModule = `export function createCounter() {
  let count = $state(0)
  return {
    get count() {
      return count
    },
    increment() {
      count += 1
    },
  }
}
`
      const moduleResults = await eslint.lintText(svelteModule, {
        filePath: typescript ? 'counter.svelte.ts' : 'counter.svelte.js',
      })
      expect(moduleResults[0].messages, `typescript=${typescript} counter.svelte.*`).toEqual([])
    }
  })
})
