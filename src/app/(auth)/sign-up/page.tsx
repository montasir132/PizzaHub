import AuthLayout from "@/components/auth/AuthLayout";
import AuthBrandPanel from "@/components/auth/AuthBrandPanel";
import SignUpForm from "@/components/auth/SignUpForm";

export const metadata = {
  title: "Sign Up | PizzaHub",
  description:
    "Create your PizzaHub account and discover delicious pizzas and convenient food delivery.",
};

export default function SignUpPage() {
  return (
    <AuthLayout brand={<AuthBrandPanel />} form={<SignUpForm />} />
  );
}
