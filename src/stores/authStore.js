// ─────────────────────────────────────────────────────────────────────────────
// src/stores/authStore.js
//
// PURPOSE:
//   Global authentication state managed by Zustand.
//   Zustand is a tiny state library — think of it like useState() but shared
//   across the whole app without needing React Context or Redux.
//
// HOW ZUSTAND WORKS (quick primer):
//   1. `create()` builds a store that holds state + actions together.
//   2. `set(...)` is the only way to update state — similar to setState().
//   3. Any component can call `useAuthStore()` to read state or call actions.
//   4. Components re-render ONLY when the slice of state they use changes.
//
// PERSISTENCE:
//   We use Zustand's `persist` middleware to automatically save auth state
//   to localStorage. This means the user stays logged in after a page refresh.
// ─────────────────────────────────────────────────────────────────────────────

import { create } from "zustand";
import { persist } from "zustand/middleware";

// `create` returns a hook (useAuthStore) that any component can call.
const useAuthStore = create(
  // `persist` wraps the store and syncs it to localStorage automatically.
  // The second argument `{ name: "auth-storage" }` is the localStorage key.
  persist(
    (set) => ({
      // ── STATE ──────────────────────────────────────────────────────────────

      user: null,          // Shape: { id, username, email, role, ... }

      token: null,         // JWT access token

      refreshToken: null,  // JWT refresh token

      isAuthenticated: false, // Simple boolean

      role: null,          // String: 'customer' | 'vendor' | 'admin'

      vendorStatus: null,  // String: 'pending' | 'approved' | 'rejected'
                           // Only relevant when role === 'vendor'
                           // A vendor with 'pending' status can't access
                           // the vendor dashboard yet


      // ── ACTIONS ────────────────────────────────────────────────────────────
      // Actions are just plain functions stored alongside the state.
      // They call `set()` to update state — Zustand handles re-renders.

      /**
       * login — called after a successful API login response.
       *
       * @param {Object} userData    - The user object from the backend
       * @param {string} token       - The JWT access token
       * @param {string} refreshToken - The JWT refresh token
       *
       * Example usage:
       *   const { login } = useAuthStore();
       *   login(responseData.user, responseData.token, responseData.refresh_token);
       */
      login: (userData, token, refreshToken) =>
        set({
          user:            userData,
          token:           token,
          refreshToken:    refreshToken,
          isAuthenticated: true,
          role:            userData.role,         // 'customer' | 'vendor' | 'admin'
          vendorStatus:    userData.vendor_status ?? null, // only set for vendors
        }),

      /**
       * logout — clears all auth state.
       * Called when: user clicks logout, or refresh token fails in axios.js
       */
      logout: () =>
        set({
          user:            null,
          token:           null,
          refreshToken:    null,
          isAuthenticated: false,
          role:            null,
          vendorStatus:    null,
        }),

      /**
       * updateUser — partially update the user object.
       * Used when the user edits their profile (name, email, etc.)
       *
       * @param {Object} userData - Partial user object to merge
       *
       * Example usage:
       *   updateUser({ username: "new_name" })
       */
      updateUser: (userData) =>
        set((state) => ({
          // Spread existing user, then overwrite only the changed fields
          user: { ...state.user, ...userData },
        })),


    }),

    // ── PERSIST CONFIG ────────────────────────────────────────────────────
    {
      name: "markethub-auth", // localStorage key — change this to clear all stored sessions
    }
  )
);

export default useAuthStore;
