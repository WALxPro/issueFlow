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

import { loginSchema } from "@/shared/schemas/auth.schema";

import { useLogin } from "@/features/auth/hooks/useLogin";

export default function LoginForm({
  registered = false,
}) {
  const router = useRouter();

  const {
    mutateAsync,
    isPending,
    error,
    reset: resetMutation,
  } = useLogin();

  const {
    register,
    handleSubmit,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm({
    resolver: zodResolver(loginSchema),

    defaultValues: {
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

      router.replace("/issues");
    } catch {
      // Mutation errors are displayed in the form.
    }
  }

  return (
    <div className="w-full max-w-sm">

      <div className="mb-8">
        <h1 className="text-page-title text-text-primary">
          Welcome back
        </h1>

        <p className="mt-2 text-body text-text-secondary">
          Sign in to manage your issues.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-5"
      >
        {registered && !error && (
          <Alert variant="success">
            Account created successfully. Please sign in.
          </Alert>
        )}

        {error && (
          <Alert>{error.message}</Alert>
        )}

        <FormField
          label="Email address"
          htmlFor="login-email"
          required
          error={errors.email?.message}
        >
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            disabled={isBusy}
            invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email
                ? "login-email-error"
                : undefined
            }
            {...register("email")}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="login-password"
          required
          error={errors.password?.message}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            disabled={isBusy}
            invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password
                ? "login-password-error"
                : undefined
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
          {isBusy ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-body text-text-secondary">
        Don&apos;t have an account?{" "}

        <Link
          href="/register"
          className="font-semibold text-primary hover:underline"
        >
          Create account
        </Link>
      </p>

    </div>
  );
}