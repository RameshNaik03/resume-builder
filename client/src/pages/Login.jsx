import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "../utils/toast";
import { useAuth } from "../context/AuthContext";
import getErrorMessage from "../utils/getErrorMessage";
import usePageTitle from "../hooks/usePageTitle";
import AuthCard from "../components/ui/AuthCard";
import Button, { TEXT_LINK } from "../components/ui/Button";
import FactsPanel from "../components/ui/FactsPanel";
import { Field, Input, PasswordInput } from "../components/ui/Form";
import { ENTRY_FACTS } from "../components/landing/landingSamples";

export default function Login() {
  usePageTitle("Log in");
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ email, password }) => {
    setServerError("");
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      // No navigate() needed: PublicRoute redirects as soon as the user is set
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      description="Log in to continue with your resumes."
      error={serverError}
      aside={<FactsPanel title="What you get with ResumeCraft" facts={ENTRY_FACTS} />}
      footer={
        <>
          New here?{" "}
          <Link to="/register" className={TEXT_LINK}>
            Create an account <span aria-hidden="true">→</span>
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Field label="Email" error={errors.email?.message}>
          {(props) => (
            <Input
              {...props}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              controlSize="lg"
              {...register("email", {
                required: "Email is required",
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Please enter a valid email" },
              })}
            />
          )}
        </Field>

        <Field
          label="Password"
          error={errors.password?.message}
          aside={
            <Button as={Link} to="/forgot-password" variant="link" className="type-small">
              Forgot password?
            </Button>
          }
        >
          {(props) => <PasswordInput {...props} autoComplete="current-password" controlSize="lg" {...register("password", { required: "Password is required" })} />}
        </Field>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}
