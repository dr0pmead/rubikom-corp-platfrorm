import type { EntityFormSchema } from "@/components/rplus-ui/EntityForm";
import { LIST_CATEGORIES } from "./list.constants";

export const CREATE_LIST_FORM_SCHEMA: EntityFormSchema = {
  fields: [
    {
      id: "title",
      type: "text",
      label: "Название",
      placeholder: "Например: Номенклатура",
    },
    {
      id: "category",
      type: "select",
      label: "Категория",
      options: LIST_CATEGORIES.map((category) => ({
        value: category.id,
        label: category.label,
      })),
    },
    {
      id: "key",
      type: "text",
      label: "Ключ",
      placeholder: "nomenclature",
    },
    {
      id: "entity",
      type: "select",
      label: "Сущность",
      options: [
        { value: "employee", label: "Сотрудники" },
        { value: "organization", label: "Организация" },
        { value: "deal", label: "CRM: сделки" },
        { value: "product", label: "CRM: товары" },
      ],
    },
    {
      id: "description",
      type: "textarea",
      label: "Описание",
      placeholder: "Коротко опишите, как используется список",
      span: "full",
    },
    {
      id: "sync",
      type: "toggle",
      label: "Синхронизировать из API",
      description: "Включите, если список будет обновляться из внешнего источника.",
    },
  ],
};
