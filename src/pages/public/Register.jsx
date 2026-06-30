// ─────────────────────────────────────────────────────────────────────────────
// src/pages/public/Register.jsx
//
// PURPOSE:
//   Registration page with full validation.
//   Includes a password strength indicator and vendor-specific extra fields.
//
// FIELDS:
//   username        — required, min 3, max 20 chars
//   email           — required, valid email format
//   password        — required, min 6 chars
//   confirmPassword — must match password
//   role            — "customer" (default) | "vendor"
//
//   IF role = "vendor":
//     shopName        — required
//     shopDescription — required, min 20 chars
//
// FLOW:
//   1. User fills form → Zod validates on submit
//   2. Inline errors shown for each invalid field
//   3. On success → toast "Account created!" → redirect to /login
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import useAuthStore from "../../stores/authStore";
import { registerUser } from "../../api/auth";


// ── VALIDATION SCHEMA (Zod) ───────────────────────────────────────────────────

const registerSchema = z
  .object({
    username: z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(20, "Username must be 20 characters or less")
      .regex(/^[a-zA-Z0-9_]+$/, "Only letters, numbers, and underscores allowed"),

    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),

    password: z
      .string()
      .min(6, "Password must be at least 6 characters"),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),

    // role must be one of these two values
    role: z.enum(["customer", "vendor"]),

    // These are optional at schema level; we add conditional validation below
    shopName:        z.string().optional(),
    shopDescription: z.string().optional(),
  })
  // `.refine()` adds a cross-field validation — passwords must match
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"], // attach this error to the confirmPassword field
  })
  // Second `.superRefine()` adds conditional validation for vendor fields
  .superRefine((data, ctx) => {
    if (data.role === "vendor") {
      // shopName is required for vendors
      if (!data.shopName || data.shopName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Shop name is required (min 2 characters)",
          path: ["shopName"],
        });
      }
      // shopDescription is required for vendors
      if (!data.shopDescription || data.shopDescription.trim().length < 20) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Shop description must be at least 20 characters",
          path: ["shopDescription"],
        });
      }
    }
  });


// ── PASSWORD STRENGTH CALCULATOR ─────────────────────────────────────────────
// Returns "weak" | "medium" | "strong" based on the password content.
// This is a simple heuristic — not cryptographic.
const getPasswordStrength = (password) => {
  if (!password || password.length < 6) return "weak";

  let score = 0;
  if (password.length >= 8)        score++; // longer is stronger
  if (/[A-Z]/.test(password))      score++; // has uppercase letter
  if (/[0-9]/.test(password))      score++; // has a number
  if (/[^a-zA-Z0-9]/.test(password)) score++; // has a special character

  if (score <= 1) return "weak";
  if (score <= 2) return "medium";
  return "strong";
};

// Map strength → display color and label
const STRENGTH_STYLES = {
  weak:   { bar: "w-1/3 bg-error",   label: "Weak",   text: "text-error" },
  medium: { bar: "w-2/3 bg-warning", label: "Medium", text: "text-warning" },
  strong: { bar: "w-full bg-success",label: "Strong", text: "text-success" },
};


// ── COMPONENT ─────────────────────────────────────────────────────────────────

const Register = () => {
  const [showPassword, setShowPassword]         = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError]           = useState("");

  const navigate = useNavigate();
  const { login } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,         // `watch` lets us read field values in real time
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "customer", // Customer is the default selection
    },
  });

  // Watch these values live — we need them to:
  // 1. Compute password strength as the user types
  // 2. Show/hide vendor fields when role changes
  const password    = watch("password") ?? "";
  const selectedRole = watch("role");

  const strength       = getPasswordStrength(password);
  const strengthStyle  = STRENGTH_STYLES[strength];

  const onSubmit = async (data) => {
    setServerError("");

    try {
      const response = await registerUser(data);
      const { user, access_token, refresh_token } = response.data;

      // Log the user in immediately after registration
      login(user, access_token, refresh_token);
      toast.success("Account created! Welcome.");

      // Navigate based on role
      if (user.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else if (user.role === "vendor") {
        navigate("/vendor/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (error) {
      setServerError(error.response?.data?.error ?? error.message ?? "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md border border-border p-8">

        {/* ── HEADER ────────────────────────────────────────────────────── */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary mb-1">MarketHub</h1>
          <h2 className="text-xl font-semibold text-text-primary">Create Account</h2>
          <p className="text-sm text-text-secondary mt-1">
            Join thousands of buyers and sellers
          </p>
        </div>

        {/* ── FORM ─────────────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

          {/* USERNAME */}
          <Input
            id="username"
            label="Username"
            placeholder="e.g. john_doe"
            error={errors.username?.message}
            {...register("username")}
          />

          {/* EMAIL */}
          <Input
            id="email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />

          {/* PASSWORD + STRENGTH INDICATOR */}
          <div className="space-y-2">
            <Input
              id="password"
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="Min 6 characters"
              error={errors.password?.message}
              rightIcon={showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              onRightIconClick={() => setShowPassword((p) => !p)}
              {...register("password")}
            />

            {/* Password strength bar — only shown when user has typed something */}
            {password.length > 0 && (
              <div className="space-y-1">
                {/* The gray track + colored fill bar */}
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  {/* Animated width based on strength */}
                  <div className={`h-full rounded-full transition-all duration-300 ${strengthStyle.bar}`} />
                </div>
                {/* Label: "Weak" / "Medium" / "Strong" */}
                <p className={`text-xs font-medium ${strengthStyle.text}`}>
                  Password strength: {strengthStyle.label}
                </p>
              </div>
            )}
          </div>

          {/* CONFIRM PASSWORD */}
          <Input
            id="confirmPassword"
            label="Confirm Password"
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            rightIcon={showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            onRightIconClick={() => setShowConfirmPassword((p) => !p)}
            {...register("confirmPassword")}
          />

          {/* ── ACCOUNT TYPE RADIO GROUP ─────────────────────────────── */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-text-primary">Account Type</label>
            <div className="grid grid-cols-2 gap-3">

              {/* Customer option */}
              <label
                className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors
                  ${selectedRole === "customer"
                    ? "border-primary bg-primary-light"   // selected state
                    : "border-border hover:border-gray-300" // unselected state
                  }`}
              >
                <input
                  type="radio"
                  value="customer"
                  className="accent-primary"
                  {...register("role")}
                />
                <div>
                  <p className="text-sm font-medium text-text-primary">Customer</p>
                  <p className="text-xs text-text-secondary">Shop & buy</p>
                </div>
              </label>

              {/* Vendor option */}
              <label
                className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors
                  ${selectedRole === "vendor"
                    ? "border-primary bg-primary-light"
                    : "border-border hover:border-gray-300"
                  }`}
              >
                <input
                  type="radio"
                  value="vendor"
                  className="accent-primary"
                  {...register("role")}
                />
                <div>
                  <p className="text-sm font-medium text-text-primary">Vendor</p>
                  <p className="text-xs text-text-secondary">Sell products</p>
                </div>
              </label>
            </div>
          </div>

          {/* ── VENDOR EXTRA FIELDS ───────────────────────────────────── */}
          {/* These fields only appear when the user selects "Vendor" */}
          {selectedRole === "vendor" && (
            <div className="space-y-4 p-4 bg-primary-light rounded-lg border border-primary/20">
              <p className="text-sm font-medium text-primary">
                🏪 Vendor Information
              </p>

              {/* Shop name */}
              <Input
                id="shopName"
                label="Shop Name"
                placeholder="e.g. Tech Galaxy Store"
                error={errors.shopName?.message}
                {...register("shopName")}
              />

              {/* Shop description — textarea via Input component */}
              <div className="flex flex-col gap-1">
                <label htmlFor="shopDescription" className="text-sm font-medium text-text-primary">
                  Shop Description
                </label>
                <textarea
                  id="shopDescription"
                  rows={3}
                  placeholder="Describe your shop (min 20 characters)..."
                  className={`w-full px-4 py-2 text-sm border rounded-md
                             focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary
                             resize-none placeholder:text-text-secondary
                             ${errors.shopDescription ? "border-error" : "border-border"}`}
                  {...register("shopDescription")}
                />
                {errors.shopDescription && (
                  <p className="text-xs text-error" role="alert">
                    {errors.shopDescription.message}
                  </p>
                )}
              </div>

              {/* Vendor notice */}
              <p className="text-xs text-text-secondary">
                ℹ️ Vendor accounts are reviewed and approved within 24–48 hours.
              </p>
            </div>
          )}

          {/* SERVER ERROR */}
          {serverError && (
            <div className="bg-red-50 border border-red-200 rounded-md px-4 py-3">
              <p className="text-sm text-error">{serverError}</p>
            </div>
          )}

          {/* SUBMIT */}
          <Button type="submit" fullWidth loading={isSubmitting} size="lg">
            {isSubmitting ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        {/* ── FOOTER LINK ──────────────────────────────────────────────── */}
        <p className="text-sm text-center text-text-secondary mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
