"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { TextArea } from "@/components/rplus-ui/TextArea";
import { SwitchCard } from "@/components/rplus-ui/SwitchCard";
import { useTranslation } from "@/components/providers/i18n-provider";
import {
    ScanFieldSourceCatalog,
    ScanFieldAdminItem
} from "@/lib/integration/api";

interface ScanFieldFormProps {
    data: Partial<ScanFieldAdminItem>;
    sources: ScanFieldSourceCatalog;
    isCreate: boolean;
    onChange: (data: Partial<ScanFieldAdminItem>) => void;
}

function getResolverConfigFields(resolver: string, text: (ns: string, key: string) => string) {
    switch (resolver) {
        case "profile":
        case "loyalty_profile":
        case "meta":
        case "partner":
            return [{ key: "path", label: text("integrations", "resolver_path") }];
        case "user_meta":
        case "partner_meta":
            return [{ key: "key", label: text("integrations", "resolver_meta_key") }];
        case "list_lookup":
            return [
                { key: "listKey", label: text("integrations", "resolver_list_key") },
                { key: "matchField", label: text("integrations", "resolver_match_field") },
                { key: "valueField", label: text("integrations", "resolver_value_field") },
            ];
        case "sum":
            return [{ key: "fields", label: text("integrations", "resolver_sum_fields") || "Fields (JSON array)" }];
        default:
            return [];
    }
}

export function ScanFieldForm({ data, sources, isCreate, onChange }: ScanFieldFormProps) {
    const { text } = useTranslation();

    // Local state to handle inputs before bubbling up if needed, 
    // but here we can just proxy directly if performance allows. 
    // For smoother typing, we might want local state but let's try direct control first.

    // Actually, let's use local state for immediate feedback and effect to notify parent? NO, parent state is better for "Save" button availability.
    // The parent controls the "Save" handler, so it needs the latest data.

    const handleChange = (field: keyof ScanFieldAdminItem, value: any) => {
        onChange({ ...data, [field]: value });
    };

    const handleResolverConfigChange = (key: string, value: string) => {
        const currentConfig = data.resolverConfig || {};
        handleChange("resolverConfig", { ...currentConfig, [key]: value });
    };

    const resolver = data.resolver || "profile";
    const configFields = getResolverConfigFields(resolver, text);
    const metaKeyOptions =
        resolver === "user_meta"
            ? sources.userMetaFields
            : resolver === "partner_meta"
                ? sources.partnerMetaFields
                : [];

    return (
        <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                    value={data.key || ""}
                    onUpdate={(v) => handleChange("key", v)}
                    label={text("integrations", "col_key")}
                    placeholder="partner.meta.discount"
                    disabled={!isCreate}
                />
                <Input
                    value={data.title || ""}
                    onUpdate={(v) => handleChange("title", v)}
                    label={text("integrations", "col_title")}
                    placeholder={text("integrations", "placeholder_title")}
                />

                <Select
                    value={data.group || "meta"}
                    onChange={(v) => handleChange("group", v)}
                    label={text("integrations", "col_group") || "Group"}
                    options={sources.groups.map(g => ({ value: g, label: g }))}
                />
                <Select
                    value={data.type || "string"}
                    onChange={(v) => handleChange("type", v)}
                    label={text("integrations", "col_type")}
                    options={sources.types.map(t => ({ value: t, label: t }))}
                    disabled={!isCreate && !data.isCustom}
                />

                <Select
                    value={data.resolver || "profile"}
                    onChange={(v) => handleChange("resolver", v)}
                    label={text("integrations", "col_resolver") || "Resolver"}
                    options={sources.resolvers.map(r => ({ value: r, label: r }))}
                    disabled={!isCreate && !data.isCustom}
                />
                <Input
                    value={String(data.sortOrder ?? 0)}
                    onUpdate={(v) => handleChange("sortOrder", parseInt(v) || 0)}
                    label={text("integrations", "col_order")}
                    type="number"
                    placeholder="0"
                />
            </div>

            <TextArea
                value={data.description || ""}
                onUpdate={(v) => handleChange("description", v)}
                label={text("common", "description")}
                placeholder={text("integrations", "placeholder_description")}
                minRows={2}
            />

            {/* Resolver Config */}
            {configFields.length > 0 && (
                <div className="p-4 border rounded-lg bg-muted/30 space-y-4">
                    <h3 className="text-sm font-medium text-muted-foreground uppercase">{text("integrations", "resolver_config") || "Resolver Config"}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {configFields.map(f => {
                            const isMetaKey = f.key === "key" && (resolver === "user_meta" || resolver === "partner_meta");
                            if (isMetaKey && metaKeyOptions.length > 0) {
                                const options = metaKeyOptions.map(option => ({
                                    value: option.key,
                                    label: option.label || option.key
                                }));

                                return (
                                    <div key={f.key} className="grid grid-cols-1 gap-3">
                                        <Select
                                            label={text("integrations", "resolver_meta_select") || "Select meta field"}
                                            value={data.resolverConfig?.[f.key] || ""}
                                            onChange={(val) => handleResolverConfigChange(f.key, val)}
                                            options={options}
                                            placeholder={text("integrations", "resolver_meta_select_placeholder") || "Choose meta field"}
                                        />
                                        <Input
                                            label={f.label}
                                            value={data.resolverConfig?.[f.key] || ""}
                                            onUpdate={(val) => handleResolverConfigChange(f.key, String(val))}
                                            placeholder={f.label}
                                        />
                                    </div>
                                );
                            }

                            return (
                                <Input
                                    key={f.key}
                                    label={f.label}
                                    value={data.resolverConfig?.[f.key] || ""}
                                    onUpdate={(val) => handleResolverConfigChange(f.key, String(val))}
                                    placeholder={f.label}
                                />
                            );
                        })}
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-4">
                <SwitchCard
                    checked={!!data.isEnabled}
                    onUpdate={(v) => handleChange("isEnabled", v)}
                    title={text("integrations", "col_enabled") || "Enabled"}
                    description={text("integrations", "enabled_desc") || "Is field active"}
                />
                <SwitchCard
                    checked={data.expose !== false}
                    onUpdate={(v) => handleChange("expose", v)}
                    title={text("integrations", "col_expose") || "Expose"}
                    description={text("integrations", "expose_desc") || "Include in /scan output"}
                />
                <SwitchCard
                    checked={!!data.isAdvanced}
                    onUpdate={(v) => handleChange("isAdvanced", v)}
                    title={text("integrations", "col_advanced") || "Advanced"}
                    description={text("integrations", "advanced_desc") || "Show only in advanced view"}
                />
            </div>
        </div>
    );
}
