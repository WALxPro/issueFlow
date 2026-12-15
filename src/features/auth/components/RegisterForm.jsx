"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import FormField from "@/components/ui/FormField";
import PasswordInput from "@/components/ui/PasswordInput";
import Alert from "@/components/ui/Alert";

import { registerSchema } from "@/shared/schemas/auth.schema";

import { useRegister } from "@/features/auth/hooks/useRegister";

export default function RegisterForm() {
  const router = useRouter();

  const {
    mutateAsync,
    isPending,
    error,
    reset: resetMutation,
  } = useRegister();

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
    mode: "onTouched",
  });

  const isBusy = isPending || isSubmitting;

  async function onSubmit(data) {
    resetMutation();

    try {
      await mutateAsync(data);

      router.replace("/login?registered=1");
    } catch {
      // The mutation exposes the error for rendering.
    }
  }

  return (
    <div className="w-full max-w-sm">

      <div className="mb-8">
        <h1 className="text-page-title text-text-primary">
          Create an account
        </h1>

        <p className="mt-2 text-body text-text-secondary">
          Start managing your issues today.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        {error && (
          <Alert>{error.message}</Alert>
        )}

        <FormField
          label="Full name"
          htmlFor="register-name"
          required
          error={errors.name?.message}
        >
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="Enter your full name"
            required
            disabled={isBusy}
            invalid={Boolean(errors.name)}
            aria-describedby={
              errors.name
                ? "register-name-error"
                : undefined
            }
            {...register("name")}
          />
        </FormField>

        <FormField
          label="Email address"
          htmlFor="register-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            disabled={isBusy}
            invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email
                ? "register-email-error"
                : undefined
            }
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="register-password"
          required
          hint="Use at least 12 characters."
          error={errors.password?.message}
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            placeholder="Enter your password"
            required
            disabled={isBusy}
            invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password
                ? "register-password-hint register-password-error"
                : "register-password-hint"
            }
            {...register("password")}
          />
        </FormField>

        <Button
          type="submit"
          size="lg"
          className="mt-1 w-full"
          isLoading={isBusy}
        >
          {isBusy
            ? "Creating account..."
            : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-body text-text-secondary">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>

    </div>
  );
}