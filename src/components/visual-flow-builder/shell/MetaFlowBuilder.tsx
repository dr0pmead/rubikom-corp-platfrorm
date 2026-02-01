"use client";

import React from "react";
import { VisualFlowBuilder } from "../index";
import { EditorExtensions, EditorMode } from "../types";
import { useMetaNodeCatalog } from "../hooks/useMetaNodeCatalog";

export interface MetaFlowBuilderProps {
  context: string;
  listKey?: string;
  mode?: EditorMode;
  extensions?: EditorExtensions;
  loadingFallback?: React.ReactNode;
  className?: string;
}

export const MetaFlowBuilder = ({
  context,
  listKey = "node_templates",
  mode = "workflow",
  extensions,
  loadingFallback = null,
  className,
}: MetaFlowBuilderProps) => {
  const { loading } = useMetaNodeCatalog({ context, listKey });

  if (loading) {
    return (
      <>
        {loadingFallback ?? (
          <div className="w-full h-full flex items-center justify-center text-sm text-foreground/60">
            Loading catalog…
          </div>
        )}
      </>
    );
  }

  return <VisualFlowBuilder mode={mode} extensions={extensions} className={className} />;
};
