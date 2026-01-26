"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { UserListItem } from "../UsersTable/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/lib/auth/store";
import { usePermission } from "@/hooks/usePermission";
import { toast } from "sonner";
import {
  addEmployeeDocument,
  addFamilyMember,
  addFamilyMemberDocument,
  deleteEmployeeDocument,
  deleteFamilyMember,
  deleteFamilyMemberDocument,
  getHrFileUrl,
  getHrProfile,
  uploadHrFile,
  uploadHrProfilePhoto,
  type HrProfileResult,
  type HrProfileResponse,
  upsertHrProfile,
} from "@/lib/hr/api";
import { LockCard } from "./LockCard";
import { HrProfileSection } from "./HrProfileSection";
import { HrFamilySection } from "./HrFamilySection";
import { HrDocumentsSection } from "./HrDocumentsSection";

type HrSubtab = "profile" | "family" | "documents";

export function UserHrTab({
  open,
  active,
  user,
}: {
  open: boolean;
  active: boolean;
  user: UserListItem | null;
}) {
  const { check } = usePermission();
  const viewerUserId = useAuthStore((s) => s.userId);
  const viewerPermissions = useAuthStore((s) => s.permissions);
  const isRoot = viewerPermissions.includes("*");
  const isViewingSelf = !!user && !!viewerUserId && user.userId === viewerUserId;

  const canViewHr = isRoot || check("hr.profile.view");
  const canEditHr = isRoot || check("hr.profile.edit");
  const canEditHrSelfFields = canEditHr || isViewingSelf;
  const canEditHrAdminFields = canEditHr && !isViewingSelf;

  const hrAbortRef = useRef<AbortController | null>(null);
  const [hrResult, setHrResult] = useState<HrProfileResult | null>(null);
  const [hrLoading, setHrLoading] = useState(false);
  const [hrSaveLoading, setHrSaveLoading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [hrDraft, setHrDraft] = useState<Partial<HrProfileResponse>>({});
  const [hrSubtab, setHrSubtab] = useState<HrSubtab>("profile");

  const [familyForm, setFamilyForm] = useState({
    relation: "CHILD",
    fullName: "",
    birthDate: "",
    isDependent: false,
  });

  const [docForm, setDocForm] = useState({
    type: "IdentityCard_KZ",
    series: "",
    number: "",
    issueDate: "",
    expiryDate: "",
    issuedBy: "",
  });
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docUploading, setDocUploading] = useState(false);

  const [familyDocDrafts, setFamilyDocDrafts] = useState<Record<string, { title: string; file: File | null }>>({});
  const [familyDocLoading, setFamilyDocLoading] = useState<Record<string, boolean>>({});

  async function loadHr(signal?: AbortSignal) {
    if (!user || !canViewHr) return;

    setHrLoading(true);
    try {
      const res = await getHrProfile(user.userId, signal);
      setHrResult(res);
      if (res.status === "ok") {
        setHrDraft(res.profile);
      } else {
        setHrDraft({
          firstName: user.firstName ?? "",
          lastName: user.lastName ?? "",
          middleName: user.middleName ?? null,
          status: "Active",
          citizenship: "KZ",
        });
      }
    } finally {
      setHrLoading(false);
    }
  }

  useEffect(() => {
    if (!open || !user || !active || !canViewHr) return;

    hrAbortRef.current?.abort();
    const controller = new AbortController();
    hrAbortRef.current = controller;

    void loadHr(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active, user?.userId, canViewHr]);

  function updateHrDraft<K extends keyof HrProfileResponse>(path: K, value: HrProfileResponse[K]) {
    setHrDraft((prev) => ({ ...prev, [path]: value }));
  }

  function updateHrDraftNested<K extends keyof HrProfileResponse>(key: K, patch: Record<string, unknown>) {
    setHrDraft((prev) => {
      const currentRaw = prev[key];
      const current =
        currentRaw && typeof currentRaw === "object" ? (currentRaw as Record<string, unknown>) : ({} as Record<string, unknown>);
      return { ...prev, [key]: { ...current, ...patch } as HrProfileResponse[K] };
    });
  }

  async function saveHrProfile() {
    if (!user || (!canEditHr && !isViewingSelf)) return;

    setHrSaveLoading(true);
    try {
      const payload = isViewingSelf
        ? {
          personalEmail: hrDraft.personalEmail ?? null,
          personalPhone: hrDraft.personalPhone ?? null,
          clothingSize: hrDraft.clothingSize ?? null,
          shoeSize: hrDraft.shoeSize ?? null,
          registrationAddress: hrDraft.registrationAddress ?? null,
          residentialAddress: hrDraft.residentialAddress ?? null,
          photoFileId: hrDraft.photoFileId ?? null,
        }
        : {
          iin: hrDraft.iin ?? null,
          firstName: hrDraft.firstName ?? null,
          lastName: hrDraft.lastName ?? null,
          middleName: hrDraft.middleName ?? null,
          gender: hrDraft.gender ?? null,
          birthDate: hrDraft.birthDate ?? null,
          placeOfBirth: hrDraft.placeOfBirth ?? null,
          citizenship: hrDraft.citizenship ?? null,
          hireDate: hrDraft.hireDate ?? null,
          status: hrDraft.status ?? null,
          bloodType: hrDraft.bloodType ?? null,
          disabilityGroup: hrDraft.disabilityGroup ?? null,
          clothingSize: hrDraft.clothingSize ?? null,
          shoeSize: hrDraft.shoeSize ?? null,
          personalEmail: hrDraft.personalEmail ?? null,
          personalPhone: hrDraft.personalPhone ?? null,
          registrationAddress: hrDraft.registrationAddress ?? null,
          residentialAddress: hrDraft.residentialAddress ?? null,
          bankDetails: hrDraft.bankDetails ?? null,
          militaryRecord: hrDraft.militaryRecord ?? null,
          photoFileId: hrDraft.photoFileId ?? null,
        };

      const res = await upsertHrProfile(user.userId, payload as import("@/lib/hr/api").UpsertHrProfileRequest);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("HR профиль сохранён");
      await loadHr();
    } finally {
      setHrSaveLoading(false);
    }
  }

  async function handlePhotoUpload(file: File) {
    if (!user) return;
    setPhotoUploading(true);
    try {
      const res = await uploadHrProfilePhoto(user.userId, file);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      updateHrDraft("photoFileId", res.file.id);
      toast.success("Фото обновлено");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handleAddFamily() {
    if (!user || !canEditHr) return;
    if (!familyForm.fullName.trim()) {
      toast.error("Укажите ФИО");
      return;
    }
    const res = await addFamilyMember(user.userId, {
      relation: familyForm.relation,
      fullName: familyForm.fullName.trim(),
      birthDate: familyForm.birthDate || null,
      isDependent: familyForm.isDependent,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Запись добавлена");
    setFamilyForm({ relation: "CHILD", fullName: "", birthDate: "", isDependent: false });
    await loadHr(new AbortController().signal);
  }

  async function handleDeleteFamily(id: string) {
    if (!canEditHr) return;
    const res = await deleteFamilyMember(id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Запись удалена");
    await loadHr();
  }

  async function handleAddFamilyDocument(memberId: string) {
    if (!user || !canEditHr) return;
    const draft = familyDocDrafts[memberId];
    if (!draft?.file) {
      toast.error("Выберите файл");
      return;
    }
    setFamilyDocLoading((prev) => ({ ...prev, [memberId]: true }));
    try {
      const upload = await uploadHrFile(user.userId, draft.file);
      if (!upload.ok) {
        toast.error(upload.error);
        return;
      }
      const res = await addFamilyMemberDocument(memberId, {
        fileId: upload.file.id,
        title: draft.title || draft.file.name,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Документ добавлен");
      setFamilyDocDrafts((prev) => ({ ...prev, [memberId]: { title: "", file: null } }));
      await loadHr();
    } finally {
      setFamilyDocLoading((prev) => ({ ...prev, [memberId]: false }));
    }
  }

  async function handleDeleteFamilyDocument(docId: string) {
    if (!canEditHr) return;
    const res = await deleteFamilyMemberDocument(docId);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Документ удалён");
    await loadHr();
  }

  async function handleAddDocument() {
    if (!user || !canEditHr) return;
    if (!docForm.number.trim()) {
      toast.error("Укажите номер документа");
      return;
    }
    setDocUploading(true);
    try {
      let scanFileId: string | null = null;
      if (docFile) {
        const upload = await uploadHrFile(user.userId, docFile);
        if (!upload.ok) {
          toast.error(upload.error);
          return;
        }
        scanFileId = upload.file.id;
      }
      const res = await addEmployeeDocument(user.userId, {
        type: docForm.type,
        series: docForm.series || null,
        number: docForm.number.trim(),
        issueDate: docForm.issueDate || null,
        expiryDate: docForm.expiryDate || null,
        issuedBy: docForm.issuedBy || null,
        scanFileId,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Документ добавлен");
      setDocForm({ type: "IdentityCard_KZ", series: "", number: "", issueDate: "", expiryDate: "", issuedBy: "" });
      setDocFile(null);
      await loadHr();
    } finally {
      setDocUploading(false);
    }
  }

  async function handleDeleteDocument(id: string) {
    if (!canEditHr) return;
    const res = await deleteEmployeeDocument(id);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Документ удалён");
    await loadHr();
  }

  if (!user) return null;

  if (!canViewHr) {
    return (
      <LockCard>
        Нужны права <code className="text-zinc-100 bg-zinc-800 px-1 rounded">hr.profile.view</code> (или ROOT{" "}
        <code className="text-zinc-100 bg-zinc-800 px-1 rounded">*</code>).
      </LockCard>
    );
  }

  const profilePhotoUrl =
    hrDraft.photoFileId && user.userId ? getHrFileUrl(user.userId, hrDraft.photoFileId) : null;
  const familyMembers = hrResult?.status === "ok" ? hrResult.profile.familyMembers ?? [] : [];
  const documents = hrResult?.status === "ok" ? hrResult.profile.documents ?? [] : [];

  return (
    <div className="flex flex-col gap-8 pb-24 animate-in fade-in duration-700">
      <div className="flex flex-wrap items-center justify-between gap-6 px-1">
        <div className="space-y-1">
          <h2 className="text-[24px] font-bold tracking-tight text-white leading-none">Личное дело</h2>
          <p className="text-[13px] font-medium text-zinc-500 tracking-wide">
            Кадровые сведения, документы и семейные связи сотрудника
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => void loadHr()}
            disabled={hrLoading}
            className="rounded-[14px] bg-zinc-900 border border-zinc-800/80 hover:bg-zinc-800 transition-all font-bold px-6 text-zinc-300"
          >
            Обновить
          </Button>
        </div>
      </div>

      <Tabs value={hrSubtab} onValueChange={(v) => setHrSubtab(v as HrSubtab)} className="w-full">
        <TabsList className="bg-zinc-950/60 p-1 rounded-[18px] h-[52px] border border-zinc-800/50 w-full md:w-fit">
          <TabsTrigger value="profile" className="rounded-[14px] px-10 h-full text-[13px] font-bold transition-all data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-lg text-zinc-500 hover:text-zinc-300">Профиль</TabsTrigger>
          <TabsTrigger value="family" className="rounded-[14px] px-10 h-full text-[13px] font-bold transition-all data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-lg text-zinc-500 hover:text-zinc-300">Семья</TabsTrigger>
          <TabsTrigger value="documents" className="rounded-[14px] px-10 h-full text-[13px] font-bold transition-all data-[state=active]:bg-zinc-800 data-[state=active]:text-white data-[state=active]:shadow-lg text-zinc-500 hover:text-zinc-300">Документы</TabsTrigger>
        </TabsList>

        <div className="mt-8">
          <TabsContent value="profile" className="m-0 border-none p-0 focus-visible:outline-none">
            <HrProfileSection
              hrDraft={hrDraft}
              updateHrDraft={updateHrDraft}
              updateHrDraftNested={updateHrDraftNested}
              canEditHrSelfFields={canEditHrSelfFields}
              canEditHrAdminFields={canEditHrAdminFields}
              photoUploading={photoUploading}
              profilePhotoUrl={profilePhotoUrl}
              onPhotoUpload={handlePhotoUpload}
              onSave={saveHrProfile}
              saveLoading={hrSaveLoading}
            />
          </TabsContent>

          <TabsContent value="family" className="m-0 border-none p-0 focus-visible:outline-none">
            <HrFamilySection
              familyMembers={familyMembers}
              familyForm={familyForm}
              setFamilyForm={setFamilyForm}
              onAddFamily={handleAddFamily}
              onDeleteFamily={handleDeleteFamily}
              familyDocDrafts={familyDocDrafts}
              setFamilyDocDrafts={setFamilyDocDrafts}
              familyDocLoading={familyDocLoading}
              onAddFamilyDoc={handleAddFamilyDocument}
              onDeleteFamilyDoc={handleDeleteFamilyDocument}
              canEditHr={canEditHr}
              userId={user.userId}
              getHrFileUrl={getHrFileUrl}
            />
          </TabsContent>

          <TabsContent value="documents" className="m-0 border-none p-0 focus-visible:outline-none">
            <HrDocumentsSection
              documents={documents}
              docForm={docForm}
              setDocForm={setDocForm}
              docFile={docFile}
              setDocFile={setDocFile}
              docUploading={docUploading}
              onAddDocument={handleAddDocument}
              onDeleteDocument={handleDeleteDocument}
              canEditHr={canEditHr}
              userId={user.userId}
              getHrFileUrl={getHrFileUrl}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
