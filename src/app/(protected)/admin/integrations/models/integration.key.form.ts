import type { EntityFormSchema } from "@/components/rplus-ui/EntityForm";

export const CREATE_INTEGRATION_KEY_FORM_SCHEMA: EntityFormSchema = {
  fields: [
    {
      id: "environment",
      type: "select",
      label: "Окружение",
      required: true,
      defaultValue: "Live",
      options: [
        { value: "Live", label: "Прод" },
        { value: "Test", label: "Тест" },
      ],
    },
    {
      id: "expiresAt",
      type: "text",
      label: "Срок действия",
      placeholder: "YYYY-MM-DD (опционально)",
      span: "full",
    },
  ],
};
