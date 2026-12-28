import { t, useLocale } from "@/i18n";
import { useId, useState, type ReactNode } from "react";
import { Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { FormFieldShell } from "@/components/form/form-field-shell";
import { SearchableSelect } from "@/components/ui/searchable-select";
import type { TemplateField, TemplateGroup } from "../schemas/template-schema";

export function TemplateCheckbox({
  id,
  label,
  checked,
  disabled,
  onChange,
}: Readonly<{
  id: string;
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}>) {
  useLocale();
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-xs transition-colors hover:bg-muted has-disabled:cursor-not-allowed has-disabled:opacity-60",
        checked ? "border-primary/30 bg-primary/10" : "border-border bg-card",
      )}
    >
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
      <span className="min-w-0 leading-5">{label}</span>
    </label>
  );
}
const fieldTypes = [
  {
    value: "text",
    get label() {
      return t("settings-templates", "Văn bản");
    },
  },
  {
    value: "number",
    get label() {
      return t("settings-templates", "Số");
    },
  },
  {
    value: "date-text",
    get label() {
      return t("settings-templates", "Ngày");
    },
  },
  {
    value: "range-date-text",
    get label() {
      return t("settings-templates", "Khoảng ngày");
    },
  },
];

export function TemplateFieldControls({
  field,
  id,
  disabled,
  groups,
  onChange,
  rowNumber,
  actions,
}: Readonly<{
  rowNumber: number;
  actions: ReactNode;
  field: TemplateField;
  id: string;
  disabled: boolean;
  groups: readonly TemplateGroup[];
  onChange: (field: TemplateField) => void;
}>) {
  useLocale();
  const advancedId = useId();
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const rule =
    typeof field.validate === "object" && field.validate !== null
      ? field.validate
      : {};
  const dateFields = groups
    .flatMap((group) => group.children)
    .filter((other) => other !== field && other.type.includes("date"));
  const typeOptions = fieldTypes.some((option) => option.value === field.type)
    ? fieldTypes
    : [...fieldTypes, { value: field.type, label: field.type }];
  const canCompareDates = field.type.includes("date") && dateFields.length > 0;
  return (
    <>
      <TableRow>
        <TableCell className="w-10 text-center tabular-nums">
          {rowNumber}
        </TableCell>
        <TableCell className="py-1.5">
          <Input
            id={`${id}-title`}
            className="h-8 w-full"
            aria-label={t("settings-templates", "Tên trường")}
            value={field.title}
            disabled={disabled}
            placeholder={t("settings-templates", "Nhập tên trường")}
            onChange={(event) =>
              onChange({ ...field, title: event.target.value })
            }
          />
        </TableCell>
        <TableCell className="py-1.5">
          <SearchableSelect
            id={`${id}-type`}
            className="h-8 w-full"
            label={t("settings-templates", "Kiểu dữ liệu")}
            value={field.type}
            options={typeOptions}
            disabled={disabled}
            onValueChange={(type) => onChange({ ...field, type })}
          />
        </TableCell>
        {(
          [
            { key: "required", label: t("settings-templates", "Bắt buộc") },
            {
              key: "handling",
              label: t("settings-templates", "Cho phép thay đổi"),
            },
            {
              key: "status",
              label: t(
                "settings-templates",
                "Chỉ hiển thị cho người tạo và người xử lý",
              ),
            },
          ] as const
        ).map((option) => (
          <td
            key={option.key}
            className="px-2.5 py-1.5 text-center align-middle"
          >
            <label
              htmlFor={`${id}-${option.key}`}
              className="mx-auto flex w-fit min-h-8 min-w-8 cursor-pointer items-center justify-center"
            >
              <Checkbox
                aria-label={option.label}
                id={`${id}-${option.key}`}
                checked={field[option.key] === true}
                disabled={disabled}
                onCheckedChange={(value) =>
                  onChange({ ...field, [option.key]: value })
                }
              />
            </label>
          </td>
        ))}
        <TableCell>
          <div className="flex items-center justify-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title={t("settings-templates", "Tùy chọn nâng cao")}
              aria-label={t("settings-templates", "Tùy chọn nâng cao")}
              aria-expanded={advancedOpen}
              aria-controls={advancedId}
              onClick={() => setAdvancedOpen((open) => !open)}
            >
              <Settings2 aria-hidden="true" className="size-4" />
            </Button>
            {actions}
          </div>
        </TableCell>
      </TableRow>
      <TableRow id={advancedId} hidden={!advancedOpen}>
        <TableCell colSpan={7} className="bg-muted/20">
          <div
            className={cn(
              "grid grid-cols-1 items-start gap-3 border-t border-border p-3 sm:grid-cols-2",
              canCompareDates && "xl:grid-cols-3",
            )}
          >
            <FormFieldShell
              id={`${id}-options`}
              label={t("settings-templates", "Tùy chọn (mỗi dòng một giá trị)")}
              className={canCompareDates ? "xl:row-span-2" : undefined}
            >
              <Textarea
                id={`${id}-options`}
                value={(field.option ?? [])
                  .map((value) => (Array.isArray(value) ? value[1] : value))
                  .join("\n")}
                rows={3}
                disabled={disabled}
                placeholder={t("settings-templates", "Nhập các lựa chọn")}
                onChange={(event) =>
                  onChange({ ...field, option: event.target.value.split("\n") })
                }
              />
            </FormFieldShell>
            <FormFieldShell
              id={`${id}-width`}
              label={t("settings-templates", "Độ rộng cột (px)")}
            >
              <Input
                id={`${id}-width`}
                type="number"
                min={1}
                value={field.widthcol ?? ""}
                disabled={disabled}
                placeholder={t("settings-templates", "Tự động")}
                onChange={(event) => {
                  const next = { ...field };
                  if (event.target.value) next.widthcol = event.target.value;
                  else delete next.widthcol;
                  onChange(next);
                }}
              />
            </FormFieldShell>
            {canCompareDates && (
              <>
                <FormFieldShell
                  id={`${id}-operator`}
                  label={t("settings-templates", "Điều kiện ngày")}
                >
                  <SearchableSelect
                    id={`${id}-operator`}
                    label={t("settings-templates", "Điều kiện ngày")}
                    placeholder={t("settings-templates", "Không áp dụng")}
                    value={
                      typeof rule.operator === "string" ? rule.operator : ""
                    }
                    disabled={disabled}
                    options={[
                      {
                        value: "",
                        label: t("settings-templates", "Không áp dụng"),
                      },
                      ...[">", ">=", "<", "<="].map((value) => ({
                        value,
                        label: value,
                      })),
                    ]}
                    onValueChange={(operator) =>
                      onChange({
                        ...field,
                        validate: operator ? { ...rule, operator } : null,
                      })
                    }
                  />
                </FormFieldShell>
                <FormFieldShell
                  id={`${id}-target`}
                  label={t("settings-templates", "So sánh với trường")}
                  className="xl:col-span-2"
                >
                  <SearchableSelect
                    id={`${id}-target`}
                    label={t("settings-templates", "So sánh với trường")}
                    value={typeof rule.target === "string" ? rule.target : ""}
                    disabled={disabled || !rule.operator}
                    placeholder={t("settings-templates", "Chọn trường ngày")}
                    options={dateFields
                      .filter((other) => other.title.trim())
                      .map((other) => ({
                        value: other.title,
                        label: other.title,
                      }))}
                    onValueChange={(target) =>
                      onChange({ ...field, validate: { ...rule, target } })
                    }
                  />
                </FormFieldShell>
              </>
            )}
          </div>
        </TableCell>
      </TableRow>
    </>
  );
}
