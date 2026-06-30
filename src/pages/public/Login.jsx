// ─────────────────────────────────────────────────────────────────────────────
// src/pages/public/Login.jsx
//
// PURPOSE:
//   Login page with a centered card form.
//   Uses React Hook Form for form state + Zod for validation rules.
//   On submit, simulates an API call to the auth store.
//
// FORM FIELDS:
//   username — required
//   password — required, min 6 characters
//
// FLOW:
//   1. User fills form → clicks Login
//   2. Zod validates → shows inline errors if invalid
//   3. If valid → call simulated login API → show spinner
//   4. On success → save user to authStore → toast "Login successful" → redirect
//   5. On error   → show error message below form
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import useAuthStore from "../../stores/authStore";
import { loginUser } from "../../api/auth";


// ── VALIDATION SCHEMA (Zod) ───────────────────────────────────────────────────
// Zod lets us define our validation rules as a "schema" object.
// React Hook Form uses this schema through the `zodResolver` adapter.
const loginSchema = z.object({
  // email must be a valid email address
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),

  // password must be at least 6 characters
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// TypeScript users would write: type LoginFormData = z.infer<typeof loginSchema>
// In JS we just use it directly with react-hook-form.


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Login = () => {
  // Show/hide password toggle state
  const [showPassword, setShowPassword] = useState(false);
  // Stores any server-side error message (e.g. "Invalid credentials")
  const [serverError, setServerError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuthStore();

  // After login, redirect the user back to where they came from (if applicable).
  // e.g. if they tried to visit /cart without being logged in, send them to /cart.
  // `location.state?.from?.pathname` is set by ProtectedRoute when it redirects.
  const redirectTo = location.state?.from?.pathname ?? "/";

  // ── REACT HOOK FORM SETUP ────────────────────────────────────────────────
  // `register` — connects an input to the form (tracks value, errors, validation)
  // `handleSubmit` — wraps our submit handler with validation logic
  // `formState.errors` — object of validation error messages keyed by field name
  // `formState.isSubmitting` — true while our async submit handler is running
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema), // use our Zod schema for validation
  });

  // ── SUBMIT HANDLER ────────────────────────────────────────────────────────
  // `data` contains the validated form values (username, password)
  // This function only runs if all Zod validations pass.
  const onSubmit = async (data) => {
    setServerError(""); // clear any previous error before new attempt

    try {
      // Call the API
      const response = await loginUser(data);
      const { user, access_token, refresh_token } = response.data;

      // Save user + tokens to Zustand store (which also persists to localStorage)
      login(user, access_token, refresh_token);

      // Show success feedback
      toast.success("Login successful! Welcome back.");

      // Navigate based on role or intended destination
      if (user.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else if (user.role === "vendor") {
        navigate("/vendor/dashboard", { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }

    } catch (error) {
      // API returned an error — show it below the form
      setServerError(error.response?.data?.error ?? error.message ?? "Something went wrong. Please try again.");
    }
  };

  return (
    // ── PAGE WRAPPER ────────────────────────────────────────────────────
    // Centers the card vertically and horizontally on the page
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">

      {/* ── CARD ──────────────────────────────────────────────────────── */}
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-border p-8">

        {/* ── HEADER ────────────────────────────────────────────────────── */}
        <div className="text-center mb-8">
          {/* App logo / name */}
          <h1 className="text-3xl font-bold text-primary mb-1">MarketHub</h1>
          <h2 className="text-xl font-semibold text-text-primary">Welcome Back</h2>
          <p className="text-sm text-text-secondary mt-1">
            Sign in to your account to continue
          </p>
        </div>

        {/* ── FORM ─────────────────────────────────────────────────────── */}
        {/* handleSubmit validates first, then calls onSubmit if valid */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

          {/* EMAIL FIELD */}
          {/* `{...register("email")}` connects this input to react-hook-form.
              It spreads: onChange, onBlur, name, and ref onto the <input> element.
              Our Input component accepts these via its `...rest` spread. */}
          <Input
            id="email"
            label="Email"
            type="email"
            placeholder="Enter your email address"
            error={errors.email?.message} // show Zod error if validation fails
            {...register("email")}
          />

          {/* PASSWORD FIELD */}
          <Input
            id="password"
            label="Password"
            type={showPassword ? "text" : "password"} // toggle between text/password
            placeholder="Enter your password"
            error={errors.password?.message}
            // Right icon = the eye toggle button
            rightIcon={showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            onRightIconClick={() => setShowPassword((prev) => !prev)}
            {...register("password")}
          />

          {/* SERVER ERROR MESSAGE */}
          {/* Only shown if the API returned an error after submission */}
          {serverError && (
            <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3">
              <p className="text-sm text-error">{serverError}</p>
            </div>
          )}

          {/* HINT TEXT (for demo purposes) */}
          <p className="text-xs text-text-secondary text-center bg-primary-light rounded-md px-3 py-2">
            💡 Demo vendor: <strong>vendor@markethub.test</strong> / <strong>password123</strong>
          </p>

          {/* SUBMIT BUTTON */}
          {/* `loading` prop shows a spinner and disables the button while submitting */}
          <Button
            type="submit"
            fullWidth
            loading={isSubmitting}
            size="lg"
          >
            {isSubmitting ? "Signing in..." : "Login"}
          </Button>
        </form>

        {/* ── FOOTER LINK ──────────────────────────────────────────────── */}
        <p className="text-sm text-center text-text-secondary mt-6">
          Don't have an account?{" "}
          <Link to="/register" className="text-primary font-medium hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
