"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { MetaFlowBuilder } from "@/components/visual-flow-builder";
import { useFlowStore } from "@/components/visual-flow-builder/store";
import { flowStateToGraphJson, graphJsonToFlowState } from "@/components/visual-flow-builder/utils/graph-io";
import { getGraphRule, updateGraphRule, LoyaltyGraphRuleDto } from "@/lib/loyalty/graph";

const buildDefaultGraph = () => {
    const triggerId = crypto.randomUUID();
    const endId = crypto.randomUUID();
    return {
        start: triggerId,
        nodes: [
            { id: triggerId, type: "trigger" },
            { id: endId, type: "end" },
        ],
        edges: [{ from: triggerId, to: endId }],
    };
};

export default function LoyaltyAutomationPage() {
    const router = useRouter();
    const params = useParams();
    const ruleId = String(params?.id ?? "");
    const setGraph = useFlowStore((s) => s.setGraph);
    const nodes = useFlowStore((s) => s.nodes);
    const rootId = useFlowStore((s) => s.rootId);
    const flowState = { nodes, rootId };

    const [rule, setRule] = useState<LoyaltyGraphRuleDto | null>(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!ruleId) return;
        const controller = new AbortController();

        (async () => {
            const data = await getGraphRule(ruleId, controller.signal);
            if (!data) {
                toast.error("Правило не найдено");
                router.push("/admin/loyalty");
                return;
            }
            setRule(data);

            const graph = data.graph && typeof data.graph === "object" ? (data.graph as any) : buildDefaultGraph();
            setGraph(graphJsonToFlowState(graph));
        })();

        return () => controller.abort();
    }, [ruleId, router, setGraph]);

    const handleSave = useCallback(async () => {
        if (!rule) return;

        setSaving(true);
        try {
            const graphJson = flowStateToGraphJson(flowState);

            const ok = await updateGraphRule(rule.id, {
                name: rule.name,
                topic: rule.topic,
                priority: rule.priority,
                isActive: rule.isActive,
                description: rule.description,
                maxExecutions: rule.maxExecutions,
                graph: graphJson,
            });

            if (!ok) {
                toast.error("Не удалось сохранить граф");
                return;
            }
            toast.success("Граф сохранен");
        } finally {
            setSaving(false);
        }
    }, [flowState, rule]);

    return (
        <AccessGate capability={[Permissions.LOYALTY_GRAPH_RULES_READ, Permissions.LOYALTY_GRAPH_RULES_UPDATE]}>
            <PageShell
                title={rule?.name ? `${rule.name} — Автоматизация` : "Автоматизация"}
                description="Редактор логики выполнения правила."
                variant="transparent"
                onBack={() => router.push(`/admin/loyalty/${ruleId}`)}

                actions={
                    <div className="flex items-center gap-2">
                        <Button onClick={handleSave} disabled={saving}>
                            {saving ? "Сохранение..." : "Сохранить"}
                        </Button>
                    </div>
                }
            >
                <div className="flex-1 min-h-0">
                    <MetaFlowBuilder context="loyalty" className="min-h-[calc(100vh-200px)] border-0 rounded-none sm:border sm:rounded-lg" />
                </div>
            </PageShell>
        </AccessGate>
    );
}
