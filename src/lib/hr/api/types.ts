export interface HrProfileResponse {
    userId: string;
    iin?: string | null;
    firstName: string;
    lastName: string;
    middleName?: string | null;
    gender?: string | null;
    birthDate?: string | null; // YYYY-MM-DD
    placeOfBirth?: string | null;
    citizenship?: string | null;
    hireDate?: string | null; // YYYY-MM-DD
    status?: string | null;
    bloodType?: string | null;
    disabilityGroup?: string | null;
    clothingSize?: string | null;
    shoeSize?: number | null;
    personalEmail?: string | null;
    personalPhone?: string | null;
    photoFileId?: string | null;
    registrationAddress?: EmployeeAddressDto | null;
    residentialAddress?: EmployeeAddressDto | null;
    bankDetails?: BankDetailsDto | null;
    militaryRecord?: MilitaryRecordDto | null;
    documents?: EmployeeDocumentDto[];
    familyMembers?: FamilyMemberDto[];
    createdAt?: string;
    updatedAt?: string;
    documentsData?: Record<string, any> | null;
    familyData?: Record<string, any> | null;
}

export interface EmployeeAddressDto {
    region?: string | null;
    district?: string | null;
    city?: string | null;
    street?: string | null;
    building?: string | null;
    flat?: string | null;
}

export interface BankDetailsDto {
    iban?: string | null;
    bankName?: string | null;
}

export interface MilitaryRecordDto {
    isLiable: boolean;
    rank?: string | null;
    vusCode?: string | null;
    localOffice?: string | null;
}

export interface EmployeeDocumentDto {
    id: string;
    type: string;
    series?: string | null;
    number: string;
    issueDate?: string | null; // YYYY-MM-DD
    expiryDate?: string | null; // YYYY-MM-DD
    issuedBy?: string | null;
    scanFileId?: string | null;
}

export interface FamilyMemberDto {
    id: string;
    relation: string; // SPOUSE|CHILD|PARENT
    fullName: string;
    birthDate?: string | null; // YYYY-MM-DD
    isDependent: boolean;
    documents?: FamilyMemberDocumentDto[];
}

export interface FamilyMemberDocumentDto {
    id: string;
    title: string;
    fileId: string;
    fileName: string;
    contentType: string;
    size: number;
    createdAt: string;
}

export type HrProfileResult =
    | { status: "ok"; profile: HrProfileResponse }
    | { status: "missing" }
    | { status: "forbidden" }
    | { status: "error"; message: string; statusCode?: number };

export interface UpsertHrProfileRequest {
    iin?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    middleName?: string | null;
    birthDate?: string | null; // YYYY-MM-DD
    hireDate?: string | null; // YYYY-MM-DD
    gender?: string | null;
    placeOfBirth?: string | null;
    citizenship?: string | null;
    status?: string | null;
    bloodType?: string | null;
    disabilityGroup?: string | null;
    clothingSize?: string | null;
    shoeSize?: number | null;
    personalEmail?: string | null;
    personalPhone?: string | null;
    photoFileId?: string | null;
    registrationAddress?: EmployeeAddressDto | null;
    residentialAddress?: EmployeeAddressDto | null;
    bankDetails?: BankDetailsDto | null;
    militaryRecord?: MilitaryRecordDto | null;
    documentsData?: Record<string, any> | null;
    familyData?: Record<string, any> | null;
}

export interface CreateFamilyMemberRequest {
    relation: string;
    fullName: string;
    birthDate?: string | null; // YYYY-MM-DD
    isDependent: boolean;
}

export interface CreateFamilyMemberDocumentRequest {
    fileId: string;
    title?: string | null;
}

export interface CreateEmployeeDocumentRequest {
    type: string;
    series?: string | null;
    number: string;
    issueDate?: string | null;
    expiryDate?: string | null;
    issuedBy?: string | null;
    scanFileId?: string | null;
}

export interface HrFileUploadResult {
    id: string;
    fileName: string;
    contentType: string;
    size: number;
}

export type HrCustomFieldType =
    | "text"
    | "number"
    | "date"
    | "select"
    | "checkbox"
    | "file"
    | "textarea";

export interface HrCustomFieldDefinition {
    id: string;
    key: string;
    label: string;
    type: HrCustomFieldType | string;
    required: boolean;
    group: string;
    order: number;
    isActive: boolean;
    isSystem?: boolean;
    minLength?: number | null;
    maxLength?: number | null;
    pattern?: string | null;
    placeholder?: string | null;
    optionsJson?: string | null;
}

export interface HrCustomFieldDefinitionInput {
    key: string;
    label: string;
    type: HrCustomFieldType | string;
    required: boolean;
    group: string;
    order: number;
    isActive: boolean;
    minLength?: number | null;
    maxLength?: number | null;
    pattern?: string | null;
    placeholder?: string | null;
    optionsJson?: string | null;
}

export interface HrCustomFieldsResponse {
    definitions: HrCustomFieldDefinition[];
    values: Record<string, string>;
}

export interface UpsertHrCustomFieldValueItem {
    fieldKey: string;
    value: unknown;
}

