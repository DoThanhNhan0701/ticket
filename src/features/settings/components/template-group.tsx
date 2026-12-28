import { t, useLocale } from "@/i18n";
import { useId, useLayoutEffect, useRef } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { FormFieldShell } from "@/components/form/form-field-shell";
import type { TemplateField, TemplateGroup } from "../schemas/template-schema";
import { moveTemplateItem } from "../utils/template";
import { TemplateCheckbox, TemplateFieldControls } from "./template-fields";
import { TemplateItemActions } from "./template-item-actions";

export function TemplateGroupFields({
  group,
  index,
  groups,
  disabled,
  expanded,
  onToggle,
  onChange,
  onMove,
  onRemove,
  onFieldChange,
  onFieldRemove,
}: Readonly<{
  group: TemplateGroup;
  index: number;
  groups: readonly TemplateGroup[];
  disabled: boolean;
  expanded: boolean;
  onToggle: () => void;
  onChange: (group: TemplateGroup) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onFieldChange: (index: number, field: TemplateField) => void;
  onFieldRemove: (index: number) => void;
}>) {
  useLocale();
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const pendingField = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!expanded || pendingField.current === null) return;
    const input = panel.current?.querySelector<HTMLInputElement>(
      `#template-${index}-${pendingField.current}-title`,
    );
    if (!input) return;
    pendingField.current = null;
    input.focus({ preventScroll: true });
    input.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [expanded, group.children.length, index]);
  const title =
    group.title.trim() || t("settings-templates", "Phần {0}", [index + 1]);
  return (
    <section
      aria-label={t("settings-templates", "Phần {0}", [index + 1])}
      className="min-w-0 overflow-hidden rounded-xl border border-border"
    >
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 bg-muted/40 px-3 py-2 sm:px-4",
          expanded && "border-b border-border",
        )}
      >
        <Button
          type="button"
          variant="ghost"
          className="col-span-2 h-auto min-h-9 min-w-0 justify-start gap-2.5 px-1 py-1 text-left sm:col-span-1 sm:h-auto"
          aria-label={t("settings-templates", "{0} phần {1}", [
            expanded
              ? t("settings-templates", "Thu gọn")
              : t("settings-templates", "Mở rộng"),
            index + 1,
          ])}
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-sm font-semibold"
              title={title}
            >
              {title}
            </span>
            <span className="hidden text-xs text-muted-foreground sm:block">
              {group.children.length} {t("settings-templates", "trường")}{" "}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "ml-auto size-4 shrink-0 text-muted-foreground transition-transform",
              expanded && "rotate-180",
            )}
            aria-hidden="true"
          />
        </Button>
        <span className="text-xs text-muted-foreground sm:hidden">
          {group.children.length} {t("settings-templates", "trường")}{" "}
        </span>
        <TemplateItemActions
          label={t("settings-templates", "phần {0}", [index + 1])}
          disabled={disabled}
          first={index === 0}
          last={index === groups.length - 1}
          onMove={onMove}
          onRemove={onRemove}
        />
      </div>
      <div
        ref={panel}
        id={panelId}
        hidden={!expanded}
        className="space-y-3 p-3"
      >
        <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto] sm:gap-4">
          <FormFieldShell
            id={`template-group-${index}`}
            label={t("settings-templates", "Tên phần")}
            required
          >
            <Input
              id={`template-group-${index}`}
              value={group.title}
              disabled={disabled}
              placeholder={t("settings-templates", "Ví dụ: Thông tin yêu cầu")}
              onChange={(event) =>
                onChange({ ...group, title: event.target.value })
              }
            />
          </FormFieldShell>
          <TemplateCheckbox
            id={`template-group-edit-${index}`}
            label={t("settings-templates", "Hiển thị khi tạo yêu cầu")}
            checked={group.editable !== false}
            disabled={disabled}
            onChange={(editable) => onChange({ ...group, editable })}
          />
        </div>
        {group.children.length > 0 ? (
          <Table
            scrollRegionLabel={title}
            className="min-w-[52rem] table-fixed"
            wrapperClassName="max-h-[55dvh] scroll-pt-12 rounded-lg border border-border"
          >
            <colgroup>
              <col className="w-10" />
              <col />
              <col className="w-36 xl:w-44" />
              <col className="w-20" />
              <col className="w-24" />
              <col className="w-36" />
              <col className="w-40" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead scope="col" className="text-center">
                  #
                </TableHead>
                <TableHead scope="col">
                  {t("settings-templates", "Tên trường")}
                </TableHead>
                <TableHead scope="col">
                  {t("settings-templates", "Kiểu dữ liệu")}
                </TableHead>
                <TableHead scope="col" className="text-center">
                  {t("settings-templates", "Bắt buộc")}
                </TableHead>
                <TableHead
                  scope="col"
                  className="py-1 text-center leading-tight whitespace-normal"
                >
                  {t("settings-templates", "Cho phép thay đổi")}
                </TableHead>
                <TableHead
                  scope="col"
                  className="py-1 text-center leading-tight whitespace-normal"
                >
                  {t(
                    "settings-templates",
                    "Chỉ hiển thị cho người tạo và người xử lý",
                  )}
                </TableHead>
                <TableHead scope="col" className="text-center">
                  {t("settings", "Thao tác")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {group.children.map((field, fieldIndex) => (
                <TemplateFieldControls
                  key={field.key ?? `${index}-${fieldIndex}`}
                  rowNumber={fieldIndex + 1}
                  field={field}
                  id={`template-${index}-${fieldIndex}`}
                  groups={groups}
                  disabled={disabled}
                  onChange={(next) => onFieldChange(fieldIndex, next)}
                  actions={
                    <TemplateItemActions
                      label={t("settings-templates", "trường {0}", [
                        fieldIndex + 1,
                      ])}
                      disabled={disabled}
                      first={fieldIndex === 0}
                      last={fieldIndex === group.children.length - 1}
                      onMove={(direction) =>
                        onChange({
                          ...group,
                          children: moveTemplateItem(
                            group.children,
                            fieldIndex,
                            fieldIndex + direction,
                          ),
                        })
                      }
                      onRemove={() => onFieldRemove(fieldIndex)}
                    />
                  }
                />
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {t(
              "settings-templates",
              "Chưa có trường nhập liệu. Thêm trường đầu tiên bên dưới.",
            )}
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          className="w-full border-dashed bg-transparent"
          disabled={disabled}
          onClick={() => {
            pendingField.current = group.children.length;
            onChange({
              ...group,
              children: [
                ...group.children,
                {
                  key: crypto.randomUUID(),
                  title: "",
                  type: "text",
                  editable: true,
                  required: false,
                  handling: false,
                  status: false,
                },
              ],
            });
          }}
        >
          <Plus className="size-4" aria-hidden="true" />
          {t("settings-templates", "Thêm trường")}
        </Button>
      </div>
    </section>
  );
}
