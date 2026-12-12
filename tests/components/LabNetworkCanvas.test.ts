/**
 * The canvas turns what the author does on the drawing into the lab's terms:
 * a cable from a machine's port to a switch, a node dropped somewhere, a part
 * clicked. Vue Flow itself is stubbed: its events are the input here.
 */
import { describe, it, expect, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import LabNetworkCanvas from '../../src/components/LabNetwork/LabNetworkCanvas.vue'

const VueFlowStub = defineComponent({
  name: 'VueFlow',
  props: ['nodes', 'edges', 'nodesDraggable', 'nodesConnectable'],
  emits: ['pane-ready', 'nodes-change', 'connect', 'connect-start', 'connect-end', 'node-drag-stop', 'node-click', 'edge-click', 'pane-click', 'viewport-change'],
  setup: (_, { slots }) => () => h('div', slots.default?.())
})

function mountCanvas(readonly = false, extra: Record<string, unknown> = {}) {
  return mount(LabNetworkCanvas, {
    props: { nodes: [{ id: 'machine:m0' }], edges: [], readonly, ...extra },
    global: { plugins: [createTestI18n()], stubs: { VueFlow: VueFlowStub, Background: true, Controls: true, MiniMap: true } }
  })
}

describe('LabNetworkCanvas', () => {
  it('cables a machine\'s port to a switch', async () => {
    const wrapper = mountCanvas()
    wrapper.findComponent(VueFlowStub).vm.$emit('connect', { source: 'machine:m0', sourceHandle: 'eth1', target: 'switch:s1', targetHandle: null })
    expect(wrapper.emitted('cable')![0]).toEqual(['m0', 'eth1', 's1'])
  })

  it('ignores a connection that is not from a port to a switch', async () => {
    const wrapper = mountCanvas()
    wrapper.findComponent(VueFlowStub).vm.$emit('connect', { source: 'switch:s1', sourceHandle: null, target: 'machine:m0', targetHandle: null })
    expect(wrapper.emitted('cable')).toBeUndefined()
  })

  it('reports where a node was dropped, rounded', async () => {
    const wrapper = mountCanvas()
    wrapper.findComponent(VueFlowStub).vm.$emit('node-drag-stop', { node: { id: 'switch:s1', position: { x: 10.4, y: 99.6 } } })
    expect(wrapper.emitted('move')![0]).toEqual(['switch', 's1', { x: 10, y: 100 }])
  })

  it('selects a clicked machine or cable, and nothing on the empty canvas', async () => {
    const wrapper = mountCanvas()
    const flow = wrapper.findComponent(VueFlowStub)
    flow.vm.$emit('node-click', { node: { id: 'machine:m0' } })
    flow.vm.$emit('edge-click', { edge: { data: { id: 'c1' } } })
    flow.vm.$emit('pane-click')
    expect(wrapper.emitted('select')).toEqual([[{ type: 'machine', id: 'm0' }], [{ type: 'cable', id: 'c1' }], [null]])
  })

  it('locks dragging and cabling when read only', () => {
    const flow = mountCanvas(true).findComponent(VueFlowStub)
    expect(flow.props('nodesDraggable')).toBe(false)
    expect(flow.props('nodesConnectable')).toBe(false)
  })
  it('cables a port dropped anywhere on a switch, not only on its handle', async () => {
    const wrapper = mountCanvas()
    const switchBody = document.createElement('div')
    switchBody.innerHTML = '<div class="vue-flow__node" data-id="switch:s1"><span class="title">lan</span></div>'
    document.body.appendChild(switchBody)
    document.elementFromPoint = () => switchBody.querySelector('.title')
    const flow = wrapper.findComponent(VueFlowStub)

    flow.vm.$emit('connect-start', { nodeId: 'machine:m0', handleId: 'eth0', handleType: 'source' })
    flow.vm.$emit('connect-end', { clientX: 300, clientY: 120 })

    expect(wrapper.emitted('cable')).toEqual([['m0', 'eth0', 's1']])
    switchBody.remove()
  })

  it('cables once when the port is dropped on the switch\'s handle', async () => {
    const wrapper = mountCanvas()
    document.elementFromPoint = () => null
    const flow = wrapper.findComponent(VueFlowStub)

    flow.vm.$emit('connect-start', { nodeId: 'machine:m0', handleId: 'eth0', handleType: 'source' })
    flow.vm.$emit('connect', { source: 'machine:m0', sourceHandle: 'eth0', target: 'switch:s1', targetHandle: null })
    flow.vm.$emit('connect-end', { clientX: 300, clientY: 120 })

    expect(wrapper.emitted('cable')).toHaveLength(1)
  })
  it('fits the drawing to the view when parts are added', async () => {
    const wrapper = mountCanvas()
    const fitView = vi.fn()
    wrapper.findComponent(VueFlowStub).vm.$emit('pane-ready', { fitView })

    await wrapper.setProps({ nodes: [{ id: 'machine:m0' }, { id: 'switch:s1' }] })
    await flushPromises()
    // Vue Flow fits only measured nodes: the fit waits for the new one's size.
    expect(fitView).not.toHaveBeenCalled()
    wrapper.findComponent(VueFlowStub).vm.$emit('nodes-change', [{ id: 'switch:s1', type: 'dimensions' }])

    expect(fitView).toHaveBeenCalledTimes(1)
  })
  it('marks the cables of the active part, as the drawing\'s selection', () => {
    const edges = [
      { id: 'cable:c1', source: 'machine:m0', target: 'switch:s1', class: 'is-cut' },
      { id: 'cable:c2', source: 'machine:m1', target: 'switch:s1' }
    ]
    const flow = mountCanvas(true, { edges, activeNode: 'machine:m0' }).findComponent(VueFlowStub)
    expect(flow.props('edges').map((e: any) => e.class)).toEqual(['is-cut is-active', ''])
  })

  it('keeps its text at one size on screen however small the drawing gets, and hides the second lines then', async () => {
    const wrapper = mountCanvas()
    const canvas = wrapper.get('.labinux-lab-canvas')
    expect(canvas.classes()).not.toContain('is-small')
    wrapper.findComponent(VueFlowStub).vm.$emit('viewport-change', { x: 0, y: 0, zoom: 0.5 })
    await flushPromises()
    expect(canvas.attributes('style')).toContain('--lab-zoom: 0.5')
    expect(canvas.classes()).toContain('is-small')
  })

  it('marks the cable whose ends the author may move, never when read only', () => {
    const edges = [{ id: 'cable:c1', source: 'machine:m0', target: 'switch:s1', data: { id: 'c1' } }, { id: 'cable:c2', source: 'machine:m1', target: 'switch:s1', data: { id: 'c2' } }]
    const movable = (readonly: boolean) => mountCanvas(readonly, { edges, pickedCable: 'c1' }).findComponent(VueFlowStub).props('edges').map((e: any) => e.data.movable)
    expect(movable(false)).toEqual([true, false])
    expect(movable(true)).toEqual([false, false])
  })
})
