import type { EntityFormSchema } from "@/components/rplus-ui/EntityForm";

export const CREATE_LIST_FORM_SCHEMA: EntityFormSchema = {
  fields: [
    {
      id: "title",
      type: "text",
      label: "Title",
      placeholder: "Example: Catalog",
    },
    {
      id: "key",
      type: "text",
      label: "Key",
      placeholder: "nomenclature",
    },
    {
      id: "syncMode",
      type: "select",
      label: "Source",
      options: [
        { value: "manual", label: "Manual" },
        { value: "sync", label: "Synced" },
      ],
      defaultValue: "manual",
    },
    {
      id: "description",
      type: "textarea",
      label: "Description",
      placeholder: "Describe how this list is used",
      span: "full",
    },
  ],
};