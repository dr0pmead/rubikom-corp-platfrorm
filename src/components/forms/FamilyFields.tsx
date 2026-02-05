import { DynamicJsonList, type JsonFieldConfig } from "@/components/forms/DynamicJsonList";

interface FamilyFieldsProps {
    items: any[];
    onChange: (items: any[]) => void;
    readOnly?: boolean;
}

const FAMILY_FIELDS: JsonFieldConfig[] = [
    {
        key: "relation",
        label: "Родство",
        type: "select",
        options: ["Муж", "Жена", "Сын", "Дочь", "Отец", "Мать", "Брат", "Сестра"],
        width: "col-span-1",
        required: true
    },
    {
        key: "fullName",
        label: "ФИО",
        type: "text",
        width: "col-span-2", // Wider
        required: true
    },
    {
        key: "birthDate",
        label: "Дата рождения",
        type: "date",
        width: "col-span-1"
    }
];

export function FamilyFields({ items, onChange, readOnly }: FamilyFieldsProps) {
    return (
        <DynamicJsonList
            title="Состав Семьи"
            items={items}
            fields={FAMILY_FIELDS}
            onChange={onChange}
            emptyText="Нет данных о семье"
            addItemLabel="Добавить члена семьи"
            readOnly={readOnly}
        />
    );
}
