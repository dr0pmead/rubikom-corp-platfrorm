import type { EntityFormSchema } from "@/components/rplus-ui/EntityForm";

export const CREATE_INTEGRATION_FORM_SCHEMA: EntityFormSchema = {
  fields: [
    {
      id: "name",
      type: "text",
      label: "Название интеграции",
      placeholder: "Например, 1С: Контрагенты",
      required: true,
    },
    {
      id: "description",
      type: "textarea",
      label: "Описание",
      placeholder: "Кратко опишите, что делает интеграция",
      span: "full",
    },
    {
      id: "accessLevel",
      type: "select",
      label: "Доступ к данным",
      options: [
        { label: "Ограниченная (партнерская)", value: "limited" },
        { label: "Системная (полный доступ)", value: "system" },
      ],
      required: true,
      defaultValue: "limited",
    },
    {
      id: "environment",
      type: "select",
      label: "Среда",
      options: [
        { label: "Live", value: "Live" },
        { label: "Test", value: "Test" },
      ],
      required: true,
      defaultValue: "Live",
    },
    {
      id: "isDiscountPartner",
      type: "toggle",
      label: "Партнер по скидкам",
      description: "Используется в интеграционных сценариях лояльности",
      defaultValue: false,
    },
  ],
};
