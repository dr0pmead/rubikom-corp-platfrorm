import { DynamicJsonList, type JsonFieldConfig } from "@/components/forms/DynamicJsonList";

interface DocumentFieldsProps {
    items: any[];
    onChange: (items: any[]) => void;
    readOnly?: boolean;
}

const DOCUMENT_FIELDS: JsonFieldConfig[] = [
    {
        key: "type",
        label: "Тип документа",
        type: "select",
        options: ["Уд. личности", "Паспорт", "Водительское удостоверение", "Свид. о рождении", "Военный билет"],
        width: "col-span-1",
        required: true
    },
    {
        key: "number",
        label: "Номер",
        type: "text",
        width: "col-span-1",
        required: true
    },
    {
        key: "series",
        label: "Серия",
        type: "text",
        width: "col-span-1"
    },
    {
        key: "issueDate",
        label: "Дата выдачи",
        type: "date",
        width: "col-span-1"
    },
    {
        key: "expiryDate",
        label: "Срок действия",
        type: "date",
        width: "col-span-1"
    },
    {
        key: "issuedBy",
        label: "Кем выдан",
        type: "text",
        width: "col-span-2"
    }
];

export function DocumentFields({ items, onChange, readOnly }: DocumentFieldsProps) {
    return (
        <DynamicJsonList
            title="Документы"
            items={items}
            fields={DOCUMENT_FIELDS}
            onChange={onChange}
            emptyText="Нет документов"
            addItemLabel="Добавить документ"
            readOnly={readOnly}
        />
    );
}
