import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { pluginToolPrefix, validateMcpToolName } from '@openpen/module-api'
import module, { MODULE_ID } from '../src/index'

const manifest = JSON.parse(readFileSync(resolve(__dirname, '../plugin.json'), 'utf8'))
const pkg = JSON.parse(readFileSync(resolve(__dirname, '../package.json'), 'utf8'))

describe('module contract', () => {
  it('uses the plugin id and version declared in plugin.json and package.json', () => {
    expect(MODULE_ID).toBe(manifest.id)
    expect(module.id).toBe(manifest.id)
    expect(module.version).toBe(manifest.version)
    expect(pkg.version).toBe(manifest.version)
  })

  it('wires the tool, cursor, overlay, control-bar button, settings panel, shortcuts and MCP tool', () => {
    const c = module.contributes
    expect(c.tools?.map((t) => t.id)).toEqual(['attention-box'])
    expect(c.cursors?.map((x) => x.id)).toEqual(['attention-box'])
    expect(c.htmlOverlays).toHaveLength(1)
    expect(c.controlBar?.[0]).toMatchObject({ id: 'attention-box', defaultGroup: 'tools' })
    expect(c.settingsPanels).toHaveLength(1)
    expect(c.shortcuts?.map((s) => s.id)).toEqual(['undo-last-box', 'clear-boxes', 'next-color'])
    const tool = c.mcpTools?.[0]
    expect(tool?.name).toBe('draw')
    expect(validateMcpToolName(`${pluginToolPrefix(MODULE_ID)}__${tool?.name}`)).toEqual({ ok: true })
  })
})
