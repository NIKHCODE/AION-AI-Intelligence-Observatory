
"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Command,
  FileSearch,
  Filter,
  Globe2,
  Layers3,
  LoaderCircle,
  Network,
  PanelRightClose,
  Search,
  Shield,
  Sparkles,
  Target,
  X,
  Zap,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

type Evidence = {
  source_title: string;
  source_url: string;
  evidence: string;
};

type GraphNode = {
  id: string;
  name: string;
  entity_type: string;
  description: string;
  aliases: string[];
  evidence: Evidence[];
};

type GraphEdge = {
  id: string;
  source: string;
  target: string;
  predicate: string;
  confidence: number;
  evidence: Evidence[];
};

type GraphResponse = {
  query: string;
  total_nodes: number;
  total_edges: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
};

const ENTITY_STYLES: Record<
  string,
  { color: string; background: string; icon: string }
> = {
  COMPANY: {
    color: "#60a5fa",
    background: "rgba(59,130,246,0.12)",
    icon: "COMPANY",
  },
  ORGANIZATION: {
    color: "#a78bfa",
    background: "rgba(139,92,246,0.12)",
    icon: "ORGANIZATION",
  },
  PERSON: {
    color: "#fbbf24",
    background: "rgba(245,158,11,0.12)",
    icon: "PERSON",
  },
  COUNTRY: {
    color: "#34d399",
    background: "rgba(16,185,129,0.12)",
    icon: "COUNTRY",
  },
  TECHNOLOGY: {
    color: "#22d3ee",
    background: "rgba(6,182,212,0.12)",
    icon: "TECHNOLOGY",
  },
  GOVERNMENT_BODY: {
    color: "#fb923c",
    background: "rgba(249,115,22,0.12)",
    icon: "GOVERNMENT",
  },
  LOCATION: {
    color: "#4ade80",
    background: "rgba(34,197,94,0.12)",
    icon: "LOCATION",
  },
  PRODUCT: {
    color: "#f472b6",
    background: "rgba(236,72,153,0.12)",
    icon: "PRODUCT",
  },
  OTHER: {
    color: "#94a3b8",
    background: "rgba(148,163,184,0.12)",
    icon: "OTHER",
  },
};

function EntityNode({ data }: NodeProps) {
  const style =
    ENTITY_STYLES[String(data.entityType)] || ENTITY_STYLES.OTHER;

  return (
    <div
      className="entity-node"
      style={{
        borderColor: data.isSearchMatch ? "#f8fafc" : `${style.color}65`,
        boxShadow: data.isSearchMatch
          ? `0 0 0 2px ${style.color}, 0 0 30px ${style.color}90`
          : `0 0 24px ${style.color}12`,
        opacity: data.isSearchDimmed ? 0.22 : 1,
        transition: "opacity 160ms ease, box-shadow 160ms ease",
      }}
    >
      <Handle type="target" position={Position.Top} />

      <div className="entity-node-top">
        <span
          className="entity-node-indicator"
          style={{ background: style.color }}
        />
        <span style={{ color: style.color }}>
          {String(data.entityType).replaceAll("_", " ")}
        </span>
      </div>

      <div className="entity-node-name">{String(data.label)}</div>

      <div className="entity-node-bottom">
        <span>{Number(data.evidenceCount)} evidence items</span>
      </div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = { entity: EntityNode };

function buildGraph(graph: GraphResponse): {
  nodes: Node[];
  edges: Edge[];
} {
  const graphNodes = graph.nodes;
  const count = graphNodes.length;

  if (count === 0) {
    return { nodes: [], edges: [] };
  }

  // Fruchterman-Reingold force-directed layout.
  // Connected nodes attract; all nodes repel one another.
  const area = Math.max(900_000, count * 65_000);
  const idealDistance = Math.sqrt(area / count);
  const initialRadius = Math.max(
    300,
    (idealDistance * Math.sqrt(count)) / 2
  );

  const positions = graphNodes.map((_, index) => {
    const angle = (2 * Math.PI * index) / count;
    return {
      x: Math.cos(angle) * initialRadius,
      y: Math.sin(angle) * initialRadius,
    };
  });

  const nodeIndex = new Map(
    graphNodes.map((node, index) => [node.id, index])
  );

  const edgePairs = graph.edges
    .map((edge) => ({
      source: nodeIndex.get(edge.source),
      target: nodeIndex.get(edge.target),
    }))
    .filter(
      (edge): edge is { source: number; target: number } =>
        edge.source !== undefined &&
        edge.target !== undefined &&
        edge.source !== edge.target
    );

  let temperature = idealDistance * 0.18;
  const iterations = Math.min(200, Math.max(100, count * 8));

  for (let iteration = 0; iteration < iterations; iteration++) {
    const displacement = positions.map(() => ({ x: 0, y: 0 }));

    // Repulsion: every node pushes every other node away.
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        let dx = positions[i].x - positions[j].x;
        let dy = positions[i].y - positions[j].y;
        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 0.01) {
          dx = 0.01;
          dy = 0.01;
          distance = Math.sqrt(dx * dx + dy * dy);
        }

        const force = (idealDistance * idealDistance) / distance;
        const fx = (dx / distance) * force;
        const fy = (dy / distance) * force;

        displacement[i].x += fx;
        displacement[i].y += fy;
        displacement[j].x -= fx;
        displacement[j].y -= fy;
      }
    }

    // Attraction: connected nodes pull towards one another.
    for (const edge of edgePairs) {
      const source = positions[edge.source];
      const target = positions[edge.target];
      const dx = source.x - target.x;
      const dy = source.y - target.y;
      const distance = Math.max(0.01, Math.sqrt(dx * dx + dy * dy));
      const force = (distance * distance) / idealDistance;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;

      displacement[edge.source].x -= fx;
      displacement[edge.source].y -= fy;
      displacement[edge.target].x += fx;
      displacement[edge.target].y += fy;
    }

    // Gravity keeps disconnected clusters from drifting too far apart.
    for (let i = 0; i < count; i++) {
      displacement[i].x -= positions[i].x * 0.015;
      displacement[i].y -= positions[i].y * 0.015;
    }

    // Apply movement with a gradually decreasing temperature.
    for (let i = 0; i < count; i++) {
      const dx = displacement[i].x;
      const dy = displacement[i].y;
      const magnitude = Math.sqrt(dx * dx + dy * dy);

      if (magnitude > 0) {
        const movement = Math.min(magnitude, temperature);
        positions[i].x += (dx / magnitude) * movement;
        positions[i].y += (dy / magnitude) * movement;
      }
    }

    temperature *= 0.96;
  }

  // Shift all positions into positive canvas coordinates with padding.
  const minX = Math.min(...positions.map((point) => point.x));
  const minY = Math.min(...positions.map((point) => point.y));
  const offsetX = 180 - minX;
  const offsetY = 180 - minY;

  const nodes: Node[] = graphNodes.map((item, index) => {
    const style =
      ENTITY_STYLES[item.entity_type] || ENTITY_STYLES.OTHER;

    return {
      id: item.id,
      type: "entity",
      position: {
        x: positions[index].x + offsetX,
        y: positions[index].y + offsetY,
      },
      data: {
        label: item.name,
        entityType: item.entity_type,
        evidenceCount: item.evidence.length,
      },
      style: {
        color: style.color,
      },
    };
  });

  const edges: Edge[] = graph.edges.map((item) => ({
    id: item.id,
    source: item.source,
    target: item.target,
    label: item.predicate.replaceAll("_", " "),
    animated: false,
    type: "smoothstep",
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color: "#64748b",
    },
    style: {
      stroke: "#64748b",
      strokeWidth: 1.5,
    },
    labelStyle: {
      fill: "#a1a1aa",
      fontSize: 10,
    },
    labelBgStyle: {
      fill: "#111827",
      fillOpacity: 0.95,
    },
    data: item,
  }));

  return { nodes, edges };
}

function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: typeof Network;
}) {
  return (
    <div className="metric-card">
      <div className="metric-icon">
        <Icon size={15} />
      </div>
      <div>
        <div className="metric-value">{value}</div>
        <div className="metric-label">{label}</div>
      </div>
    </div>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [graph, setGraph] = useState<GraphResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdge | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [activeEntityTypes, setActiveEntityTypes] = useState<string[]>([]);
  const [graphSearch, setGraphSearch] = useState("");

  const graphData = useMemo(
    () => (graph ? buildGraph(graph) : { nodes: [], edges: [] }),
    [graph]
  );

  const entityTypeCounts = useMemo(() => {
    if (!graph) return [];
    const counts = new Map<string, number>();
    for (const node of graph.nodes) {
      counts.set(node.entity_type, (counts.get(node.entity_type) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [graph]);

  const matchingNodeIds = useMemo(() => {
    const term = graphSearch.trim().toLocaleLowerCase();
    if (!term || !graph) return new Set<string>();

    return new Set(
      graph.nodes
        .filter((node) =>
          [node.name, node.entity_type, node.description, ...node.aliases]
            .join(" ")
            .toLocaleLowerCase()
            .includes(term)
        )
        .map((node) => node.id)
    );
  }, [graph, graphSearch]);

  const visibleGraphData = useMemo(() => {
    const filteredNodes = graphData.nodes.filter(
      (node) =>
        activeEntityTypes.length === 0 ||
        activeEntityTypes.includes(String(node.data.entityType))
    );
    const visibleIds = new Set(filteredNodes.map((node) => node.id));
    const hasSearch = graphSearch.trim().length > 0;

    const nodes = filteredNodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        isSearchMatch: hasSearch && matchingNodeIds.has(node.id),
        isSearchDimmed: hasSearch && !matchingNodeIds.has(node.id),
      },
    }));

    const edges = graphData.edges
      .filter(
        (edge) =>
          visibleIds.has(String(edge.source)) &&
          visibleIds.has(String(edge.target))
      )
      .map((edge) => {
        const touchesMatch =
          matchingNodeIds.has(String(edge.source)) ||
          matchingNodeIds.has(String(edge.target));
        return {
          ...edge,
          style: {
            ...edge.style,
            opacity: hasSearch && !touchesMatch ? 0.12 : 0.8,
            stroke: hasSearch && touchesMatch ? "#f8fafc" : "#64748b",
            strokeWidth: hasSearch && touchesMatch ? 2.4 : 1.5,
          },
        };
      });

    return { nodes, edges };
  }, [activeEntityTypes, graphData, graphSearch, matchingNodeIds]);

  const toggleEntityType = useCallback((entityType: string) => {
    setSelectedNode(null);
    setSelectedEdge(null);
    setActiveEntityTypes((current) => {
      const next = current.length === 0
        ? [entityType]
        : current.includes(entityType)
          ? current.filter((item) => item !== entityType)
          : [...current, entityType];
      return next;
    });
  }, []);

  const runInvestigation = useCallback(async (searchQuery: string) => {
    const cleanQuery = searchQuery.trim();

    if (cleanQuery.length < 3) {
      setError("Please enter at least 3 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setSelectedNode(null);
    setSelectedEdge(null);
    setActiveQuery(cleanQuery);
    setGraphSearch("");
    setGraph(null);

    try {
      const response = await fetch(
        `${API_URL}/api/v1/investigations/graph`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: cleanQuery,
            max_results: 5,
          }),
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(
          result?.detail || `Backend returned HTTP ${response.status}`
        );
      }

      const result: GraphResponse = await response.json();

      setGraph(result);
      setActiveEntityTypes([]);
      setHistory((previous) => [
        cleanQuery,
        ...previous.filter((item) => item !== cleanQuery),
      ].slice(0, 8));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete investigation."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const selectNode = useCallback(
    (nodeId: string) => {
      const found = graph?.nodes.find((item) => item.id === nodeId);
      if (found) {
        setSelectedNode(found);
        setSelectedEdge(null);
        setInspectorOpen(true);
      }
    },
    [graph]
  );

  const selectEdge = useCallback(
    (edgeId: string) => {
      const found = graph?.edges.find((item) => item.id === edgeId);
      if (found) {
        setSelectedEdge(found);
        setSelectedNode(null);
        setInspectorOpen(true);
      }
    },
    [graph]
  );

  const clearSelection = () => {
    setSelectedNode(null);
    setSelectedEdge(null);
  };

  const selectedEvidence = selectedNode
    ? selectedNode.evidence
    : selectedEdge?.evidence || [];

  return (
    <main className="aion-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <BrainCircuit size={23} />
          </div>
          <div>
            <div className="brand-name">AION</div>
            <div className="brand-subtitle">INTELLIGENCE OBSERVATORY</div>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <button className="nav-item active">
          <Network size={17} />
          <span>Investigations</span>
        </button>

        <button className="nav-item">
          <Globe2 size={17} />
          <span>Knowledge graph</span>
        </button>

        <button className="nav-item">
          <FileSearch size={17} />
          <span>Intelligence reports</span>
        </button>

        <button className="nav-item">
          <BookOpen size={17} />
          <span>Sources library</span>
        </button>

        <div className="sidebar-divider" />

        <div className="sidebar-section-label history-heading">
          <span>RECENT INVESTIGATIONS</span>
          <Clock3 size={13} />
        </div>

        <div className="history-list">
          {history.length === 0 ? (
            <div className="history-empty">
              Your investigations will appear here.
            </div>
          ) : (
            history.map((item, index) => (
              <button
                key={`${item}-${index}`}
                className="history-item"
                onClick={() => {
                  setQuery(item);
                  runInvestigation(item);
                }}
              >
                <span className="history-dot" />
                <span>{item}</span>
              </button>
            ))
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            <span>INTELLIGENCE ENGINE</span>
            <span className="status-online">READY</span>
          </div>
          <div className="version-label">AION BUILD 0.3.0</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>Investigations</strong>
          </div>

          <div className="topbar-right">
            <div className="environment-tag">
              <span className="status-dot" />
              LOCAL ENVIRONMENT
            </div>
            <div className="avatar">A</div>
          </div>
        </header>

        <section className="workspace-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <Sparkles size={13} />
                AI-POWERED RESEARCH
              </div>
              <h1>Intelligence workspace</h1>
              <p>
                Investigate topics, discover entities and map relationships
                across intelligence sources.
              </p>
            </div>

            <div className="heading-badge">
              <Activity size={14} />
              Investigation engine
            </div>
          </div>

          <section className="search-panel">
            <div className="search-panel-label">
              <Target size={15} />
              NEW INVESTIGATION
            </div>

            <form
              className="search-form"
              onSubmit={(event) => {
                event.preventDefault();
                runInvestigation(query);
              }}
            >
              <Search size={19} className="search-input-icon" />

              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Investigate a company, technology, event or topic..."
                aria-label="Investigation query"
              />

              <div className="search-shortcut">
                <Command size={12} /> ENTER
              </div>

              <button
                type="submit"
                className="investigate-button"
                disabled={loading}
              >
                {loading ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <Zap size={16} />
                )}
                <span>{loading ? "Investigating" : "Investigate"}</span>
                {!loading && <ArrowRight size={15} />}
              </button>
            </form>

            <div className="search-hint">
              <span>EXAMPLE QUERIES</span>
              <button onClick={() => setQuery("Indian semiconductor ecosystem")}>
                Indian semiconductor ecosystem
              </button>
              <button onClick={() => setQuery("Global AI chip competition")}>
                Global AI chip competition
              </button>
              <button onClick={() => setQuery("India strategic technology policy")}>
                India strategic technology policy
              </button>
            </div>
          </section>

          {error && (
            <div className="error-banner">
              <AlertCircle size={17} />
              <span>{error}</span>
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          <section className="metrics-row">
            <Metric
              label="ENTITIES DISCOVERED"
              value={graph?.total_nodes ?? "—"}
              icon={Building2}
            />
            <Metric
              label="RELATIONSHIPS MAPPED"
              value={graph?.total_edges ?? "—"}
              icon={Network}
            />
            <Metric
              label="SOURCES ANALYZED"
              value={graph ? new Set(graph.nodes.flatMap((node) =>
                node.evidence.map((item) => item.source_url)
              )).size : "—"}
              icon={FileSearch}
            />
            <Metric
              label="ENGINE STATUS"
              value={loading ? "RUNNING" : graph ? "COMPLETE" : "READY"}
              icon={Shield}
            />
          </section>

          <section className="graph-section">
            <div className="graph-header">
              <div>
                <div className="section-title">
                  <Layers3 size={16} />
                  Knowledge graph
                </div>
                <div className="section-description">
                  {graph
                    ? `Investigation: ${graph.query}`
                    : "Entity relationships and intelligence connections"}
                </div>
              </div>

              <div className="graph-actions">
                <div className="graph-live-tag">
                  <span className="status-dot" />
                  {graph ? "GRAPH GENERATED" : "AWAITING QUERY"}
                </div>
                <button
                  className="icon-button"
                  title="Toggle evidence inspector"
                  onClick={() => setInspectorOpen(!inspectorOpen)}
                >
                  <PanelRightClose size={16} />
                </button>
              </div>
            </div>

            {graph && graph.nodes.length > 0 && (
              <div
                className="entity-filter-toolbar"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(148,163,184,0.12)",
                  background: "rgba(10,18,32,0.42)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    color: "#94a3b8",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.09em",
                    marginRight: 4,
                  }}
                >
                  <Filter size={13} /> FILTER NODES
                </span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                    minWidth: 210,
                    flex: "1 1 230px",
                    maxWidth: 320,
                    padding: "6px 9px",
                    border: "1px solid rgba(148,163,184,0.2)",
                    borderRadius: 7,
                    background: "rgba(15,23,42,0.55)",
                  }}
                >
                  <Search size={13} color="#94a3b8" />
                  <input
                    value={graphSearch}
                    onChange={(event) => setGraphSearch(event.target.value)}
                    placeholder="Find an entity or alias..."
                    aria-label="Search entities in knowledge graph"
                    style={{
                      width: "100%",
                      minWidth: 0,
                      border: 0,
                      outline: 0,
                      color: "#e2e8f0",
                      background: "transparent",
                      fontSize: 11,
                    }}
                  />
                  {graphSearch && (
                    <button
                      type="button"
                      onClick={() => setGraphSearch("")}
                      aria-label="Clear graph search"
                      style={{ border: 0, background: "transparent", color: "#94a3b8", cursor: "pointer", padding: 0, display: "flex" }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
                {graphSearch.trim() && (
                  <span style={{ color: matchingNodeIds.size ? "#86efac" : "#fca5a5", fontSize: 10, whiteSpace: "nowrap" }}>
                    {matchingNodeIds.size} match{matchingNodeIds.size === 1 ? "" : "es"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveEntityTypes([])}
                  aria-pressed={activeEntityTypes.length === 0}
                  style={{
                    border: `1px solid ${activeEntityTypes.length === 0 ? "#60a5fa" : "rgba(148,163,184,0.2)"}`,
                    background: activeEntityTypes.length === 0 ? "rgba(59,130,246,0.16)" : "rgba(15,23,42,0.55)",
                    color: activeEntityTypes.length === 0 ? "#bfdbfe" : "#94a3b8",
                    borderRadius: 7,
                    padding: "6px 9px",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  All <span style={{ opacity: 0.7 }}>({graph.nodes.length})</span>
                </button>
                {entityTypeCounts.map(([entityType, count]) => {
                  const style = ENTITY_STYLES[entityType] || ENTITY_STYLES.OTHER;
                  const isActive = activeEntityTypes.length === 0 || activeEntityTypes.includes(entityType);
                  return (
                    <button
                      key={entityType}
                      type="button"
                      onClick={() => toggleEntityType(entityType)}
                      aria-pressed={activeEntityTypes.includes(entityType)}
                      title={`Show or hide ${entityType.replaceAll("_", " ")} nodes`}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        border: `1px solid ${isActive ? `${style.color}75` : "rgba(148,163,184,0.14)"}`,
                        background: isActive ? style.background : "rgba(15,23,42,0.35)",
                        color: isActive ? style.color : "#64748b",
                        borderRadius: 7,
                        padding: "6px 9px",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        opacity: isActive ? 1 : 0.65,
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: style.color }} />
                      {entityType.replaceAll("_", " ")}
                      <span style={{ opacity: 0.7 }}>({count})</span>
                    </button>
                  );
                })}
                <span style={{ marginLeft: "auto", color: "#64748b", fontSize: 10 }}>
                  Showing {visibleGraphData.nodes.length} / {graph.nodes.length} nodes
                </span>
              </div>
            )}

            <div className="graph-layout">
              <div className="graph-canvas">
                {loading ? (
                  <div className="graph-state">
                    <div className="loading-orbit">
                      <div />
                      <div />
                      <div />
                      <BrainCircuit size={27} />
                    </div>
                    <h3>Mapping intelligence connections</h3>
                    <p>
                      Searching sources, extracting entities and resolving
                      relationships.
                    </p>
                    <div className="loading-progress">
                      <span />
                    </div>
                    <div className="loading-caption">
                      AION INTELLIGENCE ENGINE
                    </div>
                  </div>
                ) : graph && visibleGraphData.nodes.length > 0 ? (
                  <ReactFlow
                    nodes={visibleGraphData.nodes}
                    edges={visibleGraphData.edges}
                    nodeTypes={nodeTypes}
                    fitView
                    fitViewOptions={{ padding: 0.25 }}
                    onNodeClick={(_, node) => selectNode(node.id)}
                    onEdgeClick={(_, edge) => selectEdge(edge.id)}
                    onPaneClick={clearSelection}
                    proOptions={{ hideAttribution: true }}
                    minZoom={0.15}
                    maxZoom={2}
                  >
                    <Background color="#273449" gap={24} size={1} />
                    <Controls />
                    <MiniMap
                      nodeColor={(node) =>
                        ENTITY_STYLES[
                          String(node.data.entityType)
                        ]?.color || "#64748b"
                      }
                      maskColor="rgba(5, 10, 20, 0.7)"
                    />
                  </ReactFlow>
                ) : graph && graph.nodes.length > 0 ? (
                  <div className="graph-state">
                    <div className="empty-graph-icon">
                      <Filter size={28} />
                    </div>
                    <h3>No entities match these filters</h3>
                    <p>Choose another entity type or reset the filter to show the full graph.</p>
                    <button
                      type="button"
                      className="investigate-button"
                      onClick={() => setActiveEntityTypes([])}
                    >
                      Show all entities
                    </button>
                  </div>
                ) : (
                  <div className="graph-state">
                    <div className="empty-graph-icon">
                      <Network size={31} />
                      <span />
                    </div>
                    <h3>No investigation loaded</h3>
                    <p>
                      Enter a research query above to generate your first
                      intelligence knowledge graph.
                    </p>
                    <div className="empty-graph-tip">
                      <Sparkles size={14} />
                      Start with a company, industry or strategic technology.
                    </div>
                  </div>
                )}
              </div>

              <aside className={`inspector ${inspectorOpen ? "" : "inspector-hidden"}`}>
                <div className="inspector-header">
                  <div>
                    <div className="inspector-title">
                      {selectedNode
                        ? "Entity details"
                        : selectedEdge
                        ? "Relationship details"
                        : "Evidence inspector"}
                    </div>
                    <div className="inspector-subtitle">
                      {selectedNode || selectedEdge
                        ? "SELECTED GRAPH ELEMENT"
                        : "SELECT AN ELEMENT"}
                    </div>
                  </div>
                  {(selectedNode || selectedEdge) && (
                    <button className="icon-button" onClick={clearSelection}>
                      <X size={15} />
                    </button>
                  )}
                </div>

                {selectedNode ? (
                  <>
                    <div className="inspector-entity">
                      <div className="entity-avatar">
                        <Building2 size={20} />
                      </div>
                      <div>
                        <div className="inspector-entity-name">
                          {selectedNode.name}
                        </div>
                        <div className="entity-type-label">
                          {selectedNode.entity_type.replaceAll("_", " ")}
                        </div>
                      </div>
                    </div>

                    <div className="inspector-block">
                      <div className="inspector-block-label">DESCRIPTION</div>
                      <p>{selectedNode.description || "No description available."}</p>
                    </div>

                    <div className="inspector-block">
                      <div className="inspector-block-label">ALIASES</div>
                      <div className="alias-list">
                        {selectedNode.aliases.length ? (
                          selectedNode.aliases.map((alias) => (
                            <span key={alias}>{alias}</span>
                          ))
                        ) : (
                          <span>No aliases identified</span>
                        )}
                      </div>
                    </div>
                  </>
                ) : selectedEdge ? (
                  <>
                    <div className="relationship-card">
                      <div className="relationship-label">RELATIONSHIP</div>
                      <div className="relationship-predicate">
                        {selectedEdge.predicate.replaceAll("_", " ")}
                      </div>
                      <div className="relationship-confidence">
                        <span>Confidence score</span>
                        <strong>
                          {(selectedEdge.confidence * 100).toFixed(0)}%
                        </strong>
                      </div>
                      <div className="confidence-track">
                        <span
                          style={{
                            width: `${selectedEdge.confidence * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="inspector-empty">
                    <Filter size={22} />
                    <p>Select an entity or relationship in the graph.</p>
                    <span>Evidence will appear here.</span>
                  </div>
                )}

                <div className="inspector-block evidence-block">
                  <div className="inspector-block-label">
                    SUPPORTING EVIDENCE
                    <span>{selectedEvidence.length}</span>
                  </div>

                  {selectedEvidence.length === 0 ? (
                    <div className="no-evidence">
                      No evidence available for this selection.
                    </div>
                  ) : (
                    selectedEvidence.map((item, index) => (
                      <article className="evidence-card" key={`${item.source_url}-${index}`}>
                        <div className="evidence-card-top">
                          <CheckCircle2 size={13} />
                          <span>SOURCE {index + 1}</span>
                        </div>
                        <div className="evidence-title">
                          {item.source_title}
                        </div>
                        <p>{item.evidence}</p>
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View original source <ArrowRight size={12} />
                        </a>
                      </article>
                    ))
                  )}
                </div>
              </aside>
            </div>
          </section>

          <footer className="workspace-footer">
            <span>
              <Shield size={13} /> Evidence-backed intelligence
            </span>
            <span>POWERED BY GEMINI · TAVILY · NETWORKX</span>
          </footer>
        </section>
      </section>
    </main>
  );
}
