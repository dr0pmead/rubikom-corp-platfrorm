"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AccessGate } from "@/components/auth/AccessGate";
import { Permissions } from "@/lib/access/permissions";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { PageFilters } from "@/components/rplus-ui/PageFilters";
import { EmptyState } from "@/components/rplus-ui/EmptyState";
import { EntityCreateDialog } from "@/components/rplus-ui/EntityCreateDialog";
import { RegistryTable } from "@/components/rplus-ui/registry/RegistryTable";
import { Button } from "@/components/rplus-ui/Button";
import { useLists } from "./hooks/useLists";
import { useListsFilters } from "./hooks/useListsFilters";
import { buildListRegistryRows, LIST_REGISTRY_COLUMNS } from "./models/list.registry";
import { buildListFilters } from "./models/list.filters";
import { CREATE_LIST_FORM_SCHEMA } from "./models/list.form";

import { Input } from "@/components/rplus-ui/Input";
import { Magnifier, Plus } from "@gravity-ui/icons";
import { Icon } from "@gravity-ui/uikit";

export default function AdminListsPage() {
  const router = useRouter(); // Added router
  const { lists } = useLists();
  const { query, setQuery, category, setCategory, onlySync, setOnlySync, filtered } = useListsFilters(lists);
  const [createOpen, setCreateOpen] = useState(false);

  const filters = buildListFilters({ category, setCategory, onlySync, setOnlySync });

  const rows = useMemo(() =>
    buildListRegistryRows(filtered, {
      onOpen: (list) => router.push(`/admin/lists/${list.id}`)
    }),
    [filtered, router]
  );

  return (
    <AccessGate capability={[Permissions.META_LISTS_READ, Permissions.META_LISTS_MANAGE]}>
      <PageShell
        title="Списки"
        variant="transparent"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Icon data={Plus} size={16} />
            Создать список
          </Button>
        }
        search={
          <Input
            value={query}
            onUpdate={setQuery}
            placeholder="Поиск по спискам..."
            leadingIcon={Magnifier}
            size="l"
            clearable
            className="w-full"
          />
        }
        toolbar={
          <PageFilters className="flex-wrap justify-end" filters={filters} />
        }
      >
        <div className="flex-1 min-h-0">
          <RegistryTable
            columns={LIST_REGISTRY_COLUMNS}
            rows={rows}
            className="h-full border-0 rounded-none sm:border sm:rounded-lg"
            emptyState={
              <EmptyState
                title="Списки не найдены"
                description="Скорректируйте фильтры или создайте новый справочник."
                action={<Button onClick={() => setCreateOpen(true)}>Создать список</Button>}
              />
            }
          />
        </div>

        <EntityCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title="Создать список"
          description="Настройте новый справочник для платформы."
          submitLabel="Создать"
          schema={CREATE_LIST_FORM_SCHEMA}
        />
      </PageShell>
    </AccessGate >
  );
}
