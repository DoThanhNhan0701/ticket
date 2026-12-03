import { t } from "@/i18n";
import { getRequestGroupNameError } from "../utils/request-code";
import { APP_ROUTES } from "@/constants/routes";
import { useEffect, useMemo, useRef, useState } from "react";
import { defaultRequestDueDate } from "../utils/request-create-draft";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { localizedToast as toast } from "@/i18n/toast";
import { useAuthContext } from "@/features/auth/hooks/use-auth-context";
import { getRequestTemplate } from "@/features/settings/api/template-api";
import {
  normalizeTemplate,
  prepareTemplate,
} from "@/features/settings/schemas/template-schema";
import { normalizeSearchText } from "@/lib/search";
import {
  useRequestCreateDraft,
  useRequestCreateDraftKey,
} from "./use-request-create-draft";
import { useCloneRequest } from "./use-clone-request";
import {
  emptyDetailRow,
  getCreateRequestGroups,
} from "../utils/request-detail-data";
import {
  createRequest,
  getAllCreateRequestTypes,
  getCreateRequestLookups,
  uploadRequestAttachment,
} from "../api/create-request-api";
import {
  getCreateRequestSchema,
  type CreatedRequest,
  type CreateRequestValues,
} from "../schemas/create-request-schema";

function defaults(company = ""): CreateRequestValues {
  return {
    handling_group: "",
    ticket_type: "",
    approve_user: "",
    fore_cus: company,
    bophansudung: "",
    other1: [],
    vanphong: "",
    title: "",
    description: "",
    duedate: defaultRequestDueDate(),
    rows: [{ values: {} }],
  };
}
function useGroupNameError(
  form: UseFormReturn<CreateRequestValues>,
  group: string,
  handlingGroups?: readonly { id: number; name?: string }[],
) {
  const groupNameError = getRequestGroupNameError(
    handlingGroups?.find((row) => String(row.id) === group)?.name ?? "",
  );
  useEffect(() => {
    if (groupNameError)
      form.setError("handling_group", {
        type: "group-name",
        message: groupNameError,
      });
    else if (form.getFieldState("handling_group").error?.type === "group-name")
      form.clearErrors("handling_group");
  }, [form, group, groupNameError]);

  return groupNameError;
}

export function useCreateRequest() {
  const { userId } = useAuthContext();
  const draftKey = useRequestCreateDraftKey(userId);
  const navigate = useNavigate(),
    client = useQueryClient();
  const lookups = useQuery({
    queryKey: ["request-create-lookups", userId],
    queryFn: ({ signal }) => getCreateRequestLookups(signal),
    retry: false,
    refetchOnReconnect: true,
  });
  const [files, setFiles] = useState<File[]>([]);
  const [created, setCreated] = useState<CreatedRequest | undefined>(
    draftKey.saved?.created,
  );
  const createdRef = useRef<CreatedRequest | undefined>(
      draftKey.saved?.created,
    ),
    submitting = useRef(false),
    pendingFiles = useRef<File[]>([]);
  const form: UseFormReturn<CreateRequestValues> = useForm<CreateRequestValues>(
    {
      // Template queries depend on watched selections. Read their latest results
      // when validation runs so all fields use the current template and catalogs.
      resolver: (values, context, options) =>
        zodResolver(
          getCreateRequestSchema(groups, lookups.data?.groups, {
            handling_group: lookups.data?.groups,
            ticket_type: types.data ? availableTypes : undefined,
            approve_user: lookups.data?.approvers,
            fore_cus: lookups.data?.customers,
            bophansudung: lookups.data?.departments,
            vanphong: lookups.data?.offices,
            other1: lookups.data?.teams,
          }),
        )(values, context, options),
      defaultValues: draftKey.saved?.values ?? defaults(),
      mode: "onSubmit",
      reValidateMode: "onChange",
    },
  );
  const group = useWatch({ control: form.control, name: "handling_group" }),
    type = useWatch({ control: form.control, name: "ticket_type" });
  const teams = useWatch({ control: form.control, name: "other1" });
  const groupNameError = useGroupNameError(form, group, lookups.data?.groups);

  const types = useQuery({
    queryKey: ["request-create-types", userId],
    queryFn: ({ signal }) => getAllCreateRequestTypes(signal),
    retry: false,
    refetchOnReconnect: true,
  });
  const availableTypes = useMemo(() => {
    const allTypes = types.data ?? [];
    const activeGroups = lookups.data?.groups;
    if (!activeGroups) return allTypes;
    const activeGroupIds = new Set(activeGroups.map((row) => row.id));
    return allTypes.filter((row) => activeGroupIds.has(row.handling_group));
  }, [types.data, lookups.data?.groups]);
  const selectedType = availableTypes.find((row) => String(row.id) === type);
  const template = useQuery({
    queryKey: ["request-create-template", userId, selectedType?.id],
    queryFn: async ({ signal }) => {
      const data = await getRequestTemplate(selectedType!.id, signal);
      const forms = normalizeTemplate(data.forms);
      const creation = getCreateRequestGroups(forms);
      // Existing processing sections can contain blank or repeated legacy
      // labels. Validate creation fields while preserving those later sections.
      if (creation.length)
        prepareTemplate(creation, { validateColumnWidths: false });
      return {
        ...data,
        forms,
      };
    },
    enabled: Boolean(selectedType),
    retry: false,
    refetchOnReconnect: true,
  });
  const templateGroups = useMemo(
    () => (selectedType ? (template.data?.forms ?? []) : []),
    [selectedType, template.data],
  );
  const groups = useMemo(
    () => getCreateRequestGroups(templateGroups),
    [templateGroups],
  );
  const previousType = useRef(type);
  const initializedType = useRef(draftKey.saved?.values.ticket_type);
  useEffect(() => {
    if (!type) {
      if (form.getValues("handling_group")) {
        form.setValue("handling_group", "", {
          shouldValidate: form.formState.isSubmitted,
        });
      }
      return;
    }
    if (!selectedType) return;
    const nextGroup = String(selectedType.handling_group);
    if (form.getValues("handling_group") !== nextGroup) {
      form.setValue("handling_group", nextGroup, {
        shouldValidate: form.formState.isSubmitted,
      });
    }
  }, [type, selectedType, form]);
  useEffect(() => {
    if (previousType.current !== type) {
      previousType.current = type;
      initializedType.current = undefined;
      form.setValue("rows", [{ values: {} }]);
      form.clearErrors("rows");
    }
    if (!template.data || !selectedType || initializedType.current === type)
      return;
    initializedType.current = type;
    form.setValue("rows", [emptyDetailRow(groups)]);
    form.clearErrors("rows");
  }, [type, groups, form, template.data, selectedType]);
  useEffect(() => {
    if (lookups.data?.customers.length === 1 && !form.getValues("fore_cus"))
      form.setValue("fore_cus", String(lookups.data.customers[0].id), {
        shouldValidate: form.formState.isSubmitted,
      });
  }, [lookups.data, form]);
  useEffect(() => {
    const all = lookups.data?.teams.find(
      (row) => normalizeSearchText(row.name ?? "") === "tat ca",
    );
    if (all && teams.length > 1 && teams.includes(String(all.id)))
      form.setValue("other1", [String(all.id)], {
        shouldValidate: form.formState.isSubmitted,
      });
  }, [lookups.data, teams, form]);
  const clone = useCloneRequest({
    restored: Boolean(draftKey.saved),
    userId,
    form,
    lookups: lookups.data,
    types: types.data ? availableTypes : undefined,
    selectedType,
    groups,
    templateReady: template.isSuccess && !template.isFetching,
  });
  const draft = useRequestCreateDraft({
    ...draftKey,
    enabled: clone.ready && !lookups.isPending,
    defaultCompany:
      lookups.data?.customers.length === 1
        ? String(lookups.data.customers[0].id)
        : "",
    form,
    files,
    setFiles,
    createdRef,
    pendingFiles,
  });
  const ready = [
    !draft.loading,
    !groupNameError,
    !clone.error,
    !clone.loading,
    userId,
    lookups.isSuccess,
    types.isSuccess,
    !types.isFetching,
    selectedType,
    template.isSuccess,
    !template.isFetching,
  ].every(Boolean);
  const oversizedFile = files.find((file) => file.size > 50 * 1024 * 1024);
  const attachmentError = oversizedFile
    ? t(
        "request-create",
        "Tệp “{0}” vượt quá 50 MB. Vui lòng bỏ tệp hoặc chọn tệp nhỏ hơn.",
        [oversizedFile.name],
      )
    : undefined;
  const mutation = useMutation({
    mutationFn: async (values: CreateRequestValues) => {
      if (!createdRef.current) {
        createdRef.current = await createRequest(values, templateGroups);
        setCreated(createdRef.current);
        draft.persist();
      }
      while (pendingFiles.current.length) {
        await uploadRequestAttachment(
          createdRef.current.id,
          pendingFiles.current[0],
        );
        pendingFiles.current.shift();
        setFiles([...pendingFiles.current]);
        draft.persist();
      }
      return createdRef.current;
    },
    retry: false,
    onSuccess: async () => {
      draft.clear();
      await client.invalidateQueries({ queryKey: ["requests"] });
      toast.success(t("request-create", "Đã tạo yêu cầu."));
      navigate(APP_ROUTES.requests.list);
    },
    onSettled: () => {
      submitting.current = false;
    },
  });
  const submit = (values: CreateRequestValues) => {
    if (
      submitting.current ||
      createdRef.current ||
      !ready ||
      attachmentError ||
      draft.missing.length
    )
      return;
    pendingFiles.current = [...files];
    submitting.current = true;
    mutation.mutate(values);
  };
  const reset = () => {
    if (createdRef.current || mutation.isPending) return;
    if (clone.id) {
      // Leave the clone context so a later clone starts from its source,
      // rather than restoring an empty draft marked as already initialized.
      draft.clear();
      navigate(APP_ROUTES.requests.create, { replace: true });
      return;
    }
    draft.restart();
    form.reset(
      defaults(
        lookups.data?.customers.length === 1
          ? String(lookups.data.customers[0].id)
          : "",
      ),
    );
    setFiles([]);
    mutation.reset();
  };
  const retryAttachments = () => {
    if (
      submitting.current ||
      !createdRef.current ||
      draft.loading ||
      draft.missing.length
    )
      return;
    pendingFiles.current = [...files];
    submitting.current = true;
    mutation.mutate(form.getValues());
  };
  return {
    form,
    draft,
    lookups,
    types,
    availableTypes,
    template,
    groups,
    selectedType,
    groupNameError,
    ready,
    mutation,
    files,
    attachmentError,
    setFiles,
    created,
    submit,
    reset,
    retryAttachments,
    clone,
  };
}
