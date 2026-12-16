import { Suspense } from "react";

import LoginForm from "@/features/auth/components/LoginForm";
import LoadingState from "@/components/ui/LoadingState";

export const metadata = {
  title: "Login",
  description:
    "Sign in to your private IssueFlow workspace.",
};

async function LoginContent({ searchParams }) {
  const params = await searchParams;

  const registered = params.registered === "1";

  return (
    <LoginForm registered={registered} />
  );
}

export default function LoginPage({
  searchParams,
}) {
  return (
    <Suspense
      fallback={
        <LoadingState message="Loading login..." />
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}