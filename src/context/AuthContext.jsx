import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { ROLES } from '@/lib/constants';
import { DEMO_PROFILES } from '@/lib/mockData';
import {
  getStoredAccounts,
  findAccountByEmail,
  validateAccountCredentials,
  registerAccount,
} from '@/lib/accountStore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const suppressListener = useRef(false);

  const signInDemo = useCallback((targetAccount) => {
    let p;
    let targetRole;
    if (typeof targetAccount === 'string') {
      targetRole = targetAccount;
      p = DEMO_PROFILES[targetRole] || DEMO_PROFILES[ROLES.SUPER_ADMIN];
    } else {
      p = {
        id: targetAccount.id,
        email: targetAccount.email,
        full_name: targetAccount.full_name,
        role: targetAccount.role,
        phone: targetAccount.phone || '',
      };
      targetRole = targetAccount.role;
    }

    const s = { user: { id: p.id, email: p.email } };
    setSession(s);
    setProfile(p);
    setIsDemo(true);
    localStorage.setItem('mca_demo_role', targetRole);
    localStorage.setItem('mca_demo_user_id', p.id);
    setLoading(false);
    return { user: s.user, profile: p, role: targetRole };
  }, []);

  const fetchProfile = useCallback(async (userId) => {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      console.error('Failed to load profile:', error.message);
      return null;
    }
    return data;
  }, []);

  /**
   * If the DB trigger didn't create the profile (e.g. user signed up before
   * running FULL_SETUP.sql), create it now using the data from auth.user.
   */
  const ensureProfile = useCallback(async (user, fallbackRole = ROLES.STUDENT) => {
    if (!isSupabaseConfigured || !user) return null;

    let p = await fetchProfile(user.id);
    if (p) return p;

    // Profile row missing — insert it now (trigger may have missed this user)
    const meta = user.user_metadata || {};
    const newProfile = {
      id: user.id,
      email: user.email,
      role: meta.role || fallbackRole,
      full_name: meta.full_name || meta.name || '',
      phone: meta.phone || '',
    };

    const { data: inserted, error } = await supabase
      .from('profiles')
      .upsert(newProfile)
      .select()
      .single();

    if (error) {
      console.error('Could not create profile row:', error.message);
      // Return a local profile so the app can still function
      return newProfile;
    }
    return inserted;
  }, [fetchProfile]);

  const refreshProfile = useCallback(async () => {
    if (isDemo) {
      const storedRole = localStorage.getItem('mca_demo_role') || ROLES.SUPER_ADMIN;
      const p = DEMO_PROFILES[storedRole] || DEMO_PROFILES[ROLES.SUPER_ADMIN];
      setProfile(p);
      return p;
    }
    if (!session?.user?.id) return null;
    const p = await fetchProfile(session.user.id);
    setProfile(p);
    return p;
  }, [session, fetchProfile, isDemo]);

  useEffect(() => {
    let mounted = true;
    const storedDemoRole = localStorage.getItem('mca_demo_role');

    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({ data: { session: s } }) => {
        if (!mounted) return;
        setSession(s);
        if (s?.user) {
          ensureProfile(s.user).then((p) => {
            if (!mounted) return;
            setProfile(p);
            setLoading(false);
          });
        } else {
          setLoading(false);
        }
      });

      const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
        if (!mounted || suppressListener.current) return;
        setSession(s);
        if (s?.user) {
          ensureProfile(s.user).then((p) => {
            if (!mounted) return;
            setProfile(p);
            setLoading(false);
          });
        } else {
          setProfile(null);
          setLoading(false);
        }
      });

      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    } else {
      if (storedDemoRole && DEMO_PROFILES[storedDemoRole]) {
        const p = DEMO_PROFILES[storedDemoRole];
        setSession({ user: { id: p.id, email: p.email } });
        setProfile(p);
        setIsDemo(true);
      }
      setLoading(false);
    }
  }, [ensureProfile]);

  const signIn = async (email, password) => {
    const trimmedEmail = (email || '').trim().toLowerCase();

    // Check predefined Admin credentials first
    if (trimmedEmail === 'admin@gmail.com') {
      if (password !== 'admin123') {
        throw new Error('Invalid email or password. Please try again.');
      }
      return signInDemo({
        id: 'demo-admin-id',
        email: 'admin@gmail.com',
        full_name: 'System Administrator',
        role: ROLES.SUPER_ADMIN,
      });
    }

    // Check account store for Admin/Teacher created credentials
    const acc = findAccountByEmail(trimmedEmail);

    if (acc) {
      if (acc.password !== password) {
        throw new Error('Incorrect password. Please verify the password provided by your Admin/Teacher.');
      }
      return signInDemo(acc);
    }

    // If Supabase is not configured and email not found in account store
    if (!isSupabaseConfigured) {
      throw new Error('Account not found. Login credentials must be created by an Administrator or Teacher.');
    }

    setLoading(true);
    suppressListener.current = true;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      let userProfile = null;
      if (data.user) {
        setSession(data.session);
        userProfile = await ensureProfile(data.user);
        setProfile(userProfile);
      }
      setLoading(false);
      return { ...data, profile: userProfile, role: userProfile?.role };
    } catch (err) {
      setLoading(false);
      throw err;
    } finally {
      suppressListener.current = false;
    }
  };

  const signUp = async ({ email, password, fullName, role, phone = '' }) => {
    if (!isSupabaseConfigured) {
      const existingDemo = Object.values(DEMO_PROFILES).find(
        (p) => p.email?.toLowerCase() === email.toLowerCase() || (phone && p.phone === phone)
      );
      if (existingDemo) {
        throw new Error('An account with this email address or phone number already exists.');
      }
      return signInDemo(role || ROLES.STUDENT);
    }

    setLoading(true);
    suppressListener.current = true;
    try {
      let assignedRole = role || ROLES.STUDENT;

      // Only one super_admin allowed
      if (assignedRole === 'super_admin') {
        const { count } = await supabase
          .from('profiles')
          .select('*', { count: 'exact', head: true })
          .eq('role', 'super_admin');
        if ((count ?? 0) > 0) {
          setLoading(false);
          throw new Error('A Super Admin account already exists. Contact the administrator.');
        }
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, role: assignedRole, phone: phone || '' },
        },
      });

      if (error) {
        if (error.message?.toLowerCase().includes('already registered')) {
          throw new Error('An account with this email address already exists. Please sign in.');
        }
        throw error;
      }

      let newProfile = null;
      if (data.user) {
        setSession(data.session);
        // Give the DB trigger time to run, then fetch or create profile
        await new Promise((r) => setTimeout(r, 800));
        newProfile = await ensureProfile(data.user, assignedRole);
        setProfile(newProfile);
      }

      setLoading(false);
      return { ...data, profile: newProfile, role: assignedRole };
    } catch (err) {
      setLoading(false);
      throw err;
    } finally {
      suppressListener.current = false;
    }
  };

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem('mca_demo_role');
    setSession(null);
    setProfile(null);
    setIsDemo(false);
  };

  const updateProfile = async (updates) => {
    if (isDemo) {
      const updated = { ...profile, ...updates };
      setProfile(updated);
      return updated;
    }
    if (!session?.user?.id) throw new Error('Not authenticated');
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.user.id)
      .select()
      .single();
    if (error) throw error;
    setProfile(data);
    return data;
  };

  const value = {
    session,
    profile,
    user: session?.user ?? null,
    loading,
    role: profile?.role ?? null,
    isAuthenticated: !!session,
    isDemo,
    signIn,
    signInDemo,
    signUp,
    signOut,
    updateProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { ROLES };
