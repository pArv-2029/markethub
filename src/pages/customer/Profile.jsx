// ─────────────────────────────────────────────────────────────────────────────
// src/pages/customer/Profile.jsx
//
// PURPOSE:
//   Customer profile page. Shows current user info and lets them edit
//   username and phone. Email is read-only (requires a separate flow).
//
// DATA FLOW:
//   1. Form is pre-filled from authStore (local, persisted via Zustand persist)
//   2. On Save → calls PUT /auth/me via updateProfile()
//   3. On success → calls authStore.updateUser() to sync the store with the
//      real DB response, so Navbar / other components update immediately
//   4. On error → shows the server's error message inline
//
// FIELDS:
//   username   — editable, min 2 chars
//   phone      — editable, 10-digit, optional
//   email      — read-only (shown for reference)
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User, Mail, Phone, ShieldCheck, CheckCircle, AlertCircle } from "lucide-react";

import Input from "../../components/common/Input";
import Button from "../../components/common/Button";
import useAuthStore from "../../stores/authStore";
import { updateProfile } from "../../api/auth";


// ── VALIDATION SCHEMA ─────────────────────────────────────────────────────────

const profileSchema = z.object({
  username: z
    .string()
    .min(2, "Username must be at least 2 characters")
    .max(80, "Username must be 80 characters or fewer")
    .trim(),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d{10}$/.test(val),
      "Phone must be exactly 10 digits, or leave blank"
    ),
});


// ── INFO ROW ──────────────────────────────────────────────────────────────────
// Read-only display field (used for email + role).

const InfoRow = ({ icon, label, value }) => (
  <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
    <span className="text-text-secondary mt-0.5 flex-shrink-0">{icon}</span>
    <div className="min-w-0">
      <p className="text-xs text-text-secondary mb-0.5">{label}</p>
      <p className="text-sm font-medium text-text-primary break-all">{value ?? "—"}</p>
    </div>
  </div>
);


// ── MAIN PAGE ─────────────────────────────────────────────────────────────────

const ProfilePage = () => {
  // Read current user from the persisted auth store
  const user       = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);

  // Feedback state: null | "success" | "error"
  const [feedbackType, setFeedbackType] = useState(null);
  const [feedbackMsg,  setFeedbackMsg]  = useState("");

  // ── FORM SETUP ─────────────────────────────────────────────────────────────
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: user?.username ?? "",
      phone:    user?.phone    ?? "",
    },
  });

  // ── SUBMIT ─────────────────────────────────────────────────────────────────
  const onSubmit = async (formData) => {
    setFeedbackType(null);
    setFeedbackMsg("");

    // Build payload — only include phone if it was entered, otherwise null to clear
    const payload = {
      username: formData.username.trim(),
      phone:    formData.phone.trim() || null,
    };

    try {
      const response = await updateProfile(payload);
      // response.data = { user: { ...updatedUser } }
      const updatedUser = response.data.user;

      // Sync the Zustand store (and localStorage via persist middleware)
      updateUser(updatedUser);

      // Reset form dirty state with the freshly-saved values
      reset({
        username: updatedUser.username,
        phone:    updatedUser.phone ?? "",
      });

      setFeedbackType("success");
      setFeedbackMsg("Profile updated successfully!");
    } catch (err) {
      const serverMsg = err?.response?.data?.error;
      setFeedbackType("error");
      setFeedbackMsg(serverMsg || "Failed to update profile. Please try again.");
    }
  };

  // ── GUARD: if somehow we get here without a user ───────────────────────────
  if (!user) {
    return (
      <div className="max-w-container mx-auto px-4 py-8 text-center text-text-secondary">
        Not logged in.
      </div>
    );
  }

  // ── ROLE LABEL ─────────────────────────────────────────────────────────────
  const ROLE_LABELS = { customer: "Customer", vendor: "Vendor", admin: "Admin" };
  const roleLabel   = ROLE_LABELS[user.role] ?? user.role;

  // ── AVATAR INITIALS ────────────────────────────────────────────────────────
  const initials = (user.username ?? "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();


  return (
    <div className="max-w-container mx-auto px-4 py-8 min-h-[60vh]">
      <h1 className="text-2xl font-bold text-text-primary mb-6">My Profile</h1>

      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT: Avatar + read-only info ─────────────────────────────── */}
        <div className="w-full lg:w-72 flex-shrink-0 space-y-4">

          {/* Avatar card */}
          <div className="bg-white rounded-lg border border-border p-6 flex flex-col items-center text-center gap-3">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.username}
                className="w-20 h-20 rounded-full object-cover border-2 border-primary/20"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">{initials}</span>
              </div>
            )}
            <div>
              <p className="font-semibold text-text-primary">{user.username}</p>
              <p className="text-xs text-text-secondary mt-0.5">{user.email}</p>
            </div>
            {/* Role badge */}
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">
              <ShieldCheck className="w-3 h-3" />
              {roleLabel}
            </span>
          </div>

          {/* Read-only info card */}
          <div className="bg-white rounded-lg border border-border p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-1">
              Account Info
            </h2>
            <p className="text-xs text-text-secondary mb-3">
              These fields cannot be changed here.
            </p>
            <InfoRow
              icon={<Mail className="w-4 h-4" />}
              label="Email address"
              value={user.email}
            />
            <InfoRow
              icon={<User className="w-4 h-4" />}
              label="Member since"
              value={
                user.created_at
                  ? new Date(user.created_at).toLocaleDateString("en-IN", {
                      day:   "numeric",
                      month: "long",
                      year:  "numeric",
                    })
                  : "—"
              }
            />
          </div>
        </div>

        {/* ── RIGHT: Editable form ──────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          <div className="bg-white rounded-lg border border-border p-6">
            <h2 className="text-base font-semibold text-text-primary mb-1">
              Edit Profile
            </h2>
            <p className="text-sm text-text-secondary mb-5">
              Update your username and phone number.
            </p>

            {/* ── FEEDBACK BANNER ─────────────────────────────────────── */}
            {feedbackType === "success" && (
              <div className="flex items-center gap-2.5 text-sm text-success bg-success/10 border border-success/20 rounded-md px-4 py-3 mb-5">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                <span>{feedbackMsg}</span>
              </div>
            )}
            {feedbackType === "error" && (
              <div className="flex items-center gap-2.5 text-sm text-error bg-error/10 border border-error/20 rounded-md px-4 py-3 mb-5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{feedbackMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

              {/* Username */}
              <Input
                id="username"
                label="Username"
                placeholder="Your display name"
                leftIcon={<User className="w-4 h-4" />}
                error={errors.username?.message}
                {...register("username")}
              />

              {/* Email — read-only, shown for context */}
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-text-primary">
                  Email address
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    readOnly
                    className="w-full pl-10 pr-4 py-2 text-sm rounded-md border border-border
                               bg-gray-50 text-text-secondary cursor-not-allowed opacity-70"
                  />
                </div>
                <p className="text-xs text-text-secondary">
                  Email cannot be changed here. Contact support if needed.
                </p>
              </div>

              {/* Phone */}
              <Input
                id="phone"
                label="Phone number"
                placeholder="10-digit mobile number (optional)"
                type="tel"
                leftIcon={<Phone className="w-4 h-4" />}
                error={errors.phone?.message}
                {...register("phone")}
              />

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2 border-t border-border">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={isSubmitting}
                  disabled={!isDirty || isSubmitting}
                >
                  {isSubmitting ? "Saving…" : "Save Changes"}
                </Button>

                {/* Reset button — only visible when form is dirty */}
                {isDirty && !isSubmitting && (
                  <button
                    type="button"
                    onClick={() =>
                      reset({
                        username: user.username ?? "",
                        phone:    user.phone    ?? "",
                      })
                    }
                    className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                  >
                    Discard changes
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ProfilePage;
