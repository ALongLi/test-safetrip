import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Graph } from 'csr!@antv/x6'

// 详情浮层估算尺寸（用于防止出现在容器边缘时被裁切）
const NODE_TOOLTIP_WIDTH = 320
const NODE_TOOLTIP_HEIGHT = 210
const EDGE_TOOLTIP_WIDTH = 360
const EDGE_TOOLTIP_HEIGHT = 560
const TOOLTIP_OFFSET = 18
const GRAPH_MIN_SCALE = 0.3
const GRAPH_MAX_SCALE = 2
const GRAPH_ZOOM_STEP = 0.2

// 边默认 / 高亮样式
const EDGE_STYLE = {
  stroke: '#91caff',
  strokeWidth: 2,
  strokeOpacity: 0.75,
}
const EDGE_HOVER_STYLE = {
  stroke: '#1677ff',
  strokeWidth: 3.5,
  strokeOpacity: 1,
}
const NODE_ROLE_STYLES = {
  1: {
    label: '查询节点',
    fill: '#95de64',
    stroke: '#d7f7e1',
    color: '#ffffff',
    shadow: 'rgba(82, 196, 26, 0.35)',
  },
  2: {
    label: '目标节点',
    fill: '#1677ff',
    stroke: '#d6e4ff',
    color: '#ffffff',
    shadow: 'rgba(22, 119, 255, 0.38)',
  },
  3: {
    label: '桥接节点',
    fill: '#d9d9d9',
    stroke: '#ffffff',
    color: '#ffffff',
    shadow: 'rgba(0, 0, 0, 0.16)',
  },
}
const DEFAULT_NODE_ROLE_STYLE = {
  label: '其他节点',
  fill: '#69b1ff',
  stroke: '#ffffff',
  color: '#ffffff',
  shadow: 'rgba(105, 177, 255, 0.35)',
}
const NODE_ROLE_LEGEND = [
  { id: 1, label: NODE_ROLE_STYLES[1].label, color: NODE_ROLE_STYLES[1].fill },
  { id: 2, label: NODE_ROLE_STYLES[2].label, color: NODE_ROLE_STYLES[2].fill },
  { id: 3, label: NODE_ROLE_STYLES[3].label, color: NODE_ROLE_STYLES[3].fill },
]
const GRAPH_BACKGROUND_SIZE = 'cover'
const GRAPH_BACKGROUND_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="768" viewBox="0 0 1024 768" preserveAspectRatio="xMidYMid meet">
  <defs>
    <radialGradient id="centerGlow" cx="50%" cy="52%" r="58%">
      <stop offset="0%" stop-color="#dce9f8" stop-opacity="0.86"/>
      <stop offset="48%" stop-color="#edf5ff" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.18"/>
    </radialGradient>
    <linearGradient id="softShade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.1"/>
      <stop offset="34%" stop-color="#d9e5f2" stop-opacity="0.42"/>
      <stop offset="54%" stop-color="#f7fbff" stop-opacity="0.52"/>
      <stop offset="78%" stop-color="#cfdbe7" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.12"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="768" fill="#ffffff" fill-opacity="0.56"/>
  <ellipse cx="512" cy="384" rx="522" ry="365" fill="url(#centerGlow)"/>
  <path d="M105 58H919C988 145 1024 262 1024 384C1024 506 988 623 919 710H105C36 623 0 506 0 384C0 262 36 145 105 58Z" fill="url(#softShade)" opacity="0.58"/>
  <path d="M205 135H819C885 210 925 294 936 384C925 474 885 558 819 633H205C139 558 99 474 88 384C99 294 139 210 205 135Z" fill="#ffffff" opacity="0.28"/>
  <path d="M310 195H714C777 250 817 315 829 384C817 453 777 518 714 573H310C247 518 207 453 195 384C207 315 247 250 310 195Z" fill="#edf5ff" opacity="0.48"/>
</svg>`
const GRAPH_BACKGROUND_IMAGE = `url("data:image/svg+xml,${encodeURIComponent(
  GRAPH_BACKGROUND_SVG
)}")`

function normalizeNodeEncodeId(nodeEncodeId) {
  const id = Number(nodeEncodeId)
  return Number.isFinite(id) ? id : undefined
}

function getNodeDisplayLabel(node) {
  const nodeType = node?.nodeType || 'node'
  const index = Number(node?.nodeTypeIndex)
  if (!Number.isFinite(index)) return nodeType
  return `${nodeType}${String(index + 1).padStart(2, '0')}`
}

function getGraphNodeRoleStyle(nodeEncodeId) {
  return NODE_ROLE_STYLES[normalizeNodeEncodeId(nodeEncodeId)] || DEFAULT_NODE_ROLE_STYLE
}

function GraphNodeLegend() {
  return (
    <div
      style={{
        position: 'absolute',
        top: 18,
        left: 18,
        zIndex: 12,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        padding: '8px 12px',
        background: 'transparent',
        pointerEvents: 'none',
      }}>
     
      {NODE_ROLE_LEGEND.map((item) => (
        <div
          key={item.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
            color: '#1f1f1f',
            whiteSpace: 'nowrap',
          }}>
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              backgroundColor: item.color,
              border: '3px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 0 0 2px rgba(0, 0, 0, 0.08)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 9,
              fontWeight: 600,
              color: '#ffffff',
            }}>
            node
          </span>
          {item.label}
        </div>
      ))}
    </div>
  )
}

function GraphZoomControls({ zoomScale, onZoomIn, onZoomOut, onReset }) {
  const percent = Math.round((zoomScale || 1) * 100)
  const buttonStyle = {
    width: 34,
    height: 30,
    border: 'none',
    borderRight: '1px solid #f0f0f0',
    background: '#ffffff',
    color: '#1677ff',
    fontSize: 16,
    fontWeight: 600,
    cursor: 'pointer',
    lineHeight: '30px',
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: 18,
        right: 18,
        zIndex: 12,
        display: 'flex',
        alignItems: 'stretch',
        overflow: 'hidden',
        borderRadius: 8,
        border: '1px solid #d6e4ff',
        boxShadow: '0 4px 16px rgba(22, 119, 255, 0.12)',
        background: '#ffffff',
      }}
      onMouseDown={(e) => e.stopPropagation()}>
      <button
        type="button"
        title="放大"
        style={buttonStyle}
        onClick={onZoomIn}>
        +
      </button>
      <button
        type="button"
        title="缩小"
        style={buttonStyle}
        onClick={onZoomOut}>
        -
      </button>
      <button
        type="button"
        title="适配视图"
        style={{
          ...buttonStyle,
          width: 58,
          borderRight: 'none',
          fontSize: 12,
        }}
        onClick={onReset}>
        {percent}%
      </button>
    </div>
  )
}

/**
 * 计算每个节点到 rootId 的最短距离（阶数）及父节点。
 * 返回: { levels: { [encode]: number }, parent: { [encode]: encode } }
 */
function bfsLevels(nodes, edges, rootId) {
  const adj = {}
  nodes.forEach((n) => {
    adj[n.nodeEncode] = []
  })
  edges.forEach((e) => {
    if (adj[e.source]) adj[e.source].push(e.target)
    if (adj[e.target]) adj[e.target].push(e.source)
  })

  const levels = {}
  const parent = {}
  if (!rootId || !adj[rootId]) return { levels, parent }

  levels[rootId] = 0
  parent[rootId] = null
  const queue = [rootId]
  while (queue.length) {
    const cur = queue.shift()
    for (const nb of adj[cur]) {
      if (levels[nb] === undefined) {
        levels[nb] = levels[cur] + 1
        parent[nb] = cur
        queue.push(nb)
      }
    }
  }
  return { levels, parent }
}

// 节点尺寸与间距常量（与 getNodeStyle 保持一致）
const SIZE_0 = 124 // 0 阶（根节点）直径
const SIZE_1 = 102 // 1 阶节点直径
const SIZE_2 = 84 // 2 阶节点直径
const GAP_RING = 56 // 1 阶圆周上相邻节点之间的最小边缘间距
const GAP_PARENT_CHILD = 48 // 2 阶节点与 1 阶父节点之间的最小边缘间距
const GAP_SIBLING = 42 // 2 阶同一父节点下相邻兄弟节点之间的最小边缘间距

/**
 * 根据阶数做径向布局：
 * - 0 阶节点居中
 * - 1 阶节点围绕中心均匀分布（半径随节点数自适应，避免圆周上重叠）
 * - 2 阶节点围绕其 1 阶父节点向外延伸（半径与扇形角度随子节点数自适应）
 */
function computePositions({ nodes, rootId, levels, parent, width, height }) {
  const centerX = width / 2
  const centerY = height / 2

  const positions = {}

  if (rootId) {
    positions[rootId] = { x: centerX, y: centerY }
  }

  const firstLevel = nodes.filter((n) => levels[n.nodeEncode] === 1)
  const secondLevel = nodes.filter((n) => levels[n.nodeEncode] === 2)

  const firstCount = firstLevel.length

  // 为保证 1 阶节点在圆周上不重叠：
  // 两相邻节点中心之间的弦长 >= SIZE_1 + GAP_RING
  // => r1 >= (SIZE_1 + GAP_RING) / (2 * sin(π / n))
  const baseR1 = Math.min(width, height) * 0.32
  const minR1 =
    firstCount >= 2
      ? (SIZE_1 + GAP_RING) / (2 * Math.sin(Math.PI / firstCount))
      : 0
  const r1 = Math.max(baseR1, minR1)

  firstLevel.forEach((n, i) => {
    const angle =
      firstCount === 2
        ? [-Math.PI / 2, Math.PI / 6][i]
        : (2 * Math.PI * i) / Math.max(firstCount, 1) - Math.PI / 2
    positions[n.nodeEncode] = {
      x: centerX + r1 * Math.cos(angle),
      y: centerY + r1 * Math.sin(angle),
    }
  })

  const grouped = {}
  secondLevel.forEach((n) => {
    const p = parent[n.nodeEncode]
    if (!grouped[p]) grouped[p] = []
    grouped[p].push(n)
  })

  // 每个 1 阶父节点拥有的扇区角度（相邻 1 阶节点之间的扇形范围）
  const sectorPerParent = (2 * Math.PI) / Math.max(firstCount, 1)

  Object.entries(grouped).forEach(([pid, children]) => {
    const pPos = positions[pid]
    if (!pPos) return
    const dx = pPos.x - centerX
    const dy = pPos.y - centerY
    const baseAngle = Math.atan2(dy, dx)
    const total = children.length

    // 基础 r2：保证 2 阶节点与父节点圆心距离 >= (SIZE_1+SIZE_2)/2 + GAP_PARENT_CHILD
    const baseR2 = (SIZE_1 + SIZE_2) / 2 + GAP_PARENT_CHILD

    // 扇形张角：在父节点扇区内留出 80%，最多 90°，避免越界打扰邻居
    const spread = Math.min(sectorPerParent * 0.8, Math.PI / 2)

    // 若兄弟节点较多，根据兄弟最小间距计算所需 r2：
    // 弦长 >= SIZE_2 + GAP_SIBLING => r2 >= (SIZE_2+GAP_SIBLING)/(2*sin(Δ/2))
    const stepAngle = total > 1 ? spread / (total - 1) : 0
    const minR2ForSiblings =
      total > 1
        ? (SIZE_2 + GAP_SIBLING) / (2 * Math.sin(stepAngle / 2))
        : 0
    const r2 = Math.max(baseR2, minR2ForSiblings)

    children.forEach((n, idx) => {
      const offset =
        total === 1 ? 0 : (idx - (total - 1) / 2) * stepAngle
      const angle = baseAngle + offset
      positions[n.nodeEncode] = {
        x: pPos.x + r2 * Math.cos(angle),
        y: pPos.y + r2 * Math.sin(angle),
      }
    })
  })

  nodes.forEach((n, i) => {
    if (!positions[n.nodeEncode]) {
      positions[n.nodeEncode] = { x: 60 + (i % 10) * 100, y: height - 60 }
    }
  })

  return positions
}

function getNodeStyle(level, node) {
  const roleStyle = getGraphNodeRoleStyle(node?.nodeEncodeId)
  if (level === 0) {
    return {
      size: SIZE_0,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 5,
      color: roleStyle.color,
      fontSize: 16,
      fontWeight: 600,
      shadow: roleStyle.shadow,
      shadowBlur: 16,
    }
  }
  if (level === 1) {
    return {
      size: SIZE_1,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 4,
      color: roleStyle.color,
      fontSize: 14,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 10,
    }
  }
  if (level === 2) {
    return {
      size: SIZE_2,
      fill: roleStyle.fill,
      stroke: roleStyle.stroke,
      strokeWidth: 3,
      color: roleStyle.color,
      fontSize: 13,
      fontWeight: 500,
      shadow: roleStyle.shadow,
      shadowBlur: 8,
    }
  }
  return {
    size: SIZE_2,
    fill: '#d9d9d9',
    stroke: '#ffffff',
    strokeWidth: 2,
    color: '#595959',
    fontSize: 13,
    fontWeight: 500,
    shadow: 'rgba(0, 0, 0, 0.15)',
    shadowBlur: 6,
  }
}

/**
 * 粒子结构图组件（基于 AntV X6）
 * props:
 *  - data: { nodes: [...], edges: [...] }
 *  - rootId: 根节点 nodeEncode
 *  - levels: BFS 计算好的阶数映射 { [nodeEncode]: number }
 *  - parent: BFS 计算好的父节点映射 { [nodeEncode]: parentEncode }
 *  - height: 画布高度，默认 520
 *  - onEdgeClick: 点击边时的回调，参数为 { edge, sourceNode, targetNode }
 */
function GraphCanvas({
  data,
  rootId,
  levels,
  parent,
  height = 640,
  onEdgeClick,
}) {
  const containerRef = useRef(null)
  const graphContainerRef = useRef(null)
  const graphRef = useRef(null)
  const onEdgeClickRef = useRef(onEdgeClick)
  onEdgeClickRef.current = onEdgeClick
  const [zoomScale, setZoomScale] = useState(1)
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

  const syncZoomScale = useCallback(() => {
    const graph = graphRef.current
    if (!graph) return
    try {
      const scale = graph.zoom()
      if (Number.isFinite(scale)) {
        setZoomScale(scale)
      }
    } catch (_) {
      // ignore
    }
  }, [])

  const zoomGraph = useCallback(
    (delta) => {
      const graph = graphRef.current
      if (!graph) return
      try {
        graph.zoom(delta, {
          minScale: GRAPH_MIN_SCALE,
          maxScale: GRAPH_MAX_SCALE,
        })
        syncZoomScale()
      } catch (_) {
        // ignore
      }
    },
    [syncZoomScale]
  )

  const resetGraphZoom = useCallback(() => {
    const graph = graphRef.current
    if (!graph) return
    try {
      graph.zoomToFit({ padding: 48, maxScale: 1 })
      graph.centerContent()
      syncZoomScale()
    } catch (_) {
      // ignore
    }
  }, [syncZoomScale])

  const nodes = useMemo(() => data?.nodes || [], [data])
  const edges = useMemo(() => data?.edges || [], [data])

  // 以 nodeEncode 索引节点，用于查询边的 source/target 节点详情
  const nodeMap = useMemo(() => {
    const map = new Map()
    nodes.forEach((n) => map.set(n.nodeEncode, n))
    return map
  }, [nodes])

  useEffect(() => {
    if (!containerRef.current) return
    if (!graphContainerRef.current) return
    if (!nodes.length) return

    const width = containerRef.current.clientWidth || 800

    if (graphRef.current) {
      try {
        graphRef.current.dispose()
      } catch (_) {
        // 与 React 卸载竞态时 dispose 可能抛错，忽略
      }
      graphRef.current = null
    }

    const graph = new Graph({
      container: graphContainerRef.current,
      width,
      height,
      background: { color: 'transparent' },
      interacting: { nodeMovable: true, edgeMovable: false },
      panning: { enabled: true },
      mousewheel: {
        enabled: true,
        modifiers: ['ctrl', 'meta'],
        minScale: GRAPH_MIN_SCALE,
        maxScale: GRAPH_MAX_SCALE,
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

    const positions = computePositions({
      nodes,
      rootId,
      levels,
      parent,
      width,
      height,
    })

    // 添加节点
    nodes.forEach((n) => {
      const lv = levels[n.nodeEncode]
      const style = getNodeStyle(lv, n)
      const pos = positions[n.nodeEncode] || { x: width / 2, y: height / 2 }
      graph.addNode({
        id: n.nodeEncode,
        shape: 'circle',
        x: pos.x - style.size / 2,
        y: pos.y - style.size / 2,
        width: style.size,
        height: style.size,
        label: getNodeDisplayLabel(n),
        zIndex: lv === 0 ? 10 : lv === 1 ? 5 : 2,
        attrs: {
          body: {
            fill: style.fill,
            stroke: style.stroke,
            strokeWidth: style.strokeWidth,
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
            textWrap: {
              width: style.size - 18,
              ellipsis: true,
              breakWord: true,
            },
          },
        },
        data: n,
      })
    })

    // 添加边
    edges.forEach((e, idx) => {
      if (!graph.getCellById(e.source) || !graph.getCellById(e.target)) return
      graph.addEdge({
        id: `edge-${idx}-${e.source}-${e.target}`,
        source: e.source,
        target: e.target,
        attrs: {
          line: {
            ...EDGE_STYLE,
            targetMarker: null,
          },
        },
        zIndex: 0,
        data: e,
      })
    })

    // 自适应缩放，保证所有节点落在可视区域内，并预留一定边距
    try {
      graph.zoomToFit({ padding: 48, maxScale: 1 })
      graph.centerContent()
      syncZoomScale()
    } catch (_) {
      // ignore
    }

    // 鼠标悬浮显示详情（节点 / 边）
    const computeTooltipPos = (e, tooltipW, tooltipH) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return { x: 0, y: 0 }
      let x = e.clientX - rect.left + TOOLTIP_OFFSET
      let y = e.clientY - rect.top + TOOLTIP_OFFSET
      if (x + tooltipW > rect.width) {
        x = e.clientX - rect.left - tooltipW - TOOLTIP_OFFSET
      }
      if (y + tooltipH > rect.height) {
        y = Math.max(8, rect.height - tooltipH - 8)
      }
      return { x: Math.max(8, x), y: Math.max(8, y) }
    }

    // ---- 节点 hover ----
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
          ? { ...prev, data: node.getData(), x: pos.x, y: pos.y }
          : prev
      )
    }
    const handleNodeLeave = () =>
      scheduleHideTooltip()

    // ---- 边 hover ----
    const highlightEdge = (edge) => {
      edge.attr('line/stroke', EDGE_HOVER_STYLE.stroke)
      edge.attr('line/strokeWidth', EDGE_HOVER_STYLE.strokeWidth)
      edge.attr('line/strokeOpacity', EDGE_HOVER_STYLE.strokeOpacity)
      edge.setZIndex(1)
    }
    const resetEdge = (edge) => {
      edge.attr('line/stroke', EDGE_STYLE.stroke)
      edge.attr('line/strokeWidth', EDGE_STYLE.strokeWidth)
      edge.attr('line/strokeOpacity', EDGE_STYLE.strokeOpacity)
      edge.setZIndex(0)
    }
    const isVirtualEdge = (edge) => edge.getData()?.isVirtual === true

    const buildEdgeHoverInfo = (e, edge) => {
      const pos = computeTooltipPos(e, EDGE_TOOLTIP_WIDTH, EDGE_TOOLTIP_HEIGHT)
      const edgeData = edge.getData() || {}
      const sourceId = edge.getSourceCellId()
      const targetId = edge.getTargetCellId()
      return {
        type: 'edge',
        data: edgeData,
        sourceNode: nodeMap.get(sourceId) || null,
        targetNode: nodeMap.get(targetId) || null,
        x: pos.x,
        y: pos.y,
      }
    }
    const handleEdgeEnter = ({ e, edge }) => {
      if (isVirtualEdge(edge)) return
      tooltipHoveredRef.current = false
      clearHideTooltipTimer()
      highlightEdge(edge)
      setHoverInfo(buildEdgeHoverInfo(e, edge))
    }
    const handleEdgeMove = ({ e, edge }) => {
      if (isVirtualEdge(edge)) return
      setHoverInfo((prev) =>
        prev && prev.type === 'edge' ? buildEdgeHoverInfo(e, edge) : prev
      )
    }
    const handleEdgeLeave = ({ edge }) => {
      if (isVirtualEdge(edge)) return
      resetEdge(edge)
      scheduleHideTooltip()
    }
    const handleEdgeClick = ({ edge }) => {
      const edgeData = edge.getData() || {}
      const sourceId = edge.getSourceCellId()
      const targetId = edge.getTargetCellId()
      onEdgeClickRef.current?.({
        edge: edgeData,
        sourceNode: nodeMap.get(sourceId) || null,
        targetNode: nodeMap.get(targetId) || null,
      })
    }

    const handleBlankClick = () => {
      graph.getEdges().forEach(resetEdge)
      hideTooltip()
    }
    const handleScale = () => {
      syncZoomScale()
    }

    graph.on('node:mouseenter', handleNodeEnter)
    graph.on('node:mousemove', handleNodeMove)
    graph.on('node:mouseleave', handleNodeLeave)
    graph.on('edge:mouseenter', handleEdgeEnter)
    graph.on('edge:mousemove', handleEdgeMove)
    graph.on('edge:mouseleave', handleEdgeLeave)
    graph.on('edge:click', handleEdgeClick)
    graph.on('blank:click', handleBlankClick)
    graph.on('scale', handleScale)

    return () => {
      clearHideTooltipTimer()
      setHoverInfo(null)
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
    rootId,
    levels,
    parent,
    height,
    nodeMap,
    clearHideTooltipTimer,
    hideTooltip,
    scheduleHideTooltip,
    syncZoomScale,
  ])

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height,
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
      <GraphNodeLegend />
      <GraphZoomControls
        zoomScale={zoomScale}
        onZoomIn={() => zoomGraph(GRAPH_ZOOM_STEP)}
        onZoomOut={() => zoomGraph(-GRAPH_ZOOM_STEP)}
        onReset={resetGraphZoom}
      />
      {hoverInfo?.type === 'node' && (
        <NodeTooltip
          node={hoverInfo.data}
          x={hoverInfo.x}
          y={hoverInfo.y}
          onMouseEnter={handleTooltipMouseEnter}
          onMouseLeave={handleTooltipMouseLeave}
        />
      )}
      {hoverInfo?.type === 'edge' && (
        <EdgeTooltip
          edge={hoverInfo.data}
          sourceNode={hoverInfo.sourceNode}
          targetNode={hoverInfo.targetNode}
          x={hoverInfo.x}
          y={hoverInfo.y}
          onMouseEnter={handleTooltipMouseEnter}
          onMouseLeave={handleTooltipMouseLeave}
        />
      )}
    </div>
  )
}

// ---- 浮层样式工具 ----
const tooltipWrapStyle = (x, y, width) => ({
  position: 'absolute',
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
  zIndex: 20,
  fontSize: 13,
  color: '#262626',
  lineHeight: 1.8,
  maxHeight: 'calc(100% - 16px)',
  overflow: 'hidden',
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

export {
  bfsLevels,
  getNodeDisplayLabel,
  getGraphNodeRoleStyle,
  GraphNodeLegend,
  GRAPH_BACKGROUND_IMAGE,
  GRAPH_BACKGROUND_SIZE,
  NODE_ROLE_LEGEND,
}
export default GraphCanvas
