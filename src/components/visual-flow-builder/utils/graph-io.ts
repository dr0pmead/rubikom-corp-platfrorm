import type { FlowNode, FlowState } from "../types";

export interface GraphEdge {
  from: string;
  to: string;
  when?: boolean;
}

export interface GraphJson {
  start: string;
  nodes: Record<string, unknown>[];
  edges?: GraphEdge[];
}

const UI_DATA_KEYS = new Set([
  "title",
  "description",
  "icon",
  "status",
  "isNew",
  "isCollapsed",
  "isPreview",
]);

const toGraphType = (type: string) => (type === "start" ? "trigger" : type);

const fromGraphType = (type: string) => (type === "trigger" ? "trigger" : type);

const stripUiData = (data: FlowNode["data"]) =>
  Object.fromEntries(
    Object.entries(data ?? {}).filter(([key]) => !UI_DATA_KEYS.has(key))
  );

export const flowStateToGraphJson = (state: FlowState): GraphJson => {
  const nodes = Object.values(state.nodes)
    .filter((node) => node.type !== "start" && node.type !== "end")
    .map((node) => {
      const payload = stripUiData(node.data ?? {});
      const branchConfigs =
        node.branches && node.branches.length > 0
          ? node.branches.map((branch) => ({
              id: branch.id,
              label: branch.label,
              data: branch.data ?? {},
            }))
          : undefined;

      return {
        id: node.id,
        type: toGraphType(node.type),
        ...payload,
        ...(branchConfigs ? { branches: branchConfigs } : {}),
      };
    });

  const edges: GraphEdge[] = [];

  Object.values(state.nodes).forEach((node) => {
    if (node.type === "start" || node.type === "end") return;
    if (node.branches && node.branches.length > 0) {
      node.branches.forEach((branch) => {
        if (!branch.rootNodeId) return;
        const when =
          branch.id === "true" ? true : branch.id === "false" ? false : undefined;
        edges.push({ from: node.id, to: branch.rootNodeId, when });
      });
      return;
    }

    if (node.next) {
      edges.push({ from: node.id, to: node.next });
    }
  });

  return {
    start: state.rootId,
    nodes,
    edges,
  };
};

export const graphJsonToFlowState = (graph: GraphJson): FlowState => {
  const nodes: Record<string, FlowNode> = {};
  const rawNodes = graph.nodes as Record<string, unknown>[];
  const rawTypeById = new Map<string, string>();

  rawNodes.forEach((node) => {
    const { id, type } = node as Record<string, unknown>;
    if (!id || typeof id !== "string") return;
    if (typeof type === "string") {
      rawTypeById.set(id, type);
    }
  });

  const isSystemNode = (type?: string) => type === "start" || type === "end";

  rawNodes.forEach((node) => {
    const { id, type, branches, ...rest } = node as Record<string, unknown>;
    if (!id || typeof id !== "string") return;
    const rawType = typeof type === "string" ? type : "trigger";
    if (isSystemNode(rawType)) return;

    const normalizedType = fromGraphType(rawType);

    const branchConfigs = Array.isArray(branches)
      ? branches
          .map((b) => (b && typeof b === "object" ? (b as Record<string, unknown>) : null))
          .filter(Boolean)
      : [];

    nodes[id] = {
      id,
      type: normalizedType,
      data: {
        title: normalizedType,
        ...rest,
      },
    };

    if (branchConfigs.length > 0) {
      nodes[id].branches = branchConfigs.map((b) => ({
        id: typeof b.id === "string" ? b.id : crypto.randomUUID(),
        label: typeof b.label === "string" ? b.label : undefined,
        data: typeof b.data === "object" && b.data !== null ? (b.data as Record<string, unknown>) : {},
      }));
    }
  });

  const edges = Array.isArray(graph.edges) ? graph.edges : [];
  const outgoing = new Map<string, GraphEdge[]>();
  edges.forEach((edge) => {
    if (!edge?.from || !edge?.to) return;
    const fromType = rawTypeById.get(edge.from);
    const toType = rawTypeById.get(edge.to);
    if (isSystemNode(fromType) || isSystemNode(toType)) return;
    const list = outgoing.get(edge.from) ?? [];
    list.push(edge);
    outgoing.set(edge.from, list);
  });

  outgoing.forEach((list, from) => {
    const node = nodes[from];
    if (!node) return;

    if (list.length === 1 && typeof list[0].when === "undefined") {
      node.next = list[0].to;
      return;
    }

    const existing = node.branches ?? [];
    node.branches = list.map((edge, index) => {
      const id = typeof edge.when === "boolean" ? String(edge.when) : `branch-${index + 1}`;
      const preset = existing.find((b) => b.id === id);
      return {
        id,
        rootNodeId: edge.to,
        label: preset?.label,
        data: preset?.data ?? {},
      };
    });
  });

  const startType = rawTypeById.get(graph.start);
  let rootId = graph.start;

  if (isSystemNode(startType)) {
    const startEdges = edges.filter((edge) => edge.from === graph.start);
    const nextEdge = startEdges.find((edge) => !isSystemNode(rawTypeById.get(edge.to)));
    rootId = nextEdge?.to ?? "";
  }

  if (!rootId || !nodes[rootId]) {
    rootId = "";
  }

  return {
    nodes,
    rootId,
  };
};
