import RegisterForm from "@/features/auth/components/RegisterForm";

export const metadata = {
  title: "Register",
  description:
    "Create your IssueFlow account and start managing software issues.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}