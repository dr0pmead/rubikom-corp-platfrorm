"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { Button } from "@/components/rplus-ui/Button";
import { useLists } from "./hooks/useLists";
import { useListsFilters } from "./hooks/useListsFilters";
import { buildListRegistryRows, getListRegistryColumns } from "./models/list.registry";
import { buildListFilters } from "./models/list.filters";

import { Input } from "@/components/rplus-ui/Input";
import { Magnifier, Plus } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";

import { useTranslation } from "@/components/providers/i18n-provider";

export default function AdminListsPage() {
  const router = useRouter();
  const { lists, loading } = useLists();
  const { query, setQuery, source, setSource, onlySync, setOnlySync, filtered } = useListsFilters(lists);
  const { text } = useTranslation();

  const filters = buildListFilters({ source, setSource, onlySync, setOnlySync, text });

  const rows = useMemo(
    () =>
      buildListRegistryRows(filtered, {
        onOpen: (list) => router.push(`/admin/lists/${list.id}`),
        text,
      }),
    [filtered, router, text]
  );

  const columns = useMemo(() => getListRegistryColumns(text), [text]);

  return (
    <AccessGate capability={[Permissions.META_LISTS_READ, Permissions.META_LISTS_MANAGE]}>
      <PageShell
        title={text("lists", "title")}
        variant="transparent"
        actions={
          <Button onClick={() => router.push("/admin/lists/create")}>
            <Icon data={Plus} size={16} />
            {text("lists", "create_new")}
          </Button>
        }
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder={text("lists", "search_placeholder")}
            leadingIcon={Magnifier}
            size="l"
            clearable
            className="w-full"
          />
        }
        toolbar={<PageFilters className="flex-wrap justify-end" filters={filters} />}
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            columns={columns}
            rows={rows}
            isLoading={loading}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg"
            emptyState={
              <EmptyState
                title={text("lists", "empty_title")}
                description={text("lists", "empty_desc")}
                action={<Button onClick={() => router.push("/admin/lists/create")}>{text("lists", "create_new")}</Button>}
              />
            }
          />
        </div>
      </PageShell>
    </AccessGate>
  );
}

