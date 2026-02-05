"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import { PageShell } from "@/components/rplus-ui/PageShell";
import { Button } from "@/components/rplus-ui/Button";
import { EmptyState as EmptyStateBase } from "@/components/rplus-ui/EmptyState";
import { Input } from "@/components/rplus-ui/Input";
import { Select } from "@/components/rplus-ui/Select";
import { TreeView, type TreeNode as TreeViewNode } from "@/components/rplus-ui/TreeView";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/auth/store";
import { isValidTenantId } from "@/lib/auth/tenant";
import {
  createOrgAssignment,
  createOrgNode,
  deleteOrgNode,
  getOrgUserProfiles,
  listNodeAssignments,
  listOrgNodes,
  updateOrgAssignment,
  updateOrgNode,
  type OrgNodeListItem,
  type OrgUserProfile,
} from "@/lib/organization/api";
import { listUsers } from "@/lib/users/api/user";
import { getHrFileUrl } from "@/lib/hr/api/files";
import type { UserListItem } from "@/lib/users/api/types";
import { Icon, Skeleton } from "@gravity-ui/uikit";
import {
  Briefcase,
  Factory,
  Folder,
  FileText,
  Persons,
  Person,
  PersonPlus,
  Pencil,
  TrashBin,
  Gear,
  Plus,
  StarFill,
  CrownDiamond
} from "@gravity-ui/icons";
import { ActionMenu } from "@/components/rplus-ui/ActionMenu";

type TreeNode = OrgNodeListItem & { children: TreeNode[] };

const NODE_LABELS: Record<string, string> = {
  group: "Группа",
  organization: "Организация",
  division: "Подразделение",
  department: "Отдел",
  team: "Команда",
};

function NodeIcon({ type, size = 16 }: { type: string; size?: number }) {
  const normalized = type.toLowerCase();
  switch (normalized) {
    case "group":
      return <Icon data={Briefcase} size={size} />;
    case "organization":
      return <Icon data={Factory} size={size} />;
    case "division":
      return <Icon data={Folder} size={size} />;
    case "department":
      return <Icon data={FileText} size={size} />;
    case "team":
      return <Icon data={Persons} size={size} />;
    default:
      return <Icon data={Folder} size={size} />;
  }
}

function getNodeIcon(type: string): any {
  const normalized = type.toLowerCase();
  switch (normalized) {
    case "group": return Briefcase;
    case "organization": return Factory;
    case "division": return Folder;
    case "department": return FileText;
    case "team": return Persons;
    default: return Folder;
  }
}

function toTreeViewNodes(nodes: TreeNode[]): TreeViewNode[] {
  return nodes.map((node): TreeViewNode => {
    const type = normalizeType(node.type);
    const needsHead = REQUIRED_HEAD_TYPES.has(type);
    const missingHead = needsHead && !node.headUserId;

    return {
      id: node.id,
      name: node.name,
      icon: getNodeIcon(node.type),
      children: node.children.length > 0 ? toTreeViewNodes(node.children) : undefined,
      badge: missingHead ? (
        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" title="Нет руководителя" />
      ) : undefined,
    };
  });
}

const REQUIRED_HEAD_TYPES = new Set(["group", "organization", "department"]);

const CHILD_RULES: Record<string, string[]> = {
  group: ["organization"],
  organization: ["division", "department"],
  division: ["department"],
  department: ["team"],
  team: [],
};

function normalizeType(type: string) {
  return type.trim().toLowerCase();
}

function buildTree(nodes: OrgNodeListItem[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];
  nodes.forEach((node) => {
    map.set(node.id, { ...node, children: [] });
  });
  nodes.forEach((node) => {
    const entry = map.get(node.id);
    if (!entry) return;
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(entry);
    } else {
      roots.push(entry);
    }
  });
  const sortChildren = (items: TreeNode[]) => {
    items.sort((a, b) => a.path.localeCompare(b.path));
    items.forEach((item) => sortChildren(item.children));
  };
  sortChildren(roots);
  return roots;
}

function getInitials(profile: OrgUserProfile) {
  const parts = [profile.firstName, profile.lastName].filter(Boolean);
  if (parts.length === 0) return "U";
  return parts
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatFullName(profile: OrgUserProfile) {
  return [profile.lastName, profile.firstName, profile.middleName].filter(Boolean).join(" ");
}

export default function OrganizationPage() {
  const tenantId = useAuthStore((s) => s.tenantId);
  const [nodes, setNodes] = useState<OrgNodeListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [assigningHead, setAssigningHead] = useState(false);
  const [headProfile, setHeadProfile] = useState<OrgUserProfile | null>(null);
  const [employees, setEmployees] = useState<OrgUserProfile[]>([]);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [addingEmployee, setAddingEmployee] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState("");

  // Deferred save: local pending state
  const [pendingHeadUserId, setPendingHeadUserId] = useState<string | null>(null);
  const [pendingHeadProfile, setPendingHeadProfile] = useState<OrgUserProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadNodes = useCallback(async (selectId?: string) => {
    if (!isValidTenantId(tenantId)) return;
    setLoading(true);
    try {
      const data = await listOrgNodes({ includeHeads: true, tenantId });
      setNodes(data);
      setSelectedId((prev) => {
        if (selectId && data.some((n) => n.id === selectId)) {
          return selectId;
        }
        if (prev && data.some((n) => n.id === prev)) {
          return prev;
        }
        if (!prev && data.length > 0) {
          return data[0].id;
        }
        return prev ?? null;
      });
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    loadNodes();
  }, [loadNodes]);

  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const nodeMap = useMemo(() => {
    const map = new Map<string, OrgNodeListItem>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const selectedNode = selectedId ? nodeMap.get(selectedId) ?? null : null;

  useEffect(() => {
    if (!selectedNode?.headUserId) {
      setHeadProfile(null);
      return;
    }

    getOrgUserProfiles([selectedNode.headUserId]).then((profiles) => {
      const profile = profiles[selectedNode.headUserId!];
      setHeadProfile(profile ?? null);
    });
  }, [selectedNode?.headUserId]);

  useEffect(() => {
    setAssigningHead(false);
    // Reset pending head when switching nodes
    setPendingHeadUserId(null);
    setPendingHeadProfile(null);
  }, [selectedNode?.id]);

  // Collect all users who are already HEADs anywhere
  const existingHeadUserIds = useMemo(
    () => new Set(nodes.filter((n) => n.headUserId).map((n) => n.headUserId!)),
    [nodes]
  );

  useEffect(() => {
    if (!selectedNode) {
      setEmployees([]);
      return;
    }

    setEmployeeLoading(true);
    listNodeAssignments(selectedNode.id, "EMPLOYEE")
      .then(async (assignments) => {
        const userIds = assignments.map((a) => a.userId).filter(Boolean);
        const profiles = await getOrgUserProfiles(userIds);
        setEmployees(userIds.map((id) => profiles[id]).filter(Boolean));
      })
      .finally(() => setEmployeeLoading(false));
  }, [selectedNode?.id]);

  const handleCreateChild = async (type: string, name: string) => {
    if (!selectedNode) return;
    try {
      const payload = {
        parentId: selectedNode.id,
        name,
        type: type.toUpperCase(),
      };
      const res = await createOrgNode(payload);
      const newId = res?.id ?? res?.Id;
      toast.success(`${NODE_LABELS[normalizeType(type)] ?? type} создан`);
      await loadNodes(newId ? String(newId) : undefined);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при создании");
    }
  };

  const handleAssignHead = (user: UserListItem) => {
    if (!selectedNode) return;
    // Local-only: store pending selection
    setPendingHeadUserId(user.userId);
    // Get profile from users list
    const profile = users.find((u) => u.userId === user.userId);
    if (profile) {
      setPendingHeadProfile({
        userId: profile.userId,
        firstName: profile.firstName ?? null,
        lastName: profile.lastName ?? null,
        middleName: profile.middleName ?? null,
        avatarId: profile.avatarId ?? null,
      });
    }
    setAssigningHead(false);
  };

  const handleSaveHead = async () => {
    if (!selectedNode || !pendingHeadUserId) return;
    setIsSaving(true);
    try {
      await createOrgAssignment({
        nodeId: selectedNode.id,
        userId: pendingHeadUserId,
        role: "HEAD",
      });
      setPendingHeadUserId(null);
      setPendingHeadProfile(null);
      toast.success("Изменения сохранены");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при сохранении");
    } finally {
      setIsSaving(false);
    }
  };

  // Computed: is there a pending change to save?
  const isDirty = pendingHeadUserId !== null;

  const handleRemoveHead = async () => {
    if (!selectedNode?.headAssignmentId) return;
    try {
      await updateOrgAssignment(selectedNode.headAssignmentId, { isDeleted: true });
      toast.success("Руководитель снят");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при снятии руководителя");
    }
  };

  const handleAddEmployee = async (user: UserListItem) => {
    if (!selectedNode) return;
    try {
      await createOrgAssignment({
        nodeId: selectedNode.id,
        userId: user.userId,
        role: "EMPLOYEE",
      });
      setAddingEmployee(false);
      toast.success("Сотрудник добавлен");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при добавлении сотрудника");
    }
  };

  const handleAddDeputy = async (user: UserListItem) => {
    if (!selectedNode) return;
    try {
      await createOrgAssignment({
        nodeId: selectedNode.id,
        userId: user.userId,
        role: "DEPUTY",
      });
      toast.success("Заместитель назначен");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при назначении заместителя");
    }
  };

  const handleAddSubordinate = async (user: UserListItem) => {
    if (!selectedNode) return;
    try {
      // Subordinates are direct reports to head, use EMPLOYEE role but different context
      await createOrgAssignment({
        nodeId: selectedNode.id,
        userId: user.userId,
        role: "EMPLOYEE", // Backend treats them as employees in org/division context
      });
      toast.success("Подчинённый добавлен");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при добавлении подчинённого");
    }
  };

  const handleRenameNode = async () => {
    if (!selectedNode || !newName.trim()) return;
    try {
      await updateOrgNode(selectedNode.id, { name: newName.trim() });
      setEditingName(false);
      toast.success("Название обновлено");
      await loadNodes(selectedNode.id);
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при переименовании");
    }
  };

  const handleDeleteNode = async () => {
    if (!selectedNode) return;
    if (!window.confirm(`Удалить "${selectedNode.name}"? Это действие нельзя отменить.`)) return;
    try {
      await deleteOrgNode(selectedNode.id);
      toast.success("Узел удалён");
      await loadNodes();
    } catch (e: any) {
      toast.error(e?.message ?? "Ошибка при удалении");
    }
  };

  useEffect(() => {
    if (selectedNode) {
      setNewName(selectedNode.name);
      setEditingName(false);
      setAddingEmployee(false);
    }
  }, [selectedNode?.id]);
  const isEmpty = nodes.length === 0;

  return (
    <PageShell
      title="Оргструктура"
      actions={
        <Button
          size="l"
          view="action"
          onClick={handleSaveHead}
          disabled={!isDirty || isSaving}
          loading={isSaving}
        >
          Сохранить
        </Button>
      }
    >
      <div className="flex-1 flex min-h-0 rounded-2xl border border-border/40 bg-surface shadow-sm overflow-hidden">
        {isEmpty ? (
          <EmptyState onCreateRoot={async (type) => {
            const res = await createOrgNode({ name: type === "GROUP" ? "Новая группа" : "Новая организация", type });
            const newId = res?.id ?? res?.Id;
            await loadNodes(newId ? String(newId) : undefined);
          }} />
        ) : (
          <>
            <div className="w-[30%] min-w-[260px] border-r border-border/40 p-4 overflow-y-auto">
              {loading && nodes.length === 0 ? (
                <div className="text-sm text-muted-foreground">Загрузка структуры...</div>
              ) : (
                <TreeView
                  nodes={toTreeViewNodes(tree)}
                  selectedId={selectedId ?? undefined}
                  onSelect={setSelectedId}
                  defaultExpanded={tree.map((n) => n.id)}
                />
              )}
            </div>
            <div className="flex-1 p-6 overflow-y-auto">
              {!selectedNode ? (
                <div className="text-sm text-muted-foreground">Выберите подразделение слева</div>
              ) : (
                <OrgNodeDetails
                  node={selectedNode}
                  parent={selectedNode.parentId ? nodeMap.get(selectedNode.parentId) ?? null : null}
                  headProfile={pendingHeadProfile ?? headProfile}
                  pendingHeadProfile={pendingHeadProfile}
                  assigningHead={assigningHead}
                  onStartAssign={() => setAssigningHead(true)}
                  onCancelAssign={() => setAssigningHead(false)}
                  onAssign={handleAssignHead}
                  onRemoveHead={handleRemoveHead}
                  onSave={handleSaveHead}
                  isSaving={isSaving}
                  isDirty={isDirty}
                  existingHeadUserIds={existingHeadUserIds}
                  children={treeFindChildren(tree, selectedNode.id)}
                  onSelectChild={setSelectedId}
                  onCreateChild={handleCreateChild}
                  employees={employees}
                  employeeLoading={employeeLoading}
                  addingEmployee={addingEmployee}
                  onStartAddEmployee={() => setAddingEmployee(true)}
                  onCancelAddEmployee={() => setAddingEmployee(false)}
                  onAddEmployee={handleAddEmployee}
                  onAddDeputy={handleAddDeputy}
                  onAddSubordinate={handleAddSubordinate}
                  editingName={editingName}
                  newName={newName}
                  onStartEditName={() => { setNewName(selectedNode.name); setEditingName(true); }}
                  onCancelEditName={() => setEditingName(false)}
                  onChangeName={setNewName}
                  onSaveName={handleRenameNode}
                  onDelete={handleDeleteNode}
                />
              )}
            </div>
          </>
        )}
      </div>
    </PageShell>
  );
}

function treeFindChildren(nodes: TreeNode[], id: string): TreeNode[] {
  for (const node of nodes) {
    if (node.id === id) return node.children;
    const found = treeFindChildren(node.children, id);
    if (found.length > 0) return found;
  }
  return [];
}

// ─────────────────────────────────────────────────────────────────────────────
// QuickActionsBar - Удобные кнопки создания с inline формами
// ─────────────────────────────────────────────────────────────────────────────

// Role assignment rules per node type
// GROUP: Head (max 2), Deputy
// ORGANIZATION: Head, Deputy, Subordinate (direct reports)
// DIVISION: Head, Deputy, Subordinate
// DEPARTMENT: Head, Deputy, Employee
// TEAM: Head, Deputy, Employee

type ActionMode = null | "child" | "head" | "deputy" | "employee" | "subordinate";

const ROLE_LABELS: Record<string, string> = {
  head: "Руководитель",
  deputy: "Заместитель",
  employee: "Сотрудник",
  subordinate: "Подчинённый",
};

function QuickActionsBar({
  parentType,
  onCreateChild,
  onAddEmployee,
  hasHead,
  headCount = 0,
  onAssignHead,
  onAssignDeputy,
  onAddSubordinate,
  existingHeadUserIds = new Set(),
}: {
  parentType: string;
  onCreateChild: (type: string, name: string) => void;
  onAddEmployee: (user: UserListItem, role: string) => void;
  hasHead: boolean;
  headCount?: number; // For GROUP - track number of heads (max 2)
  onAssignHead: (user: UserListItem) => void;
  onAssignDeputy?: (user: UserListItem) => void;
  onAddSubordinate?: (user: UserListItem) => void;
  existingHeadUserIds?: Set<string>;
}) {
  const normalized = normalizeType(parentType);
  const allowedChildren = CHILD_RULES[normalized] ?? [];

  const [mode, setMode] = useState<ActionMode>(null);
  const [childType, setChildType] = useState(allowedChildren[0] ?? "");
  const [newName, setNewName] = useState("");

  // Users list for Select dropdown
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");

  // Role-based visibility rules
  const canAddEmployee = normalized === "department" || normalized === "team";
  const canAddSubordinate = normalized === "organization" || normalized === "division";
  const canAddHead = normalized === "group" ? headCount < 2 : !hasHead;
  const canAddDeputy = true; // All types can have deputies

  // Update childType when allowedChildren changes
  useEffect(() => {
    setChildType(allowedChildren[0] ?? "");
  }, [allowedChildren]);

  // Load users when entering person mode - enrich with OrgProfile for FIO/avatar
  useEffect(() => {
    if (mode === "head" || mode === "deputy" || mode === "employee" || mode === "subordinate") {
      setUsersLoading(true);
      listUsers("", 1, 100)
        .then(async (res) => {
          const items = res.items ?? [];
          if (items.length === 0) {
            setUsers([]);
            return;
          }
          // Enrich with OrgProfile for accurate FIO and avatarId
          const userIds = items.map((u) => u.userId);
          const profiles = await getOrgUserProfiles(userIds);

          // Merge profile data into users
          const enriched = items.map((user) => {
            const profile = profiles[user.userId];
            if (!profile) return user;
            return {
              ...user,
              firstName: profile.firstName || user.firstName,
              lastName: profile.lastName || user.lastName,
              middleName: profile.middleName || user.middleName,
              avatarId: profile.avatarId,
            };
          });
          setUsers(enriched);
        })
        .finally(() => setUsersLoading(false));
    }
  }, [mode]);

  const handleCreateChild = () => {
    if (!childType || !newName.trim()) return;
    onCreateChild(childType, newName.trim());
    setNewName("");
    setMode(null);
  };

  const handleUserSelect = (userId: string) => {
    setSelectedUserId(userId);
    const user = users.find((u) => u.userId === userId);
    if (!user) return;

    switch (mode) {
      case "head":
        onAssignHead(user);
        break;
      case "deputy":
        onAssignDeputy?.(user);
        break;
      case "employee":
        onAddEmployee(user, "EMPLOYEE");
        break;
      case "subordinate":
        onAddSubordinate?.(user);
        break;
    }
    setSelectedUserId("");
    setMode(null);
  };

  const reset = () => {
    setMode(null);
    setNewName("");
    setSelectedUserId("");
  };

  // Build user options for Select with avatars
  // Filter out existing HEADs when in head mode to prevent duplicate assignments
  const filteredUsers = mode === "head"
    ? users.filter((u) => !existingHeadUserIds.has(u.userId))
    : users;

  const userOptions = filteredUsers.map((u) => {
    const fio = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(" ");
    const initials = [u.lastName?.[0], u.firstName?.[0]].filter(Boolean).join("").toUpperCase() || "?";
    // Build avatar URL from avatarId if available
    const avatarUrl = u.avatarId ? getHrFileUrl(u.userId, u.avatarId) : undefined;
    return {
      value: u.userId,
      label: fio || u.login || u.email || "Без имени",
      sublabel: u.email || u.login,
      avatarUrl,
      avatarInitials: initials,
    };
  });

  // ─── INLINE FORMS ─────────────────────────────────────────────────────────

  // Child creation form
  if (mode === "child") {
    return (
      <div className="p-4 rounded-[12px] bg-[#18181b] space-y-3">
        <div className="text-[12px] font-medium text-[#71717a] uppercase tracking-wider">
          Создать подразделение
        </div>
        <div className="flex items-center gap-2">
          {allowedChildren.length > 1 && (
            <Select
              value={childType}
              onChange={(v) => setChildType(v)}
              options={allowedChildren.map((t) => ({ value: t, label: NODE_LABELS[t] }))}
              className="w-[160px]"
            />
          )}
          <Input
            value={newName}
            onUpdate={setNewName}
            placeholder={allowedChildren.length === 1 ? `Название ${NODE_LABELS[childType]}` : "Название"}
            className="flex-1"
            autoFocus
          />
          <button
            onClick={handleCreateChild}
            disabled={!newName.trim()}
            className="h-[36px] px-4 rounded-[8px] bg-[#3f3f46] hover:bg-[#52525b] disabled:opacity-40 transition-colors text-[13px] font-medium text-[#fafafa]"
          >
            Создать
          </button>
          <button onClick={reset} className="h-[36px] px-2 text-[12px] text-[#71717a] hover:text-[#a1a1aa]">
            Отмена
          </button>
        </div>
      </div>
    );
  }

  // User selection form (for any person mode)
  if (mode === "head" || mode === "deputy" || mode === "employee" || mode === "subordinate") {
    const title = ROLE_LABELS[mode] ?? "Назначить";
    return (
      <div className="p-4 rounded-[12px] bg-[#18181b] space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[12px] font-medium text-[#71717a] uppercase tracking-wider">
            {title}
          </div>
          <button onClick={reset} className="text-[12px] text-[#71717a] hover:text-[#a1a1aa]">
            Отмена
          </button>
        </div>
        <Select
          value={selectedUserId}
          onChange={handleUserSelect}
          options={userOptions}
          placeholder="Выберите сотрудника..."
          searchable
          searchPlaceholder="Поиск по ФИО..."
          loading={usersLoading}
        />
      </div>
    );
  }

  // ─── DEFAULT: ACTION BUTTONS ──────────────────────────────────────────────

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Child creation */}
      {allowedChildren.length > 0 && (
        <button
          onClick={() => setMode("child")}
          className="h-[32px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[13px] font-medium text-[#a1a1aa] hover:text-[#fafafa]"
        >
          + {allowedChildren.length === 1 ? NODE_LABELS[allowedChildren[0]] : "Подразделение"}
        </button>
      )}

      {/* Head assignment */}
      {canAddHead && (
        <button
          onClick={() => setMode("head")}
          className="h-[32px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[13px] font-medium text-[#a1a1aa] hover:text-[#fafafa]"
        >
          + Руководитель
        </button>
      )}

      {/* Deputy */}
      {canAddDeputy && (
        <button
          onClick={() => setMode("deputy")}
          className="h-[32px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[13px] font-medium text-[#a1a1aa] hover:text-[#fafafa]"
        >
          + Заместитель
        </button>
      )}

      {/* Employee - only for Department and Team */}
      {canAddEmployee && (
        <button
          onClick={() => setMode("employee")}
          className="h-[32px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[13px] font-medium text-[#a1a1aa] hover:text-[#fafafa]"
        >
          + Сотрудник
        </button>
      )}

      {/* Subordinate - only for Organization and Division */}
      {canAddSubordinate && (
        <button
          onClick={() => setMode("subordinate")}
          className="h-[32px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[13px] font-medium text-[#a1a1aa] hover:text-[#fafafa]"
        >
          + Подчинённый
        </button>
      )}
    </div>
  );
}

function OrgNodeDetails({
  node,
  parent,
  headProfile,
  pendingHeadProfile,
  assigningHead,
  onStartAssign,
  onCancelAssign,
  onAssign,
  onRemoveHead,
  onSave,
  isSaving,
  isDirty,
  existingHeadUserIds,
  children,
  onSelectChild,
  onCreateChild,
  employees,
  employeeLoading,
  addingEmployee,
  onStartAddEmployee,
  onCancelAddEmployee,
  onAddEmployee,
  onAddDeputy,
  onAddSubordinate,
  editingName,
  newName,
  onStartEditName,
  onCancelEditName,
  onChangeName,
  onSaveName,
  onDelete,
}: {
  node: OrgNodeListItem;
  parent: OrgNodeListItem | null;
  headProfile: OrgUserProfile | null;
  pendingHeadProfile: OrgUserProfile | null;
  assigningHead: boolean;
  onStartAssign: () => void;
  onCancelAssign: () => void;
  onAssign: (user: UserListItem) => void;
  onRemoveHead: () => void;
  onSave: () => void;
  isSaving: boolean;
  isDirty: boolean;
  existingHeadUserIds: Set<string>;
  children: TreeNode[];
  onSelectChild: (id: string) => void;
  onCreateChild: (type: string, name: string) => void;
  employees: OrgUserProfile[];
  employeeLoading: boolean;
  addingEmployee: boolean;
  onStartAddEmployee: () => void;
  onCancelAddEmployee: () => void;
  onAddEmployee: (user: UserListItem) => void;
  onAddDeputy: (user: UserListItem) => void;
  onAddSubordinate: (user: UserListItem) => void;
  editingName: boolean;
  newName: string;
  onStartEditName: () => void;
  onCancelEditName: () => void;
  onChangeName: (name: string) => void;
  onSaveName: () => void;
  onDelete: () => void;
}) {
  const type = normalizeType(node.type);
  const label = NODE_LABELS[type] ?? node.type;

  return (
    <div className="space-y-5">
      {/* ─────────────────────────────────────────────────────────────────────
          HEADER: Node Identity + Actions
          Yandex-style: Large icon container, strict typography, minimal actions
      ───────────────────────────────────────────────────────────────────── */}
      <header className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Icon container - Input-style 36px */}
          <div className="w-[44px] h-[44px] rounded-[10px] bg-[#27272a] flex items-center justify-center">
            <span className="text-[#71717a]">
              <NodeIcon type={type} size={22} />
            </span>
          </div>

          <div className="space-y-0.5">
            {editingName ? (
              <div className="flex items-center gap-2">
                <Input
                  value={newName}
                  onUpdate={onChangeName}
                  className="w-56"
                  autoFocus
                />
                <Button size="m" onClick={onSaveName}>Сохранить</Button>
                <Button size="m" view="flat" onClick={onCancelEditName}>Отмена</Button>
              </div>
            ) : (
              <h1 className="text-[18px] font-semibold text-[#fafafa] tracking-tight">
                {node.name}
              </h1>
            )}
            <p className="text-[13px] text-[#71717a]">
              {label}{parent ? <span className="text-[#52525b]"> · </span> : null}
              {parent && <span className="text-[#71717a]">{parent.name}</span>}
            </p>
          </div>
        </div>

        {/* Actions */}
        <ActionMenu
          align="end"
          side="bottom"
          trigger={
            <button className="h-[36px] w-[36px] rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors flex items-center justify-center">
              <Icon data={Gear} size={16} className="text-[#71717a]" />
            </button>
          }
          items={[
            [
              { icon: Pencil, label: "Переименовать", onClick: onStartEditName },
            ],
            [
              { icon: TrashBin, label: "Удалить", onClick: onDelete, destructive: true },
            ],
          ]}
        />
      </header>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION: Быстрые действия (Quick Actions)
      ───────────────────────────────────────────────────────────────────── */}
      < QuickActionsBar
        parentType={type}
        onCreateChild={onCreateChild}
        onAddEmployee={(user, role) => onAddEmployee(user)
        }
        hasHead={!!headProfile}
        onAssignHead={onAssign}
        onAssignDeputy={onAddDeputy}
        onAddSubordinate={onAddSubordinate}
        existingHeadUserIds={existingHeadUserIds}
      />

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION: Руководитель (Manager) - Inline compact layout
      ───────────────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-6 px-4 py-3 rounded-[10px] bg-[#18181b]">
        <div className="text-[12px] font-medium text-[#71717a] uppercase tracking-wider shrink-0 w-[100px]">
          Руководитель
        </div>
        <ManagerCard
          profile={headProfile}
          assigning={assigningHead}
          loading={employeeLoading}
          onStartAssign={onStartAssign}
          onCancelAssign={onCancelAssign}
          onAssign={onAssign}
          onRemove={onRemoveHead}
        />
      </div>

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION: Состав (Child Nodes)
      ───────────────────────────────────────────────────────────────────── */}
      < section className="rounded-[10px] bg-[#18181b] p-4 space-y-3" >
        <div className="flex items-center justify-between">
          <div className="text-[12px] font-medium text-[#71717a] uppercase tracking-wider">
            Состав
          </div>
          <ContextAwareAddButton
            parentType={type}
            onCreate={(childType, name) => onCreateChild(childType, name)}
          />
        </div>

        {
          children.length === 0 ? (
            <div className="text-[13px] text-[#52525b]">Нет вложенных подразделений</div>
          ) : (
            <div className="space-y-1">
              {children.map((child) => (
                <button
                  key={child.id}
                  className="w-full flex items-center gap-2.5 h-[36px] px-3 rounded-[8px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-left"
                  onClick={() => onSelectChild(child.id)}
                >
                  <span className="text-[#71717a]">
                    <NodeIcon type={child.type} size={16} />
                  </span>
                  <span className="text-[14px] font-medium text-[#fafafa] truncate flex-1">
                    {child.name}
                  </span>
                  <span className="text-[12px] text-[#52525b]">
                    {NODE_LABELS[normalizeType(child.type)]}
                  </span>
                </button>
              ))}
            </div>
          )
        }
      </section >

      {/* ─────────────────────────────────────────────────────────────────────
          SECTION: Сотрудники (Employees)
      ───────────────────────────────────────────────────────────────────── */}
      < section className="rounded-[10px] bg-[#18181b] p-4 space-y-3" >
        <div className="flex items-center justify-between">
          <div className="text-[12px] font-medium text-[#71717a] uppercase tracking-wider">
            Сотрудники
          </div>
          {!addingEmployee && (
            <button
              onClick={onStartAddEmployee}
              className="flex items-center gap-1.5 h-[28px] px-2.5 rounded-[6px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[12px] font-medium text-[#a1a1aa]"
            >
              <Icon data={PersonPlus} size={14} />
              Добавить
            </button>
          )}
        </div>

        {
          addingEmployee && (
            <div className="p-3 rounded-[8px] bg-[#27272a] space-y-2">
              <UserSearchSelect onSelect={onAddEmployee} />
              <button
                onClick={onCancelAddEmployee}
                className="text-[12px] text-[#71717a] hover:text-[#a1a1aa] transition-colors"
              >
                Отмена
              </button>
            </div>
          )
        }

        {
          employeeLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 h-[44px] px-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : employees.length === 0 && !addingEmployee ? (
            <div className="text-[13px] text-[#52525b]">Сотрудников пока нет</div>
          ) : (
            <div className="space-y-1">
              {employees.map((employee) => {
                const isHead = employee.userId === headProfile?.userId;
                const avatarUrl = employee.avatarId ? getHrFileUrl(employee.userId, employee.avatarId) : null;

                return (
                  <div
                    key={employee.userId}
                    className="flex items-center gap-3 h-[44px] px-3"
                  >
                    {/* Avatar */}
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt=""
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-[#3f3f46] flex items-center justify-center text-[11px] font-semibold text-[#a1a1aa]">
                        {getInitials(employee)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-medium text-[#fafafa] truncate">
                          {formatFullName(employee)}
                        </span>
                        {/* Crown icon for HEAD - after name */}
                        {isHead && (
                          <svg
                            viewBox="0 0 24 24"
                            className="w-[14px] h-[14px] text-amber-400 shrink-0"
                            fill="currentColor"
                          >
                            <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                          </svg>
                        )}
                      </div>
                      <div className="text-[11px] text-[#52525b]">
                        {isHead ? "Руководитель" : (employee.status ?? "Сотрудник")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        }
      </section >
    </div >
  );
}

function ManagerCard({
  profile,
  assigning,
  loading,
  onStartAssign,
  onCancelAssign,
  onAssign,
  onRemove,
}: {
  profile: OrgUserProfile | null;
  assigning: boolean;
  loading?: boolean;
  onStartAssign: () => void;
  onCancelAssign: () => void;
  onAssign: (user: UserListItem) => void;
  onRemove: () => void;
}) {
  // Loading skeleton state
  if (loading) {
    return (
      <div className="flex items-center gap-3 flex-1">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-4 w-32 rounded" />
      </div>
    );
  }

  if (assigning) {
    return (
      <div className="space-y-2">
        <UserSearchSelect onSelect={onAssign} />
        <button
          onClick={onCancelAssign}
          className="text-[12px] text-[#71717a] hover:text-[#a1a1aa] transition-colors"
        >
          Отмена
        </button>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center gap-3 flex-1">
        {/* Placeholder avatar with dashed border */}
        <div className="h-10 w-10 rounded-full border-2 border-dashed border-zinc-600 flex items-center justify-center">
          <Icon data={Person} size={18} className="text-zinc-600" />
        </div>

        <span className="text-[14px] text-zinc-500">
          Не назначен
        </span>

        <div className="flex-1" />

        <button
          onClick={onStartAssign}
          className="text-[12px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          Назначить
        </button>
      </div>
    );
  }

  // Build avatar URL if available
  const avatarUrl = profile.avatarId ? getHrFileUrl(profile.userId, profile.avatarId) : null;

  return (
    <div className="flex items-center gap-3 flex-1">
      {/* Premium avatar with subtle ring */}
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          className="h-10 w-10 rounded-full object-cover ring-2 ring-white/5"
        />
      ) : (
        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-zinc-600 to-zinc-700 flex items-center justify-center text-[12px] font-semibold text-zinc-300 ring-2 ring-white/5">
          {getInitials(profile)}
        </div>
      )}

      {/* Name only - no redundant role subtitle */}
      <span className="text-[14px] font-medium text-zinc-100">
        {formatFullName(profile)}
      </span>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Premium ghost buttons */}
      <button
        onClick={onStartAssign}
        className="text-[12px] font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        Изменить
      </button>
      <button
        onClick={onRemove}
        className="text-[12px] font-medium text-zinc-500 hover:text-red-400 transition-colors"
      >
        Снять
      </button>
    </div>
  );
}

function ContextAwareAddButton({
  parentType,
  onCreate,
}: {
  parentType: string;
  onCreate: (type: string, name: string) => void;
}) {
  const normalized = normalizeType(parentType);
  const allowed = CHILD_RULES[normalized] ?? [];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [childType, setChildType] = useState(allowed[0] ?? "");

  useEffect(() => {
    setChildType(allowed[0] ?? "");
  }, [allowed]);

  if (allowed.length === 0) return null;

  if (!open) {
    const label = allowed.length === 1 ? `+ ${NODE_LABELS[allowed[0]]}` : "+ Добавить";
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 h-[28px] px-2.5 rounded-[6px] bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-[12px] font-medium text-[#a1a1aa]"
      >
        {label}
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={childType}
        onChange={(v) => setChildType(v)}
        options={allowed.map((type) => ({ value: type, label: NODE_LABELS[type] }))}
        disabled={allowed.length === 1}
        className="min-w-[140px]"
      />
      <Input
        value={name}
        onUpdate={setName}
        placeholder="Название"
        className="min-w-[180px]"
      />
      <button
        onClick={() => {
          if (!name.trim()) return;
          onCreate(childType, name.trim());
          setName("");
          setOpen(false);
        }}
        className="h-[36px] px-4 rounded-[8px] bg-[#3f3f46] hover:bg-[#52525b] transition-colors text-[13px] font-medium text-[#fafafa]"
      >
        Создать
      </button>
      <button
        onClick={() => setOpen(false)}
        className="text-[12px] text-[#71717a] hover:text-[#a1a1aa] transition-colors"
      >
        Отмена
      </button>
    </div>
  );
}

function UserSearchSelect({ onSelect }: { onSelect: (user: UserListItem) => void }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<UserListItem[]>([]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const handle = setTimeout(() => {
      setLoading(true);
      listUsers(query, 1, 8)
        .then((res) => setResults(res.items ?? []))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(handle);
  }, [query]);

  return (
    <div className="space-y-2">
      <Input value={query} onUpdate={setQuery} placeholder="Поиск сотрудника" />
      {loading && <div className="text-xs text-muted-foreground">Поиск...</div>}
      {results.length > 0 && (
        <div className="rounded-lg border border-border/40 divide-y divide-border/40">
          {results.map((user) => (
            <button
              key={user.userId}
              className="w-full text-left px-3 py-2 hover:bg-muted/40"
              onClick={() => onSelect(user)}
            >
              <div className="text-sm font-medium text-foreground">
                {[user.lastName, user.firstName, user.middleName].filter(Boolean).join(" ")}
              </div>
              <div className="text-xs text-muted-foreground">{user.email ?? user.login}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState({ onCreateRoot }: { onCreateRoot: (type: "GROUP" | "ORGANIZATION") => void }) {
  return (
    <EmptyStateBase
      icon={Factory}
      title="Структура не настроена"
      description="Создайте корневой элемент для начала работы"
      action={
        <div className="flex flex-col gap-2 w-full max-w-[280px]">
          <button
            onClick={() => onCreateRoot("ORGANIZATION")}
            className="flex items-center gap-2.5 h-[36px] px-3 rounded-lg bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-left cursor-pointer"
          >
            <Icon data={Factory} size={16} className="text-[#71717a]" />
            <span className="text-[14px] font-medium text-[#fafafa]">Организация</span>
          </button>
          <button
            onClick={() => onCreateRoot("GROUP")}
            className="flex items-center gap-2.5 h-[36px] px-3 rounded-lg bg-[#27272a] hover:bg-[#3f3f46] transition-colors text-left cursor-pointer"
          >
            <Icon data={Briefcase} size={16} className="text-[#71717a]" />
            <span className="text-[14px] font-medium text-[#fafafa]">Группа компаний</span>
          </button>
        </div>
      }
    />
  );
}
