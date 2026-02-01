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
  const nodes = Object.values(state.nodes).map((node) => {
    const payload = stripUiData(node.data ?? {});
    return {
      id: node.id,
      type: toGraphType(node.type),
      ...payload,
    };
  });

  const edges: GraphEdge[] = [];

  Object.values(state.nodes).forEach((node) => {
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

  graph.nodes.forEach((node) => {
    const { id, type, ...rest } = node as Record<string, unknown>;
    if (!id || typeof id !== "string") return;
    const normalizedType = typeof type === "string" ? fromGraphType(type) : "trigger";

    nodes[id] = {
      id,
      type: normalizedType,
      data: {
        title: normalizedType,
        ...rest,
      },
    };
  });

  const edges = Array.isArray(graph.edges) ? graph.edges : [];
  const outgoing = new Map<string, GraphEdge[]>();
  edges.forEach((edge) => {
    if (!edge?.from || !edge?.to) return;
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

    node.branches = list.map((edge, index) => ({
      id: typeof edge.when === "boolean" ? String(edge.when) : `branch-${index + 1}`,
      rootNodeId: edge.to,
    }));
  });

  return {
    nodes,
    rootId: graph.start,
  };
};
