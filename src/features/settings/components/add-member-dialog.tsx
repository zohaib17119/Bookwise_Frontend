import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiErrorAlert } from "@/components/shared/api-error-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CreateEditDrawer } from "@/components/shared/create-edit-drawer";
import { FieldGrid } from "@/components/shared/field-grid";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import type { ApiError } from "@/lib/api/types";

const addMemberFormSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  role: z.enum(["ADMIN", "ACCOUNTANT", "STAFF", "VIEWER", "BOOKER", "SUPPLIER"], {
    required_error: "Please select a role",
  }),
});

type AddMemberFormValues = z.infer<typeof addMemberFormSchema>;

interface AddMemberDialogProps {
  open: boolean;
  isPending: boolean;
  error: ApiError | null;
  isDistributor?: boolean;
  onClose: () => void;
  onSubmit: (values: AddMemberFormValues) => Promise<void> | void;
}

export function AddMemberDialog({
  open,
  isPending,
  error,
  isDistributor = false,
  onClose,
  onSubmit,
}: AddMemberDialogProps) {
  const form = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberFormSchema),
    defaultValues: {
      email: "",
      role: "ACCOUNTANT",
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      email: "",
      role: "ACCOUNTANT",
    });
  }, [open, form]);

  return (
    <CreateEditDrawer
      description="Invite a team member by email. They can create a free account or sign in to join your company."
      footer={
        <div className="flex justify-end gap-3">
          <Button onClick={onClose} type="button" variant="ghost">
            Cancel
          </Button>
          <Button
            isLoading={isPending}
            onClick={form.handleSubmit(async (values) => onSubmit(values))}
            type="button"
          >
            Send invite
          </Button>
        </div>
      }
      onClose={onClose}
      open={open}
      title="Invite team member"
    >
      <form className="space-y-6">
        <ApiErrorAlert className="mb-4" error={error} />

        <FormSection
          title="Member Information"
          description="Basic credentials and role level."
        >
          <FieldGrid className="grid-cols-1">
            <FormField
              label="Email Address"
              error={form.formState.errors.email?.message}
            >
              <Input
                {...form.register("email")}
                placeholder="accountant@company.com"
                type="email"
              />
            </FormField>

            <FormField
              label="Membership Role"
              error={form.formState.errors.role?.message}
            >
              <Select
                {...form.register("role")}
                value={form.watch("role")}
                onChange={(e) =>
                  form.setValue(
                    "role",
                    e.target.value as
                      | "ADMIN"
                      | "ACCOUNTANT"
                      | "STAFF"
                      | "VIEWER"
                      | "BOOKER"
                      | "SUPPLIER"
                  )
                }
              >
                <option value="ADMIN">Admin (Full operations control)</option>
                <option value="ACCOUNTANT">Accountant (Accounting & books control)</option>
                <option value="STAFF">Staff (Estimates, invoices & bills billing)</option>
                <option value="VIEWER">Viewer (Read-only reports and audits)</option>
                {isDistributor ? (
                  <>
                    <option value="BOOKER">Booker (Create draft bookings)</option>
                    <option value="SUPPLIER">Supplier (Delivery / load sheets)</option>
                  </>
                ) : null}
              </Select>
            </FormField>
          </FieldGrid>
        </FormSection>
      </form>
    </CreateEditDrawer>
  );
}
