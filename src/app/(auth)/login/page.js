import LoginForm from "@/features/auth/components/LoginForm";

export const metadata = {
  title: "Login",
  description:
    "Sign in to your private IssueFlow workspace.",
};

export default async function LoginPage({
  searchParams,
}) {
  const params = await searchParams;

  const registered = params.registered === "1";

  return (
    <LoginForm registered={registered} />
  );
}