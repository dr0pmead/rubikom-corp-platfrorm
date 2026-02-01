"use client";

import { useEffect, useState } from "react";
import { getMetaListByKey, listMetaListItems, MetaListItem } from "@/lib/meta/api";
import { useNodeCatalog } from "../store/catalog";
import { NodeDefinition, SettingsSchema } from "../registry";
import {
  Play,
  CirclePlus,
  Diamond,
  ArrowRotateRight,
  LayoutList,
  Gear,
} from "@gravity-ui/icons";

type MetaTemplate = {
  category?: string;
  description?: string;
  outputs?: string[];
  requiredProps?: Record<string, string>;
  flow?: {
    branches?: { id: string; label: string }[];
    allowNext?: boolean;
    allowBody?: boolean;
  };
  settings?: {
    schema?: SettingsSchema;
  };
  advanced?: boolean;
  contexts?: string[];
  version?: number;
  deprecated?: boolean;
};

type MetaCatalogOptions = {
  context?: string;
  listKey?: string;
};

const CATEGORY_DEFAULTS: Record<
  string,
  Pick<NodeDefinition, "icon" | "color" | "bgColor" | "canAddBranch" | "canCollapse" | "canDrag">
> = {
  trigger: {
    icon: Play,
    color: "#10B981",
    bgColor: "rgba(16, 185, 129, 0.1)",
    canDrag: false,
  },
  condition: {
    icon: Diamond,
    color: "#3B82F6",
    bgColor: "rgba(59, 130, 246, 0.1)",
    canAddBranch: true,
    canCollapse: true,
  },
  loop: {
    icon: ArrowRotateRight,
    color: "var(--flow-node-text-secondary)",
    bgColor: "var(--surface-muted)",
    canCollapse: true,
  },
  action: {
    icon: CirclePlus,
    color: "var(--flow-node-text-secondary)",
    bgColor: "var(--surface-muted)",
  },
  audience: {
    icon: LayoutList,
    color: "var(--flow-node-text-secondary)",
    bgColor: "var(--surface-muted)",
  },
  flow: {
    icon: Gear,
    color: "#F43F5E",
    bgColor: "rgba(244, 63, 94, 0.1)",
  },
};

const mapCategoryToGroup = (category?: string) => {
  switch ((category || "").toLowerCase()) {
    case "condition":
      return "logic";
    case "trigger":
      return "trigger";
    case "action":
      return "action";
    case "loop":
      return "logic";
    case "audience":
      return "utility";
    case "flow":
      return "logic";
    default:
      return "misc";
  }
};

const parseTemplate = (item: MetaListItem): MetaTemplate => {
  if (!item.valueJson) return {};
  try {
    return JSON.parse(item.valueJson) as MetaTemplate;
  } catch {
    return {};
  }
};

const normalizePropType = (raw: string) => raw.replace("?", "").split("|")[0].trim();

const toSchemaFieldType = (raw: string) => {
  switch (normalizePropType(raw).toLowerCase()) {
    case "number":
    case "int":
    case "float":
      return "number";
    case "boolean":
    case "bool":
      return "boolean";
    case "select":
      return "select";
    case "string":
    default:
      return "string";
  }
};

const buildSettingsSchema = (requiredProps?: Record<string, string>) => {
  if (!requiredProps || Object.keys(requiredProps).length === 0) {
    return undefined;
  }

  const fields = Object.entries(requiredProps).map(([key, type]) => {
    const normalized = normalizePropType(type);
    const fieldType = toSchemaFieldType(type);
    const isOptional = type.includes("?");

    return {
      key,
      type: fieldType,
      label: key,
      required: !isOptional,
      placeholder: ["object", "array", "any"].includes(normalized.toLowerCase())
        ? "JSON"
        : undefined,
    };
  });

  return { fields };
};

const resolveFlow = (template: MetaTemplate) => {
  if (template.flow) return template.flow;
  if (!template.outputs || template.outputs.length === 0) return undefined;

  const branches = template.outputs
    .filter((output) => output !== "next")
    .map((output) => ({
      id: output,
      label:
        output === "true"
          ? "\u0414\u0430"
          : output === "false"
            ? "\u041d\u0435\u0442"
            : output,
    }));

  return {
    branches: branches.length ? branches : undefined,
    allowNext: template.outputs.includes("next"),
    allowBody: false,
  };
};

const buildDefinition = (item: MetaListItem, template: MetaTemplate): NodeDefinition => {
  const category = ((template.category || '').toLowerCase() || (item.code.includes('_switch') ? 'condition' : 'action'));
  const defaults = CATEGORY_DEFAULTS[category] || CATEGORY_DEFAULTS.action;
  const schema = template.settings?.schema ?? buildSettingsSchema(template.requiredProps);
  const flow = resolveFlow(template);
  const hasSettings = !!schema;
  const isStartEnd = item.code === "trigger" || item.code === "start" || item.code === "end";
  const canAddBranch = false;

  return {
    type: item.code,
    title: item.title,
    description: template.description || item.title,
    group: mapCategoryToGroup(category),
    icon: defaults.icon,
    color: defaults.color,
    bgColor: defaults.bgColor,
    canAddBranch,
    canCollapse: defaults.canCollapse,
    canDrag: isStartEnd ? false : defaults.canDrag,
    hasSettings,
    settings: schema ? { schema } : undefined,
    flow,
    executor: {
      kind:
        category === "trigger"
          ? "trigger"
          : category === "condition"
            ? "condition"
            : category === "loop"
              ? "loop"
              : "action",
      handler: item.code,
    },
  };
};

export const useMetaNodeCatalog = ({ context = "all", listKey = "node_templates" }: MetaCatalogOptions) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const setCatalog = useNodeCatalog((s) => s.setCatalog);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      const list = await getMetaListByKey(listKey);
      if (!list?.id) {
        if (!cancelled) {
          setCatalog([]);
          setLoading(false);
          setError("meta_list_not_found");
        }
        return;
      }

      const items = await listMetaListItems(list.id);
      const defs = items
        .filter((item) => item.isActive)
        .filter((item) => item.code !== "start" && item.code !== "end")
        .map((item) => ({ item, template: parseTemplate(item) }))
        .filter(({ template }) => {
          if (template.deprecated) return false;
          const contexts = template.contexts || [];
          if (contexts.length === 0) return true;
          return contexts.includes("all") || contexts.includes(context);
        })
        .map(({ item, template }) => buildDefinition(item, template));

      if (!cancelled) {
        setCatalog(defs);
        setLoading(false);
      }
    };

    load().catch((err) => {
      if (!cancelled) {
        setCatalog([]);
        setLoading(false);
        setError(err instanceof Error ? err.message : "meta_catalog_error");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [context, listKey, setCatalog]);

  return { loading, error };
};
