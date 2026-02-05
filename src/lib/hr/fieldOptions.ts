// Shared helpers for HR field options stored in optionsJson.
export type HrFieldOptions = {
  options?: Array<string | { value?: string | number; label?: string; content?: string }>
  showInCreate?: boolean
  showInEdit?: boolean
  readOnlyCreate?: boolean
  readOnlyEdit?: boolean
  multiple?: boolean
  inLink?: boolean
  systemBinding?: { target: string; path: string }
  dataSource?: {
    type: string
    listKey?: string
    parentFieldKey?: string
    nodeType?: string
    valueField?: string
    labelField?: string
  }
  placeholder?: string
  mask?: string
  _raw?: Record<string, unknown>
}

function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value
  if (typeof value === "string") {
    const lower = value.toLowerCase()
    if (lower === "true") return true
    if (lower === "false") return false
  }
  return undefined
}

export function parseHrFieldOptions(optionsJson?: string | null): HrFieldOptions {
  if (!optionsJson) return { showInCreate: true, showInEdit: true, _raw: {} }

  try {
    const parsed = JSON.parse(optionsJson)
    if (Array.isArray(parsed)) {
      return { options: parsed, showInCreate: true, showInEdit: true, _raw: {} }
    }
    if (parsed && typeof parsed === "object") {
      const raw = { ...(parsed as Record<string, unknown>) }
      const options = Array.isArray(raw.options)
        ? (raw.options as HrFieldOptions["options"])
        : Array.isArray(raw.values)
          ? (raw.values as HrFieldOptions["options"])
          : undefined

      delete raw.options
      delete raw.values

      const showInCreate = toBoolean(raw.showInCreate)
      const showInEdit = toBoolean(raw.showInEdit)
      const readOnlyCreate = toBoolean(raw.readOnlyCreate)
      const readOnlyEdit = toBoolean(raw.readOnlyEdit)
      const multiple = toBoolean(raw.multiple)
      const inLink = toBoolean(raw.inLink)

      delete raw.showInCreate
      delete raw.showInEdit
      delete raw.readOnlyCreate
      delete raw.readOnlyEdit
      delete raw.multiple
      delete raw.inLink

      const systemBinding = raw.systemBinding && typeof raw.systemBinding === "object"
        ? {
            target: String((raw.systemBinding as any).target ?? ""),
            path: String((raw.systemBinding as any).path ?? ""),
          }
        : undefined

      delete raw.systemBinding

      const dataSource = raw.dataSource && typeof raw.dataSource === "object"
        ? {
            type: String((raw.dataSource as any).type ?? ""),
            listKey: (raw.dataSource as any).listKey ? String((raw.dataSource as any).listKey) : undefined,
            parentFieldKey: (raw.dataSource as any).parentFieldKey ? String((raw.dataSource as any).parentFieldKey) : undefined,
            nodeType: (raw.dataSource as any).nodeType ? String((raw.dataSource as any).nodeType) : undefined,
            valueField: (raw.dataSource as any).valueField ? String((raw.dataSource as any).valueField) : undefined,
            labelField: (raw.dataSource as any).labelField ? String((raw.dataSource as any).labelField) : undefined,
          }
        : undefined

      delete raw.dataSource

      const placeholder = typeof raw.placeholder === "string" ? raw.placeholder : undefined
      const mask = typeof raw.mask === "string" ? raw.mask : undefined

      delete raw.placeholder
      delete raw.mask

      return {
        options,
        showInCreate: showInCreate ?? true,
        showInEdit: showInEdit ?? true,
        readOnlyCreate,
        readOnlyEdit,
        multiple,
        inLink,
        systemBinding,
        dataSource,
        placeholder,
        mask,
        _raw: raw,
      }
    }
  } catch {
    // ignore parse errors, fall through to defaults
  }

  return { showInCreate: true, showInEdit: true, _raw: {} }
}

export function serializeHrFieldOptions(options: HrFieldOptions): string | null {
  const payload: Record<string, unknown> = { ...(options._raw ?? {}) }

  if (options.options && options.options.length > 0) payload.options = options.options
  if (typeof options.showInCreate === "boolean") payload.showInCreate = options.showInCreate
  if (typeof options.showInEdit === "boolean") payload.showInEdit = options.showInEdit
  if (typeof options.readOnlyCreate === "boolean") payload.readOnlyCreate = options.readOnlyCreate
  if (typeof options.readOnlyEdit === "boolean") payload.readOnlyEdit = options.readOnlyEdit
  if (typeof options.multiple === "boolean") payload.multiple = options.multiple
  if (typeof options.inLink === "boolean") payload.inLink = options.inLink
  if (options.systemBinding) payload.systemBinding = options.systemBinding
  if (options.dataSource) payload.dataSource = options.dataSource
  if (options.placeholder) payload.placeholder = options.placeholder
  if (options.mask) payload.mask = options.mask

  return Object.keys(payload).length > 0 ? JSON.stringify(payload) : null
}

export function mapSelectOptions(options: HrFieldOptions): Array<{ value: string; content: string }> {
  if (!options.options) return []
  return options.options.map((opt) => {
    if (typeof opt === "string" || typeof opt === "number") {
      const value = String(opt)
      return { value, content: value }
    }
    const value = String(opt.value ?? opt.label ?? opt.content ?? "")
    const content = String(opt.content ?? opt.label ?? opt.value ?? value)
    return { value, content }
  })
}
