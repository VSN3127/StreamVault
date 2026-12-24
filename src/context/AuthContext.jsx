
import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { clearApiCache } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);

  // Check current user session
  useEffect(() => {

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      });

    return () => subscription.unsubscribe();

  }, []);

  // Fetch user profile
  useEffect(() => {

    let active = true;

    setProfile(null);
    setProfileLoading(true);

    async function fetchProfile() {

      if (!user) {
        setProfileLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (error) throw error;

        if (active) setProfile(data);

      } catch (error) {
        console.error("Profile error:", error.message);
      } finally {
        if (active) setProfileLoading(false);
      }
    }

    fetchProfile();

    return () => {
      active = false;
    };

  }, [user]);

  // Signup
  async function signup(fullName, email, password) {

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName
        },
        emailRedirectTo: window.location.origin
      }
    });

    if (error) throw error;

    return data;
  }

  // Login
  async function login(email, password) {

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) throw error;

    return data;
  }

  // Logout
  async function logout() {

    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    clearApiCache();
  }

  // Forgot password
  async function forgotPassword(email) {

    const { error } =
      await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });

    if (error) throw error;
  }

  // Reset password
  async function resetPassword(password) {

    const { error } = await supabase.auth.updateUser({
      password
    });

    if (error) throw error;
  }

  const value = {
    user,
    profile,
    loading: loading || profileLoading,
    isAdmin: Boolean(user && profile?.id === user.id && profile?.role === "admin"),
    signup,
    login,
    logout,
    forgotPassword,
    resetPassword
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {

  return useContext(AuthContext);
}
