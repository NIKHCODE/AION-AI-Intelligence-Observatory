
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  Trash2,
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
  investigation_id?: string | null;
  query: string;
  total_nodes: number;
  total_edges: number;
  nodes: GraphNode[];
  edges: GraphEdge[];
};

type SavedInvestigation = {
  id: string;
  query: string;
  created_at: string;
  total_nodes: number;
  total_edges: number;
  has_report: number | boolean;
};

type SavedInvestigationDetail = {
  id: string;
  query: string;
  created_at: string;
  graph: GraphResponse;
  report: InvestigationReport | null;
};

type ReportEvidence = Evidence;

type ReportEntity = {
  name: string;
  entity_type: string;
  description: string;
  evidence_count: number;
  sources: ReportEvidence[];
};

type ReportRelationship = {
  subject: string;
  predicate: string;
  object: string;
  confidence: number;
  evidence: ReportEvidence[];
};

type ReportEvent = {
  title: string;
  event_type: string;
  date: string | null;
  entities_involved: string[];
  source_url: string;
  evidence: string;
};

type InvestigationReport = {
  title: string;
  query: string;
  generated_at: string;
  executive_summary: string;
  key_findings: string[];
  entities: ReportEntity[];
  relationships: ReportRelationship[];
  events: ReportEvent[];
  sources: ReportEvidence[];
  limitations: string[];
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
  const [history, setHistory] = useState<SavedInvestigation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [activeEntityTypes, setActiveEntityTypes] = useState<string[]>([]);
  const [graphSearch, setGraphSearch] = useState("");
  const [activeView, setActiveView] = useState<"investigations" | "graph" | "reports" | "sources">("investigations");
  const [report, setReport] = useState<InvestigationReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const response = await fetch(`${API_URL}/api/v1/investigations`);
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.detail || `History request failed (HTTP ${response.status}).`);
      }
      const result = await response.json();
      setHistory(Array.isArray(result.investigations) ? result.investigations : []);
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Unable to load investigation history.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const openSavedInvestigation = useCallback(async (id: string) => {
    setLoading(true);
    setError("");
    setReportError("");
    setSelectedNode(null);
    setSelectedEdge(null);
    try {
      const response = await fetch(`${API_URL}/api/v1/investigations/${id}`);
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.detail || `Unable to load investigation (HTTP ${response.status}).`);
      }
      const result: SavedInvestigationDetail = await response.json();
      const restoredGraph = {
        ...result.graph,
        investigation_id: result.id,
      };
      setGraph(restoredGraph);
      setReport(result.report);
      setQuery(result.query);
      setActiveQuery(result.query);
      setGraphSearch("");
      setActiveEntityTypes([]);
      setActiveView("graph");
      setInspectorOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to restore investigation.");
    } finally {
      setLoading(false);
    }
  }, []);

  const removeSavedInvestigation = useCallback(async (id: string) => {
    if (!window.confirm("Delete this saved investigation and its report?")) return;
    setDeletingId(id);
    setHistoryError("");
    try {
      const response = await fetch(`${API_URL}/api/v1/investigations/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.detail || `Delete failed (HTTP ${response.status}).`);
      }
      setHistory((current) => current.filter((item) => item.id !== id));
      if (graph?.investigation_id === id) {
        setGraph(null);
        setReport(null);
        setActiveQuery("");
      }
    } catch (err) {
      setHistoryError(err instanceof Error ? err.message : "Unable to delete investigation.");
    } finally {
      setDeletingId(null);
    }
  }, [graph]);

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
    setReport(null);
    setReportError("");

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
      await refreshHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete investigation."
      );
    } finally {
      setLoading(false);
    }
  }, [refreshHistory]);

  const generateReport = useCallback(async () => {
    if (!graph) {
      setReportError("Run an investigation before generating a report.");
      return;
    }

    if (graph.nodes.length === 0 && graph.edges.length === 0) {
      setReportError("The current investigation has no graph data to report.");
      return;
    }

    setReportLoading(true);
    setReportError("");
    try {
      const response = await fetch(`${API_URL}/api/v1/reports/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: graph.query || activeQuery,
          total_nodes: graph.total_nodes,
          total_edges: graph.total_edges,
          nodes: graph.nodes,
          edges: graph.edges,
          investigation_id: graph.investigation_id ?? null,
        }),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.detail || `Report generation failed (HTTP ${response.status}).`);
      }

      const result: InvestigationReport = await response.json();
      setReport(result);
      await refreshHistory();
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : "Unable to generate the report."
      );
    } finally {
      setReportLoading(false);
    }
  }, [activeQuery, graph, refreshHistory]);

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

        <button
          className={`nav-item ${activeView === "investigations" ? "active" : ""}`}
          onClick={() => setActiveView("investigations")}
          type="button"
        >
          <Network size={17} />
          <span>Investigations</span>
        </button>

        <button
          className={`nav-item ${activeView === "graph" ? "active" : ""}`}
          onClick={() => setActiveView("graph")}
          type="button"
        >
          <Globe2 size={17} />
          <span>Knowledge graph</span>
        </button>

        <button
          className={`nav-item ${activeView === "reports" ? "active" : ""}`}
          onClick={() => {
            setActiveView("reports");
            setReportError("");
          }}
          type="button"
        >
          <FileSearch size={17} />
          <span>Intelligence reports</span>
        </button>

        <button
          className={`nav-item ${activeView === "sources" ? "active" : ""}`}
          onClick={() => setActiveView("sources")}
          type="button"
        >
          <BookOpen size={17} />
          <span>Sources library</span>
        </button>

        <div className="sidebar-divider" />

        <div className="sidebar-section-label history-heading">
          <span>RECENT INVESTIGATIONS</span>
          <Clock3 size={13} />
        </div>

        <div className="history-list">
          {historyLoading && history.length === 0 ? (
            <div className="history-empty">Loading saved investigations…</div>
          ) : history.length === 0 ? (
            <div className="history-empty">
              No saved investigations yet.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="history-item"
                style={{ display: "flex", alignItems: "center", gap: 7 }}
              >
                <button
                  type="button"
                  onClick={() => void openSavedInvestigation(item.id)}
                  title={`Open ${item.query}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flex: 1,
                    minWidth: 0,
                    border: 0,
                    padding: 0,
                    color: "inherit",
                    background: "transparent",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span className="history-dot" />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.query}
                  </span>
                </button>
                <span title={item.has_report ? "Report saved" : "No report yet"} style={{ color: item.has_report ? "#34d399" : "#64748b", fontSize: 10 }}>
                  {item.has_report ? "R" : ""}
                </span>
                <button
                  type="button"
                  title="Delete investigation"
                  aria-label={`Delete ${item.query}`}
                  disabled={deletingId === item.id}
                  onClick={() => void removeSavedInvestigation(item.id)}
                  style={{ border: 0, padding: 3, color: "#64748b", background: "transparent", cursor: "pointer" }}
                >
                  {deletingId === item.id ? <LoaderCircle size={13} className="spin" /> : <Trash2 size={13} />}
                </button>
              </div>
            ))
          )}
        </div>
        {historyError && (
          <div style={{ color: "#fca5a5", fontSize: 11, padding: "6px 10px" }}>
            {historyError}
            <button type="button" onClick={() => void refreshHistory()} style={{ marginLeft: 6, color: "#93c5fd", background: "transparent", border: 0, cursor: "pointer" }}>Retry</button>
          </div>
        )}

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
            <strong>
              {activeView === "reports"
                ? "Intelligence reports"
                : activeView === "sources"
                ? "Sources library"
                : activeView === "graph"
                ? "Knowledge graph"
                : "Investigations"}
            </strong>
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
          {activeView === "reports" ? (
            <section style={{ display: "grid", gap: 20 }}>
              <div className="page-heading">
                <div>
                  <div className="eyebrow"><FileSearch size={13} /> EVIDENCE-BACKED OUTPUT</div>
                  <h1>Intelligence reports</h1>
                  <p>Generate a structured report from the current investigation graph, with traceable evidence and explicit limitations.</p>
                </div>
                <button
                  type="button"
                  className="investigate-button"
                  onClick={generateReport}
                  disabled={!graph || reportLoading}
                >
                  {reportLoading ? <LoaderCircle size={16} className="spin" /> : <FileSearch size={16} />}
                  <span>{reportLoading ? "Generating report" : report ? "Regenerate report" : "Generate report"}</span>
                  {!reportLoading && <ArrowRight size={15} />}
                </button>
              </div>

              {reportError && (
                <div className="error-banner">
                  <AlertCircle size={17} />
                  <span>{reportError}</span>
                  <button type="button" onClick={() => setReportError("")}><X size={15} /></button>
                </div>
              )}

              {!graph ? (
                <div className="graph-state" style={{ minHeight: 300, border: "1px solid rgba(148,163,184,0.14)", borderRadius: 12 }}>
                  <div className="empty-graph-icon"><Network size={28} /></div>
                  <h3>No investigation available</h3>
                  <p>Run an investigation first. Its graph will be used as the report source.</p>
                  <button type="button" className="investigate-button" onClick={() => setActiveView("investigations")}>
                    Go to investigations <ArrowRight size={15} />
                  </button>
                </div>
              ) : !report ? (
                <div className="graph-state" style={{ minHeight: 260, border: "1px solid rgba(148,163,184,0.14)", borderRadius: 12 }}>
                  <div className="empty-graph-icon"><FileSearch size={28} /></div>
                  <h3>Report not generated yet</h3>
                  <p>Current investigation: {graph.query}. The report will include {graph.total_nodes} entities and {graph.total_edges} relationships.</p>
                  <button type="button" className="investigate-button" onClick={generateReport} disabled={reportLoading}>
                    Generate intelligence report <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="metrics-row">
                    <Metric label="ENTITIES" value={report.entities.length} icon={Building2} />
                    <Metric label="RELATIONSHIPS" value={report.relationships.length} icon={Network} />
                    <Metric label="EVIDENCE SOURCES" value={report.sources.length} icon={FileSearch} />
                    <Metric label="EVENTS" value={report.events.length} icon={Clock3} />
                  </div>

                  <article className="search-panel" style={{ display: "grid", gap: 12 }}>
                    <div className="search-panel-label"><Shield size={15} /> REPORT OVERVIEW</div>
                    <h2 style={{ color: "#e2e8f0", fontSize: 22, margin: 0 }}>{report.title}</h2>
                    <p style={{ color: "#94a3b8", margin: 0 }}>Query: {report.query}</p>
                    <p style={{ color: "#cbd5e1", lineHeight: 1.75, margin: 0 }}>{report.executive_summary}</p>
                    <small style={{ color: "#64748b" }}>Generated: {new Date(report.generated_at).toLocaleString()}</small>
                  </article>

                  <section className="search-panel">
                    <div className="search-panel-label"><Target size={15} /> KEY FINDINGS</div>
                    {report.key_findings.length ? (
                      <ol style={{ margin: 0, paddingLeft: 22, color: "#cbd5e1", lineHeight: 1.8 }}>
                        {report.key_findings.map((finding, index) => <li key={index}>{finding}</li>)}
                      </ol>
                    ) : <p style={{ color: "#94a3b8" }}>No key findings were produced.</p>}
                  </section>

                  <section className="search-panel">
                    <div className="search-panel-label"><Building2 size={15} /> ENTITIES ({report.entities.length})</div>
                    <div style={{ display: "grid", gap: 10 }}>
                      {report.entities.map((entity, index) => (
                        <article key={`${entity.name}-${index}`} className="evidence-card">
                          <div className="evidence-card-top"><span>{entity.entity_type.replaceAll("_", " ")}</span><span>{entity.evidence_count} evidence items</span></div>
                          <h3 className="evidence-title">{entity.name}</h3>
                          <p>{entity.description || "No description available."}</p>
                          {entity.sources.map((item, sourceIndex) => (
                            <div key={`${item.source_url}-${sourceIndex}`} style={{ borderTop: "1px solid rgba(148,163,184,0.12)", paddingTop: 9, marginTop: 9 }}>
                              <strong style={{ color: "#cbd5e1", fontSize: 12 }}>{item.source_title}</strong>
                              <p>{item.evidence}</p>
                              <a href={item.source_url} target="_blank" rel="noopener noreferrer">View evidence source <ArrowRight size={12} /></a>
                            </div>
                          ))}
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="search-panel">
                    <div className="search-panel-label"><Network size={15} /> RELATIONSHIPS ({report.relationships.length})</div>
                    <div style={{ display: "grid", gap: 10 }}>
                      {report.relationships.map((relationship, index) => (
                        <article key={`${relationship.subject}-${relationship.predicate}-${relationship.object}-${index}`} className="evidence-card">
                          <div style={{ color: "#e2e8f0", fontWeight: 650, lineHeight: 1.6 }}>
                            {relationship.subject} <span style={{ color: "#60a5fa" }}>{relationship.predicate.replaceAll("_", " ")}</span> {relationship.object}
                          </div>
                          <div className="relationship-confidence" style={{ marginTop: 8 }}>
                            <span>Graph confidence score (not a calibrated probability)</span>
                            <strong>{(relationship.confidence * 100).toFixed(0)}%</strong>
                          </div>
                          {relationship.evidence.map((item, evidenceIndex) => (
                            <div key={`${item.source_url}-${evidenceIndex}`} style={{ borderTop: "1px solid rgba(148,163,184,0.12)", paddingTop: 9, marginTop: 9 }}>
                              <strong style={{ color: "#cbd5e1", fontSize: 12 }}>{item.source_title}</strong>
                              <p>{item.evidence}</p>
                              <a href={item.source_url} target="_blank" rel="noopener noreferrer">View evidence source <ArrowRight size={12} /></a>
                            </div>
                          ))}
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="search-panel">
                    <div className="search-panel-label"><Clock3 size={15} /> EVENTS ({report.events.length})</div>
                    {report.events.length ? report.events.map((event, index) => (
                      <article className="evidence-card" key={`${event.title}-${index}`}>
                        <h3 className="evidence-title">{event.title}</h3>
                        <p>{event.date || "Date not specified"} · {event.event_type}</p>
                        <p>{event.evidence}</p>
                        <a href={event.source_url} target="_blank" rel="noopener noreferrer">View original source <ArrowRight size={12} /></a>
                      </article>
                    )) : <p style={{ color: "#94a3b8" }}>No event records are currently exposed by the graph response, so this report contains no extracted events.</p>}
                  </section>

                  <section className="search-panel">
                    <div className="search-panel-label"><BookOpen size={15} /> SOURCES ({report.sources.length})</div>
                    <div style={{ display: "grid", gap: 9 }}>
                      {report.sources.map((item, index) => (
                        <article className="evidence-card" key={`${item.source_url}-${index}`}>
                          <h3 className="evidence-title">{item.source_title}</h3>
                          <p>{item.evidence}</p>
                          <a href={item.source_url} target="_blank" rel="noopener noreferrer">Open source <ArrowRight size={12} /></a>
                        </article>
                      ))}
                    </div>
                  </section>

                  <section className="search-panel">
                    <div className="search-panel-label"><AlertCircle size={15} /> LIMITATIONS & METHODOLOGY</div>
                    <p style={{ color: "#cbd5e1", lineHeight: 1.7 }}>This report is a deterministic summary of the current knowledge graph. It does not generate independent LLM conclusions or independently verify source claims.</p>
                    <ul style={{ margin: 0, paddingLeft: 22, color: "#94a3b8", lineHeight: 1.8 }}>
                      {report.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}
                    </ul>
                  </section>
                </>
              )}
            </section>
          ) : activeView === "sources" ? (
            <section style={{ display: "grid", gap: 16 }}>
              <div className="page-heading">
                <div>
                  <div className="eyebrow"><BookOpen size={13} /> SOURCE TRACEABILITY</div>
                  <h1>Sources library</h1>
                  <p>Sources collected in the current investigation, with links to the original material.</p>
                </div>
              </div>
              {!graph || [...graph.nodes.flatMap((node) => node.evidence), ...graph.edges.flatMap((edge) => edge.evidence)].length === 0 ? (
                <div className="graph-state" style={{ minHeight: 260, border: "1px solid rgba(148,163,184,0.14)", borderRadius: 12 }}>
                  <div className="empty-graph-icon"><BookOpen size={28} /></div>
                  <h3>No sources available</h3>
                  <p>Run an investigation to populate the source library.</p>
                </div>
              ) : (
                <div className="search-panel" style={{ display: "grid", gap: 10 }}>
                  {Array.from(new Map([...graph.nodes.flatMap((node) => node.evidence), ...graph.edges.flatMap((edge) => edge.evidence)].map((item) => [item.source_url, item])).values()).map((item, index) => (
                    <article className="evidence-card" key={`${item.source_url}-${index}`}>
                      <h3 className="evidence-title">{item.source_title}</h3>
                      <p>{item.evidence}</p>
                      <a href={item.source_url} target="_blank" rel="noopener noreferrer">Open original source <ArrowRight size={12} /></a>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <>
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
            </>
          )}
        </section>
      </section>
    </main>
  );
}
