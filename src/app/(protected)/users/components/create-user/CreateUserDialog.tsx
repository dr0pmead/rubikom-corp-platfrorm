"use client";

import React, { useEffect, useMemo, useState } from "react";
// Strict Gravity UI imports
import { TextInput, Select, Icon, Text } from "@gravity-ui/uikit";
import { Button } from "@/components/rplus-ui/Button";
import { Label } from "@/components/ui/label"; // Keep Label for now as it's a simple text wrapper, or move to Gravity Text
import { ArrowRotateRight, ArrowUpFromLine, File as FileIcon, TrashBin, Person, Briefcase, LayoutList, FileText, Check, Xmark } from "@gravity-ui/icons";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MotionDialog, MotionDialogContent, MotionDialogDescription, MotionDialogHeader, MotionDialogTitle } from "@/components/ui/motion-dialog";
import { createUser, type CreateUserRequest } from "@/lib/users/api";
import { upsertHrProfile, type UpsertHrProfileRequest } from "@/lib/hr/api";
import { listOrgNodes, type OrgNodeListItem } from "@/lib/organization/api";
import { uploadHrFile, addEmployeeDocument } from "@/lib/hr/api";
import type { UserListItem } from "../UsersTable/types";
import { cn } from "@/lib/utils";

type CreateTab = "account" | "hr" | "org" | "docs";

// --- Helpers ---
function isIsoDate(value: string): boolean {
  if (!value) return false;
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const dt = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(dt.getTime());
}

const sanitizeLogin = (value: string) => value.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 64);

// Strict Phone Mask: +7 (777) 777-77-77
function formatPhone(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("7")) digits = digits.substring(1);
  if (digits.startsWith("8")) digits = digits.substring(1);

  digits = digits.substring(0, 10);

  let res = "+7";
  if (digits.length > 0) res += " (" + digits.substring(0, 3);
  if (digits.length > 3) res += ") " + digits.substring(3, 6);
  if (digits.length > 6) res += "-" + digits.substring(6, 8);
  if (digits.length > 8) res += "-" + digits.substring(8, 10);

  return res;
}

function generatePassword12(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*()-_=+[]{}:,.?";

  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const out: string[] = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  return out.concat(Array.from({ length: 8 }).map(() => pick(upper + lower + digits + symbols))).sort(() => Math.random() - 0.5).join("");
}

function isValidLogin(value: string): boolean {
  const v = value.trim();
  return v.length >= 3 && v.length <= 64 && /^[a-zA-Z0-9._-]+$/.test(v);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

// --- Options ---
const genderOptions = [
  { value: "Male", content: "Мужской" },
  { value: "Female", content: "Женский" },
];

const statusOptions = [
  { value: "Active", content: "Активен" },
  { value: "Probation", content: "Испытательный срок" },
  { value: "MaternityLeave", content: "Декретный отпуск" },
  { value: "Fired", content: "Уволен" },
];

const documentTypeOptions = [
  { value: "IdentityCard_KZ", content: "Удостоверение личности" },
  { value: "Passport_KZ", content: "Паспорт" },
  { value: "DriverLicense", content: "Водительское удостоверение" },
  { value: "Diploma", content: "Диплом" },
  { value: "MilitaryID", content: "Военный билет" },
  { value: "Other", content: "Другое" },
];

// Mock Dictionaries
const cities = [
  { value: "Almaty", content: "Алматы" },
  { value: "Astana", content: "Астана" },
  { value: "Shymkent", content: "Шымкент" },
];

const countries = [
  { value: "KZ", content: "Казахстан" },
  { value: "RU", content: "Россия" },
];

const positionsList = [
  { value: "Developer", content: "Разработчик" },
  { value: "Manager", content: "Менеджер" },
  { value: "Accountant", content: "Бухгалтер" },
  { value: "HR", content: "HR Специалист" },
  { value: "Director", content: "Директор" },
];

interface StagedDoc {
  id: string;
  file: File;
  type: string;
  number: string;
  series: string;
  issueDate: string;
  expiryDate: string;
  issuedBy: string;
}

// --- Component ---

export function CreateUserDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (user: UserListItem) => void;
}) {
  const [tab, setTab] = useState<CreateTab>("account");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingText, setLoadingText] = useState("");

  // Account State
  const [lastName, setLastName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [login, setLogin] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+7 ");
  const [password, setPassword] = useState("");

  // HR State
  const [iin, setIin] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [hireDate, setHireDate] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState("Active");
  const [citizenship, setCitizenship] = useState("KZ");
  const [placeOfBirth, setPlaceOfBirth] = useState("");

  // Org State
  const [orgNodes, setOrgNodes] = useState<OrgNodeListItem[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string[]>([]);
  const [selectedDivId, setSelectedDivId] = useState<string[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string[]>([]);
  const [selectedPos, setSelectedPos] = useState<string[]>([]);

  // Docs State
  const [stagedDocs, setStagedDocs] = useState<StagedDoc[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // --- Logic ---

  const reset = React.useCallback(() => {
    setTab("account");
    setIsSubmitting(false);
    setLoadingText("");

    setLastName("");
    setFirstName("");
    setMiddleName("");
    setLogin("");
    setEmail("");
    setPhone("+7 ");
    setPassword(generatePassword12());

    setIin("");
    setBirthDate("");
    setHireDate("");
    setGender("");
    setStatus("Active");
    setCitizenship("KZ");
    setPlaceOfBirth("");

    setSelectedOrgId([]);
    setSelectedDivId([]);
    setSelectedDeptId([]);
    setSelectedPos([]);

    setStagedDocs([]);
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (open) {
      if (!password) setPassword(generatePassword12());
      listOrgNodes().then(setOrgNodes).catch(() => setOrgNodes([]));
    }
  }, [open]);

  // Derived Options
  const orgOptions = useMemo(() => orgNodes.filter(n => !n.parentId || n.type === "Organization").map(n => ({ value: n.id, content: n.name })), [orgNodes]);
  const divOptions = useMemo(() => selectedOrgId.length ? orgNodes.filter(n => n.parentId === selectedOrgId[0]).map(n => ({ value: n.id, content: n.name })) : [], [orgNodes, selectedOrgId]);
  const deptOptions = useMemo(() => selectedDivId.length ? orgNodes.filter(n => n.parentId === selectedDivId[0]).map(n => ({ value: n.id, content: n.name })) : [], [orgNodes, selectedDivId]);

  // Drag & Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      const files = Array.from(e.dataTransfer.files);
      setStagedDocs(prev => [
        ...prev,
        ...files.map(f => ({
          id: Math.random().toString(36),
          file: f,
          type: "IdentityCard_KZ",
          number: "",
          series: "",
          issueDate: "",
          expiryDate: "",
          issuedBy: "",
        })),
      ]);
    }
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      const files = Array.from(e.target.files);
      setStagedDocs(prev => [
        ...prev,
        ...files.map(f => ({
          id: Math.random().toString(36),
          file: f,
          type: "IdentityCard_KZ",
          number: "",
          series: "",
          issueDate: "",
          expiryDate: "",
          issuedBy: "",
        })),
      ]);
    }
  };

  // Validation
  const requiredAccountOk = lastName.trim().length > 0 && firstName.trim().length > 0 && isValidLogin(login) && isValidEmail(email) && phone.replace(/\D/g, "").length === 11;
  const requiredHrOk = /^\d{12}$/.test(iin.trim()) && isIsoDate(birthDate) && isIsoDate(hireDate);
  const canSubmit = requiredAccountOk && requiredHrOk && !isSubmitting;

  const submit = async () => {
    if (!canSubmit) {
      toast.error("Проверьте обязательные поля (отмечены *)");
      return;
    }
    if (stagedDocs.length) {
      const missing = stagedDocs.find((doc) => !doc.number.trim());
      if (missing) {
        toast.error("Укажите номер для каждого документа");
        setTab("docs");
        return;
      }
    }

    setIsSubmitting(true);
    setLoadingText("Создание сотрудника...");

    try {
      let finalNodeId = undefined;
      if (selectedDeptId.length > 0) finalNodeId = selectedDeptId[0];
      else if (selectedDivId.length > 0) finalNodeId = selectedDivId[0];
      else if (selectedOrgId.length > 0) finalNodeId = selectedOrgId[0];

      const createReq: CreateUserRequest = {
        login: login.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim() || undefined,
        roleCode: undefined,
        iin: iin.trim(),
        birthDate: birthDate.trim(),
        hireDate: hireDate.trim(),
        organizationNodeId: finalNodeId,
        positionTitle: selectedPos[0],
        organizationRole: "EMPLOYEE",
      };

      const res = await createUser(createReq);

      setLoadingText("Запись данных HR...");
      await upsertHrProfile(res.userId, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim() || null,
        iin: iin.trim(),
        birthDate: birthDate.trim(),
        hireDate: hireDate.trim(),
        gender: gender || null,
        status: status || "Active",
        citizenship: citizenship.trim() || null,
        placeOfBirth: placeOfBirth.trim() || null,
      });

      if (stagedDocs.length) {
        for (const [idx, doc] of stagedDocs.entries()) {
          setLoadingText(`Загрузка документов (${idx + 1}/${stagedDocs.length})...`);
          const fileRes = await uploadHrFile(res.userId, doc.file);
          if (fileRes.ok) {
            await addEmployeeDocument(res.userId, {
              type: doc.type,
              series: doc.series || null,
              number: doc.number.trim(),
              issueDate: doc.issueDate || null,
              expiryDate: doc.expiryDate || null,
              issuedBy: doc.issuedBy || null,
              scanFileId: fileRes.file.id
            });
          }
        }
      }

      toast.success("Сотрудник успешно создан");
      onCreated({ ...res, ...createReq, status: "ACTIVE", isBlocked: false, isActive: true, middleName: createReq.middleName ?? null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      reset();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Ошибка");
    } finally {
      setIsSubmitting(false);
      setLoadingText("");
    }
  };

  // --- Render ---

  return (
    <MotionDialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <MotionDialogContent className="max-w-[850px] max-h-[90vh] flex flex-col p-0 rounded-2xl bg-background border border-border shadow-2xl overflow-hidden outline-none">

        {/* Header */}
        <div className="flex-none px-6 py-5 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-10">
          <MotionDialogHeader className="space-y-1">
            <MotionDialogTitle className="text-xl font-bold tracking-tight">Новый сотрудник</MotionDialogTitle>
            <MotionDialogDescription className="text-sm text-muted-foreground/80">
              Заполните основные данные для создания учетной записи
            </MotionDialogDescription>
          </MotionDialogHeader>
        </div>

        {/* Loading Overlay */}
        {isSubmitting && (
          <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-300">
            <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
            <span className="text-base font-medium text-foreground">{loadingText}</span>
          </div>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as CreateTab)} className="flex-1 flex flex-col min-h-0">

          {/* Navigation */}
          <div className="flex-none px-6 pt-4 pb-2">
            <TabsList className="w-full justify-start h-auto p-1 bg-muted/30 rounded-lg gap-1">
              <TabItem value="account" icon={Person} label="Учётная запись" active={tab === "account"} />
              <TabItem value="hr" icon={FileText} label="HR Данные" active={tab === "hr"} />
              <TabItem value="org" icon={Briefcase} label="Организация" active={tab === "org"} />
              <TabItem value="docs" icon={LayoutList} label="Документы" active={tab === "docs"} />
            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar">

            <TabsContent value="account" className="mt-0 space-y-8 focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Персональные данные">
                <div className="grid grid-cols-3 gap-4">
                  <Field label="Фамилия" required><TextInput value={lastName} onUpdate={setLastName} size="l" placeholder="Иванов" className="w-full" view="normal" /></Field>
                  <Field label="Имя" required><TextInput value={firstName} onUpdate={setFirstName} size="l" placeholder="Иван" className="w-full" view="normal" /></Field>
                  <Field label="Отчество"><TextInput value={middleName} onUpdate={setMiddleName} size="l" placeholder="Иванович" className="w-full" view="normal" /></Field>
                </div>
              </Section>

              <Section title="Учетные данные">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Логин" required><TextInput value={login} onUpdate={(v) => setLogin(sanitizeLogin(v))} size="l" placeholder="i.ivanov" className="font-mono" view="normal" /></Field>
                  <Field label="Email" required><TextInput value={email} onUpdate={setEmail} size="l" type="email" placeholder="ivanov@example.com" className="font-mono" view="normal" /></Field>
                  <Field label="Телефон" required><TextInput value={phone} onUpdate={(v) => setPhone(formatPhone(v))} size="l" type="tel" placeholder="+7" className="font-mono" view="normal" /></Field>
                  <Field label="Пароль" required>
                    <div className="flex gap-2 w-full">
                      <div className="flex-1">
                        <TextInput value={password} onUpdate={setPassword} size="l" className="font-mono w-full" view="normal" />
                      </div>
                      <Button view="outlined" size="l" onClick={() => setPassword(generatePassword12())} title="Сгенерировать"><Icon data={ArrowRotateRight} /></Button>
                    </div>
                  </Field>
                </div>
              </Section>
            </TabsContent>

            <TabsContent value="hr" className="mt-0 space-y-8 focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Основные сведения">
                <div className="grid grid-cols-3 gap-4">
                  <Field label="ИИН" required><TextInput value={iin} onUpdate={(v) => setIin(v.replace(/\D/g, "").slice(0, 12))} size="l" placeholder="12 цифр" className="font-mono" view="normal" /></Field>
                  <Field label="Дата рождения" required><TextInput type="date" value={birthDate} onUpdate={setBirthDate} size="l" view="normal" /></Field>
                  <Field label="Дата приема" required><TextInput type="date" value={hireDate} onUpdate={setHireDate} size="l" view="normal" /></Field>
                </div>
              </Section>
              <Section title="Дополнительно">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Пол"><Select size="l" width="max" value={gender ? [gender] : []} onUpdate={v => setGender(v[0])} options={genderOptions} placeholder="Не указан" view="normal" /></Field>
                  <Field label="Статус"><Select size="l" width="max" value={status ? [status] : []} onUpdate={v => setStatus(v[0])} options={statusOptions} view="normal" /></Field>
                  <Field label="Гражданство"><Select size="l" width="max" filterable value={citizenship ? [citizenship] : []} onUpdate={v => setCitizenship(v[0])} options={countries} view="normal" /></Field>
                  <Field label="Место рождения"><Select size="l" width="max" filterable value={placeOfBirth ? [placeOfBirth] : []} onUpdate={v => setPlaceOfBirth(v[0])} options={cities} placeholder="Выберите город" view="normal" /></Field>
                </div>
              </Section>
            </TabsContent>

            <TabsContent value="org" className="mt-0 space-y-8 focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
              <Section title="Структурная принадлежность">
                <div className="grid grid-cols-1 gap-4">
                  <Field label="Организация"><Select size="l" width="max" filterable value={selectedOrgId} onUpdate={v => { setSelectedOrgId(v); setSelectedDivId([]); setSelectedDeptId([]); }} options={orgOptions} placeholder="Выберите организацию..." state={!selectedOrgId.length ? "error" : undefined} view="normal" /></Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Подразделение"><Select size="l" width="max" filterable disabled={!selectedOrgId.length} value={selectedDivId} onUpdate={v => { setSelectedDivId(v); setSelectedDeptId([]); }} options={divOptions} placeholder="Подразделение..." view="normal" /></Field>
                    <Field label="Отдел"><Select size="l" width="max" filterable disabled={!selectedDivId.length} value={selectedDeptId} onUpdate={v => setSelectedDeptId(v)} options={deptOptions} placeholder="Отдел..." view="normal" /></Field>
                  </div>
                  <Field label="Должность"><Select size="l" width="max" filterable value={selectedPos} onUpdate={setSelectedPos} options={positionsList} placeholder="Выберите должность" view="normal" /></Field>
                </div>
              </Section>
            </TabsContent>

            <TabsContent value="docs" className="mt-0 h-full flex flex-col gap-6 focus-visible:outline-none animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "flex-none h-40 rounded-xl border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center cursor-pointer group bg-muted/10",
                  isDragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-foreground/20 hover:bg-muted/30"
                )}
              >
                <label className="w-full h-full flex flex-col items-center justify-center cursor-pointer">
                  <div className="w-12 h-12 rounded-full bg-background shadow-sm flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <UploadCloud size={24} className={cn("transition-colors", isDragging ? "text-primary" : "text-muted-foreground")} />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">Загрузить документы</h3>
                  <p className="text-xs text-muted-foreground mt-1">Перетащите сканы сюда</p>
                  <input
                    type="file"
                    multiple
                    hidden
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
                    onChange={handleFileSelect}
                  />
                </label>
              </div>

              <div className="flex-1 min-h-0 bg-muted/10 rounded-xl p-1 overflow-hidden border border-border/30">
                <div className="h-full overflow-y-auto px-3 py-3 space-y-2 custom-scrollbar">
                  {stagedDocs.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground/60">
                      <span className="text-xs">Список документов пуст</span>
                    </div>
                  ) : (
                    stagedDocs.map((doc) => (
                      <div key={doc.id} className="flex flex-col gap-3 p-3 bg-background rounded-lg border border-border/50 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-4">
                          <div className="flex-none w-10 h-10 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <Icon data={FileIcon} size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate mb-1">{doc.file.name}</div>
                            <Select
                              size="m"
                              view="normal"
                              value={[doc.type]}
                              onUpdate={v => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, type: v[0] } : x))}
                              options={documentTypeOptions}
                              className="w-48"
                            />
                          </div>
                          <Button view="flat" size="m" onClick={() => setStagedDocs(d => d.filter(x => x.id !== doc.id))} title="Удалить">
                            <Icon data={TrashBin} size={18} />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <TextInput
                            size="m"
                            label="Номер документа *"
                            placeholder="Напр. 123456"
                            value={doc.number}
                            onUpdate={value => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, number: value } : x))}
                          />
                          <TextInput
                            size="m"
                            label="Серия"
                            placeholder="Напр. AB"
                            value={doc.series}
                            onUpdate={value => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, series: value } : x))}
                          />
                          <TextInput
                            size="m"
                            type="date"
                            label="Дата выдачи"
                            value={doc.issueDate}
                            onUpdate={value => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, issueDate: value } : x))}
                          />
                          <TextInput
                            size="m"
                            type="date"
                            label="Срок действия"
                            value={doc.expiryDate}
                            onUpdate={value => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, expiryDate: value } : x))}
                          />
                          <TextInput
                            size="m"
                            label="Кем выдан"
                            placeholder="Напр. МВД РК"
                            className="col-span-2"
                            value={doc.issuedBy}
                            onUpdate={value => setStagedDocs(d => d.map(x => x.id === doc.id ? { ...x, issuedBy: value } : x))}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </TabsContent>

          </div>
        </Tabs>

        {/* Footer */}
        <div className="flex-none p-5 border-t border-border/40 bg-background/90 backdrop-blur-md flex justify-between items-center">
          <div className="text-xs text-muted-foreground/60">
            <span className="text-destructive font-bold">*</span> — обязательные поля
          </div>
          <div className="flex gap-3">
            <Button view="flat" size="l" disabled={isSubmitting} onClick={() => { reset(); onOpenChange(false); }}>
              Отмена
            </Button>
            <Button view="action" size="l" onClick={submit} disabled={!canSubmit || isSubmitting} loading={isSubmitting}>
              Создать сотрудника
            </Button>
          </div>
        </div>

      </MotionDialogContent>
    </MotionDialog>
  );
}

// --- Subcomponents ---

function TabItem({ value, icon, label, active }: { value: string, icon: any, label: string, active: boolean }) {
  return (
    <TabsTrigger
      value={value}
      className={cn(
        "flex-1 flex items-center justify-center gap-2 rounded-md py-2 transition-all outline-none",
        active ? "bg-background shadow-sm text-foreground font-medium" : "text-muted-foreground hover:bg-background/50 hover:text-foreground/80"
      )}
    >
      <Icon data={icon} size={16} />
      <span className="text-[13px]">{label}</span>
    </TabsTrigger>
  );
}

function Section({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({ label, required, children }: { label: string, required?: boolean, children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[11px] font-semibold text-foreground/70 pl-0.5 flex items-center">
        {label} {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
      {children}
    </div>
  );
}
