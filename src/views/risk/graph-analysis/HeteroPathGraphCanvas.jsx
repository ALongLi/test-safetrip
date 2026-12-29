import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Graph } from 'csr!@antv/x6'

import {
  getNodeDisplayLabel,
  getGraphNodeRoleStyle,
  GRAPH_BACKGROUND_IMAGE,
  GRAPH_BACKGROUND_SIZE,
} from './GraphCanvas'

// 详情浮层尺寸（与同构图 GraphCanvas 一致）
const NODE_TOOLTIP_WIDTH = 320
const NODE_TOOLTIP_HEIGHT = 210
const EDGE_TOOLTIP_WIDTH = 360
const EDGE_TOOLTIP_HEIGHT = 560
const TOOLTIP_OFFSET = 18

/** 与 findPath 接口 body.edges 一致：含 isVirtual、edgeType */
const EDGE_STYLE = {
  stroke: '#91caff',
  strokeWidth: 2,
  strokeOpacity: 0.85,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
}
const EDGE_VIRTUAL_STYLE = {
  stroke: '#faad14',
  strokeWidth: 2,
  strokeDasharray: '6 4',
  strokeOpacity: 0.9,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
}
const EDGE_HOVER_STYLE = {
  stroke: '#1677ff',
  strokeWidth: 3.5,
  strokeOpacity: 1,
}
const HETERO_NODE_TYPE_PALETTE = [
  '#13c2c2',
  '#722ed1',
  '#fa8c16',
  '#eb2f96',
  '#2f54eb',
  '#faad14',
  '#a0d911',
  '#f5222d',
]

function enc(n) {
  return String(n?.nodeEncode ?? '')
}

function isValidNodeEncodeId(nodeEncodeId) {
  if (nodeEncodeId === null || nodeEncodeId === undefined || nodeEncodeId === '') {
    return false
  }
  const id = Number(nodeEncodeId)
  return Number.isFinite(id)
}

function hashText(text) {
  return String(text || '').split('').reduce((hash, char) => {
    return (hash * 31 + char.charCodeAt(0)) >>> 0
  }, 0)
}

function hexToRgb(hex) {
  const value = hex.replace('#', '')
  const parsed = parseInt(value, 16)
  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  }
}

function getHeteroNodeTypeStyle(nodeType, nodeTypeColorMap) {
  const key = nodeType || 'unknown'
  const fill =
    nodeTypeColorMap?.get(key) ||
    HETERO_NODE_TYPE_PALETTE[hashText(key) % HETERO_NODE_TYPE_PALETTE.length]
  const rgb = hexToRgb(fill)
  return {
    fill,
    stroke: '#ffffff',
    color: '#ffffff',
    shadow: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.35)`,
  }
}

function getHeteroNodeColorStyle(nodeData, nodeTypeColorMap) {
  if (isValidNodeEncodeId(nodeData?.nodeEncodeId)) {
    return getGraphNodeRoleStyle(nodeData.nodeEncodeId)
  }
  return getHeteroNodeTypeStyle(nodeData?.nodeType, nodeTypeColorMap)
}

/** 最大节点外径（与 getNodeStyleByType 中端点 96 + 描边/阴影余量） */
const HETERO_LAYOUT_MIN_CELL = 112
const HETERO_PAD = 56

function sortMiddleNodes(nodes) {
  return [...nodes].sort((a, b) => {
    const typeCompare = String(a.nodeType || '').localeCompare(
      String(b.nodeType || '')
    )
    if (typeCompare !== 0) return typeCompare

    const indexA = Number(a.nodeTypeIndex)
    const indexB = Number(b.nodeTypeIndex)
    if (Number.isFinite(indexA) && Number.isFinite(indexB) && indexA !== indexB) {
      return indexA - indexB
    }

    return String(a.nodeId || '').localeCompare(String(b.nodeId || ''))
  })
}

function assignMiddleColumnY(nodes, positions, x, centerY, graphHeight) {
  const count = nodes.length
  if (!count) return

  const minY = HETERO_PAD
  const maxY = graphHeight - HETERO_PAD
  const spacing = HETERO_LAYOUT_MIN_CELL
  const totalHeight = Math.max(0, (count - 1) * spacing)
  let startY = centerY - totalHeight / 2

  if (startY < minY) startY = minY
  if (startY + totalHeight > maxY && count > 1) {
    startY = minY
  }

  nodes.forEach((node, index) => {
    positions[enc(node)] = {
      x,
      y: count === 1 ? centerY : startY + index * spacing,
    }
  })
}

/**
 * 介质节点：头尾节点固定在左右两侧，其余节点统一在中间一列从上到下排列；
 * 节点多时增高画布，交给 X6 zoomToFit 缩放到可视区。
 * @returns {{ positions: Record<string, {x:number,y:number}>, graphHeight: number }}
 */
function computeHeteroLayout(nodes, edges, leftEncode, rightEncode, width, baseHeight) {
  void edges
  const le = String(leftEncode)
  const re = String(rightEncode)

  const endpointLeftX = width * 0.06
  const endpointRightX = width * 0.94
  const middleColumnX = width * 0.5

  const positions = {}
  const internals = sortMiddleNodes(
    nodes.filter((n) => {
      const e = enc(n)
      return e && e !== le && e !== re
    })
  )

  const n = internals.length
  const graphHeight = Math.max(
    baseHeight,
    n * HETERO_LAYOUT_MIN_CELL + 2 * HETERO_PAD
  )
  const centerY = graphHeight / 2

  if (n === 0) {
    positions[le] = { x: endpointLeftX, y: centerY }
    positions[re] = { x: endpointRightX, y: centerY }
    return { positions, graphHeight }
  }

  positions[le] = { x: endpointLeftX, y: centerY }
  positions[re] = { x: endpointRightX, y: centerY }
  assignMiddleColumnY(internals, positions, middleColumnX, centerY, graphHeight)

  return { positions, graphHeight }
}

/** 介质：body.nodes 中除路径两端点外的节点（与 findPath 子图语义一致） */
export function getHeteroMediaNodes(nodes, leftEncode, rightEncode) {
  const le = String(leftEncode)
  const re = String(rightEncode)
  return nodes.filter((n) => {
    const e = enc(n)
    return e && e !== le && e !== re
  })
}

/** 弹窗标题：关联介质个数 + 按 nodeType 统计 */
export function buildHeteroSummary(nodes, edges, leftEncode, rightEncode) {
  void edges
  const media = getHeteroMediaNodes(nodes, leftEncode, rightEncode)
  const byType = {}
  for (const n of media) {
    const t = n.nodeType || 'unknown'
    byType[t] = (byType[t] || 0) + 1
  }
  const total = media.length
  const parts = Object.keys(byType)
    .sort()
    .map((t) => `${t}${byType[t]}个`)
  if (!parts.length) return '关联介质个数0个'
  return `关联介质个数${total}个：${parts.join('，')}`
}

function getNodeStyleByType(nodeData, isEndpoint, nodeTypeColorMap) {
  const roleStyle = getHeteroNodeColorStyle(nodeData, nodeTypeColorMap)
  if (isEndpoint) {
    return {
      size: 96,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 4,
      color: roleStyle.color,
      fontSize: 12,
      fontWeight: 600,
      shadow: roleStyle.shadow,
      shadowBlur: 14,
      zIndex: 8,
    }
  }
  const t = nodeData?.nodeType || ''
  if (t === 'user_id') {
    return {
      size: 82,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 11,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 8,
      zIndex: 5,
    }
  }
  if (t === 'client_id') {
    return {
      size: 82,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 11,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 10,
      zIndex: 5,
    }
  }
  if (t === 'contact_email' || t === 'binded_email_c') {
    return {
      size: 82,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 11,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 10,
      zIndex: 5,
    }
  }
  if (t === 'contact_phone_c' || t === 'card_no_ref_id') {
    return {
      size: 80,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 11,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 8,
      zIndex: 5,
    }
  }
  if (t === 'vid' || t === 'device_chloro_fp') {
    return {
      size: 80,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 11,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 8,
      zIndex: 5,
    }
  }
  return {
    size: 78,
    fill: roleStyle.fill,
    stroke: roleStyle.stroke,
    strokeWidth: 3,
    color: roleStyle.color,
    fontSize: 11,
    fontWeight: 500,
    shadow: roleStyle.shadow,
    shadowBlur: 8,
    zIndex: 5,
  }
}

/**
 * 异构图 / 介质图：按 findPath 返回的 body（nodes、edges，边含 isVirtual、edgeType）全量绘制
 */
function HeteroPathGraphCanvas({
  data,
  leftNode,
  rightNode,
  height = 440,
  homogeneousNodes = [],
}) {
  const containerRef = useRef(null)
  const graphContainerRef = useRef(null)
  const graphRef = useRef(null)
  const [layoutHeight, setLayoutHeight] = useState(height)
  // { type: 'node' | 'edge', data, sourceNode?, targetNode?, x, y }
  const [hoverInfo, setHoverInfo] = useState(null)
  const hideTooltipTimerRef = useRef(null)
  const tooltipHoveredRef = useRef(false)

  const clearHideTooltipTimer = useCallback(() => {
    if (hideTooltipTimerRef.current) {
      clearTimeout(hideTooltipTimerRef.current)
      hideTooltipTimerRef.current = null
    }
  }, [])

  const hideTooltip = useCallback(() => {
    clearHideTooltipTimer()
    tooltipHoveredRef.current = false
    setHoverInfo(null)
  }, [clearHideTooltipTimer])

  const scheduleHideTooltip = useCallback(
    (delay = 160) => {
      clearHideTooltipTimer()
      hideTooltipTimerRef.current = setTimeout(() => {
        hideTooltipTimerRef.current = null
        if (!tooltipHoveredRef.current) {
          setHoverInfo(null)
        }
      }, delay)
    },
    [clearHideTooltipTimer]
  )

  const handleTooltipMouseEnter = useCallback(() => {
    tooltipHoveredRef.current = true
    clearHideTooltipTimer()
  }, [clearHideTooltipTimer])

  const handleTooltipMouseLeave = useCallback(() => {
    tooltipHoveredRef.current = false
    hideTooltip()
  }, [hideTooltip])

  const nodes = useMemo(() => data?.nodes || [], [data])
  const edges = useMemo(() => data?.edges || [], [data])

  const nodeMap = useMemo(() => {
    const map = new Map()
    nodes.forEach((n) => {
      const e = enc(n)
      if (e && !map.has(e)) map.set(e, n)
    })
    return map
  }, [nodes])

  const homogeneousNodeMap = useMemo(() => {
    const map = new Map()
    homogeneousNodes.forEach((n) => {
      const e = enc(n)
      if (e && !map.has(e)) map.set(e, n)
    })
    return map
  }, [homogeneousNodes])

  const nodeTypeColorMap = useMemo(() => {
    const map = new Map()
    const usedColors = new Set()
    nodes.forEach((node) => {
      const type = node?.nodeType || 'unknown'
      if (map.has(type)) return
      const index = map.size
      let color = HETERO_NODE_TYPE_PALETTE[index % HETERO_NODE_TYPE_PALETTE.length]
      if (usedColors.has(color)) {
        color = HETERO_NODE_TYPE_PALETTE[
          hashText(type) % HETERO_NODE_TYPE_PALETTE.length
        ]
      }
      map.set(type, color)
      usedColors.add(color)
    })
    return map
  }, [nodes])

  useEffect(() => {
    if (!containerRef.current) return
    if (!graphContainerRef.current) return
    if (!leftNode?.nodeEncode || !rightNode?.nodeEncode) return

    const width = containerRef.current.clientWidth || 880
    const le = String(leftNode.nodeEncode)
    const re = String(rightNode.nodeEncode)

    const { positions, graphHeight } = computeHeteroLayout(
      nodes,
      edges,
      le,
      re,
      width,
      height
    )
    setLayoutHeight(graphHeight)

    if (graphRef.current) {
      try {
        graphRef.current.dispose()
      } catch (_) {
        // 弹窗关闭与 React 卸载竞态时可能抛错
      }
      graphRef.current = null
    }

    const graph = new Graph({
      container: graphContainerRef.current,
      width,
      height: graphHeight,
      background: { color: 'transparent' },
      interacting: { nodeMovable: false, edgeMovable: false },
      panning: { enabled: true },
      mousewheel: {
        enabled: true,
        modifiers: ['ctrl', 'meta'],
        minScale: 0.25,
        maxScale: 2,
      },
      connecting: {
        allowBlank: false,
        allowLoop: false,
        allowNode: false,
        allowEdge: false,
      },
      highlighting: { magnetAvailable: null },
    })
    graphRef.current = graph

    const inheritHomogeneousNodeStyle = (nodeData) => {
      const sameNode = homogeneousNodeMap.get(enc(nodeData))
      if (!sameNode) return nodeData
      return {
        ...nodeData,
        nodeEncodeId: nodeData?.nodeEncodeId ?? sameNode.nodeEncodeId,
      }
    }

    const nodeMapForEvents = new Map()
    nodeMap.forEach((node, nodeEncode) => {
      nodeMapForEvents.set(nodeEncode, inheritHomogeneousNodeStyle(node))
    })
    const leftFromData = nodeMapForEvents.get(le)
    const rightFromData = nodeMapForEvents.get(re)
    const left = leftFromData
      ? {
          ...leftNode,
          ...leftFromData,
          nodeEncodeId:
            leftFromData.nodeEncodeId ??
            homogeneousNodeMap.get(le)?.nodeEncodeId ??
            leftNode?.nodeEncodeId,
        }
      : inheritHomogeneousNodeStyle(leftNode)
    const right = rightFromData
      ? {
          ...rightNode,
          ...rightFromData,
          nodeEncodeId:
            rightFromData.nodeEncodeId ??
            homogeneousNodeMap.get(re)?.nodeEncodeId ??
            rightNode?.nodeEncodeId,
        }
      : inheritHomogeneousNodeStyle(rightNode)
    if (!nodeMapForEvents.has(le)) nodeMapForEvents.set(le, left)
    if (!nodeMapForEvents.has(re)) nodeMapForEvents.set(re, right)

    const addCircleNode = (nodeData, isEndpoint) => {
      const id = enc(nodeData)
      if (!id || !positions[id]) return
      const style = getNodeStyleByType(nodeData, isEndpoint, nodeTypeColorMap)
      const pos = positions[id]
      graph.addNode({
        id,
        shape: 'circle',
        x: pos.x - style.size / 2,
        y: pos.y - style.size / 2,
        width: style.size,
        height: style.size,
        label: getNodeDisplayLabel(nodeData),
        zIndex: style.zIndex,
        attrs: {
          body: {
            fill: style.fill,
            stroke: style.stroke,
            strokeWidth: style.strokeWidth,
            cursor: 'default',
            filter: {
              name: 'dropShadow',
              args: {
                dx: 0,
                dy: 2,
                blur: style.shadowBlur,
                color: style.shadow,
              },
            },
          },
          label: {
            fill: style.color,
            fontSize: style.fontSize,
            fontWeight: style.fontWeight,
            cursor: 'move',
            textWrap: {
              width: style.size - 12,
              ellipsis: true,
              breakWord: true,
            },
          },
        },
        data: nodeData,
      })
    }

    addCircleNode(left, true)
    addCircleNode(right, true)
    const seenMid = new Set()
    for (const n of nodes) {
      const e = enc(n)
      if (!e || e === le || e === re || seenMid.has(e)) continue
      seenMid.add(e)
      addCircleNode(nodeMapForEvents.get(e) || inheritHomogeneousNodeStyle(n), false)
    }

    const nodeSet = new Set([...nodeMapForEvents.keys(), le, re])
    let edgeIdx = 0
    for (const e of edges) {
      if (!e?.source || !e?.target) continue
      const s = String(e.source)
      const t = String(e.target)
      if (!nodeSet.has(s) || !nodeSet.has(t)) continue
      if (!graph.getCellById(s) || !graph.getCellById(t)) continue

      const isVirtual = e.isVirtual === true
      const lineStyle = isVirtual ? EDGE_VIRTUAL_STYLE : EDGE_STYLE
      const edgeId = `hetero-edge-${edgeIdx++}-${s}-${t}`

      graph.addEdge({
        id: edgeId,
        source: s,
        target: t,
        attrs: {
          line: {
            ...lineStyle,
            targetMarker: null,
          },
        },
        zIndex: 0,
        data: e,
      })
    }

    try {
      graph.zoomToFit({ padding: 36, maxScale: 1 })
      graph.centerContent()
    } catch (_) {
      // ignore
    }

    const computeTooltipPos = (evt, tooltipW, tooltipH) => {
      const viewportWidth =
        window.innerWidth || document.documentElement.clientWidth
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight
      let x = evt.clientX + TOOLTIP_OFFSET
      let y = evt.clientY + TOOLTIP_OFFSET
      if (x + tooltipW > viewportWidth) {
        x = evt.clientX - tooltipW - TOOLTIP_OFFSET
      }
      if (y + tooltipH > viewportHeight) {
        y = evt.clientY - tooltipH - TOOLTIP_OFFSET
      }
      return {
        x: Math.max(8, x),
        y: Math.max(8, y),
      }
    }

    const highlightEdge = (edge) => {
      edge.attr('line/stroke', EDGE_HOVER_STYLE.stroke)
      edge.attr('line/strokeWidth', EDGE_HOVER_STYLE.strokeWidth)
      edge.attr('line/strokeOpacity', EDGE_HOVER_STYLE.strokeOpacity)
      const d = edge.getData() || {}
      if (d.isVirtual === true) {
        edge.attr('line/strokeDasharray', EDGE_VIRTUAL_STYLE.strokeDasharray)
      } else {
        edge.attr('line/strokeDasharray', null)
      }
      edge.setZIndex(1)
    }

    const resetEdge = (edge) => {
      const d = edge.getData() || {}
      const isVirtual = d.isVirtual === true
      const base = isVirtual ? EDGE_VIRTUAL_STYLE : EDGE_STYLE
      edge.attr('line/stroke', base.stroke)
      edge.attr('line/strokeWidth', base.strokeWidth)
      edge.attr('line/strokeOpacity', base.strokeOpacity)
      if (isVirtual) {
        edge.attr('line/strokeDasharray', base.strokeDasharray)
      } else {
        edge.attr('line/strokeDasharray', null)
      }
      edge.setZIndex(0)
    }

    const handleNodeEnter = ({ e, node }) => {
      tooltipHoveredRef.current = false
      clearHideTooltipTimer()
      const pos = computeTooltipPos(e, NODE_TOOLTIP_WIDTH, NODE_TOOLTIP_HEIGHT)
      setHoverInfo({
        type: 'node',
        data: node.getData(),
        x: pos.x,
        y: pos.y,
      })
    }
    const handleNodeMove = ({ e, node }) => {
      const pos = computeTooltipPos(e, NODE_TOOLTIP_WIDTH, NODE_TOOLTIP_HEIGHT)
      setHoverInfo((prev) =>
        prev && prev.type === 'node'
          ? {
              ...prev,
              data: node.getData(),
              x: pos.x,
              y: pos.y,
            }
          : prev
      )
    }
    const handleNodeLeave = () =>
      scheduleHideTooltip()

    const buildEdgeHoverInfo = (evt, edge) => {
      const pos = computeTooltipPos(evt, EDGE_TOOLTIP_WIDTH, EDGE_TOOLTIP_HEIGHT)
      const edgeData = edge.getData() || {}
      const sourceId = edge.getSourceCellId()
      const targetId = edge.getTargetCellId()
      return {
        type: 'edge',
        data: edgeData,
        sourceNode: nodeMapForEvents.get(sourceId) || null,
        targetNode: nodeMapForEvents.get(targetId) || null,
        x: pos.x,
        y: pos.y,
      }
    }
    const handleEdgeEnter = ({ e, edge }) => {
      tooltipHoveredRef.current = false
      clearHideTooltipTimer()
      highlightEdge(edge)
      setHoverInfo(buildEdgeHoverInfo(e, edge))
    }
    const handleEdgeMove = ({ e, edge }) => {
      setHoverInfo((prev) =>
        prev && prev.type === 'edge' ? buildEdgeHoverInfo(e, edge) : prev
      )
    }
    const handleEdgeLeave = ({ edge }) => {
      resetEdge(edge)
      scheduleHideTooltip()
    }

    const handleBlankClick = () => {
      graph.getEdges().forEach(resetEdge)
      hideTooltip()
    }

    graph.on('node:mouseenter', handleNodeEnter)
    graph.on('node:mousemove', handleNodeMove)
    graph.on('node:mouseleave', handleNodeLeave)
    graph.on('edge:mouseenter', handleEdgeEnter)
    graph.on('edge:mousemove', handleEdgeMove)
    graph.on('edge:mouseleave', handleEdgeLeave)
    graph.on('blank:click', handleBlankClick)

    return () => {
      clearHideTooltipTimer()
      setHoverInfo(null)
      graph.off('node:mouseenter', handleNodeEnter)
      graph.off('node:mousemove', handleNodeMove)
      graph.off('node:mouseleave', handleNodeLeave)
      graph.off('edge:mouseenter', handleEdgeEnter)
      graph.off('edge:mousemove', handleEdgeMove)
      graph.off('edge:mouseleave', handleEdgeLeave)
      graph.off('blank:click', handleBlankClick)
      try {
        graph.dispose()
      } catch (_) {
        // 同上
      }
      graphRef.current = null
    }
  }, [
    nodes,
    edges,
    leftNode,
    rightNode,
    height,
    nodeMap,
    homogeneousNodeMap,
    nodeTypeColorMap,
    clearHideTooltipTimer,
    hideTooltip,
    scheduleHideTooltip,
  ])

  const tooltipRoot =
    typeof document === 'undefined'
      ? null
      : document.fullscreenElement || document.body

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: layoutHeight,
        minHeight: height,
        backgroundColor: 'rgba(255, 255, 255, 0.72)',
        backgroundImage: GRAPH_BACKGROUND_IMAGE,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundSize: GRAPH_BACKGROUND_SIZE,
        borderRadius: 4,
        overflow: 'hidden',
      }}>
      <div
        ref={graphContainerRef}
        style={{
          width: '100%',
          height: '100%',
        }}
      />
      {tooltipRoot &&
        hoverInfo?.type === 'node' &&
        createPortal(
          <NodeTooltip
            node={hoverInfo.data}
            x={hoverInfo.x}
            y={hoverInfo.y}
            onMouseEnter={handleTooltipMouseEnter}
            onMouseLeave={handleTooltipMouseLeave}
          />,
          tooltipRoot
        )}
      {tooltipRoot &&
        hoverInfo?.type === 'edge' &&
        createPortal(
          <EdgeTooltip
            edge={hoverInfo.data}
            sourceNode={hoverInfo.sourceNode}
            targetNode={hoverInfo.targetNode}
            x={hoverInfo.x}
            y={hoverInfo.y}
            onMouseEnter={handleTooltipMouseEnter}
            onMouseLeave={handleTooltipMouseLeave}
          />,
          tooltipRoot
        )}
    </div>
  )
}

// ---- 浮层（与同构图 GraphCanvas 一致）----
const tooltipWrapStyle = (x, y, width) => ({
  position: 'fixed',
  left: x,
  top: y,
  width,
  padding: '14px 18px 16px',
  background: '#ffffff',
  borderRadius: 10,
  border: '1px solid #e6f4ff',
  boxShadow: '0 6px 24px rgba(22, 119, 255, 0.15)',
  pointerEvents: 'auto',
  userSelect: 'text',
  zIndex: 10000,
  fontSize: 13,
  color: '#262626',
  lineHeight: 1.8,
  overflow: 'visible',
})

function DetailRow({ label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 4 }}>
      <span
        style={{
          color: '#8c8c8c',
          flex: '0 0 auto',
          whiteSpace: 'nowrap',
        }}>
        {label}：
      </span>
      <span
        style={{
          color: '#262626',
          flex: 1,
          wordBreak: 'break-all',
        }}>
        {value || '-'}
      </span>
    </div>
  )
}

function SectionTitle({ children, primary }) {
  return (
    <div
      style={{
        fontSize: primary ? 15 : 14,
        fontWeight: 600,
        marginBottom: 8,
        paddingBottom: primary ? 8 : 0,
        borderBottom: primary ? '1px solid #f0f0f0' : 'none',
        color: '#1f1f1f',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
      {!primary && (
        <span
          style={{
            display: 'inline-block',
            width: 3,
            height: 14,
            background: '#1677ff',
            borderRadius: 2,
          }}
        />
      )}
      {children}
    </div>
  )
}

function NodeTooltip({ node, x, y, onMouseEnter, onMouseLeave }) {
  if (!node) return null
  return (
    <div
      style={tooltipWrapStyle(x, y, NODE_TOOLTIP_WIDTH)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}>
      <SectionTitle primary>节点详情</SectionTitle>
      <DetailRow label="节点编码" value={node.nodeEncode} />
     
      <DetailRow label="节点类型" value={node.nodeType} />
      <DetailRow label="节点值" value={node.nodeId} />
      <DetailRow label="节点创建时间" value={node.createTime} />
      <DetailRow label="节点更新时间" value={node.updateTime} />
    </div>
  )
}

function EdgeTooltip({
  edge,
  sourceNode,
  targetNode,
  x,
  y,
  onMouseEnter,
  onMouseLeave,
}) {
  if (!edge) return null
  const renderNodeBlock = (title, node) => (
    <>
      <SectionTitle>{title}</SectionTitle>
      <div style={{ marginBottom: 12 }}>
        <DetailRow label="节点编码" value={node?.nodeEncode} />
        <DetailRow label="节点类型" value={node?.nodeType} />
        <DetailRow label="节点值" value={node?.nodeId} />
        <DetailRow label="节点创建时间" value={node?.createTime} />
        <DetailRow label="节点更新时间" value={node?.updateTime} />
      </div>
    </>
  )
  return (
    <div
      style={tooltipWrapStyle(x, y, EDGE_TOOLTIP_WIDTH)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}>
      <SectionTitle primary>边详情</SectionTitle>
      <div style={{ marginBottom: 12 }}>
        <DetailRow label="边类型" value={edge.edgeType} />
       
        <DetailRow label="边创建时间" value={edge.createTime} />
        <DetailRow label="边更新时间" value={edge.updateTime} />
      </div>
      <div
        style={{
          fontSize: 14,
          fontWeight: 600,
          color: '#1f1f1f',
          marginBottom: 10,
          paddingBottom: 8,
          borderBottom: '1px solid #f0f0f0',
        }}>
        边的节点信息
      </div>
      {renderNodeBlock('起始节点信息', sourceNode)}
      {renderNodeBlock('目标节点信息', targetNode)}
    </div>
  )
}

export default HeteroPathGraphCanvas
