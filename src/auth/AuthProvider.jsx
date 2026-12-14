import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { AuthContext } from './AuthContext.js';

const PROFILE_COLUMNS =
  'id, full_name, email, phone, address, role, farm_name, farm_location, is_active';

// Reads the logged-in user's OWN profile row. Row Level Security only allows own-row reads
// (admins can read all), so this can never return somebody else's profile to a normal user.
async function fetchProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return { profile: null, error: `Could not load your profile. ${error.message}` };
  }
  if (!data) {
    return { profile: null, error: 'No profile was found for this account.' };
  }
  return { profile: data, error: '' };
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // If Supabase is not configured there is nothing to wait for.
  const [sessionReady, setSessionReady] = useState(!supabase);
  const [profileState, setProfileState] = useState({ userId: null, profile: null, error: '' });

  const userId = session && session.user ? session.user.id : null;

  // 1) Track the Supabase session (login, logout, token refresh, page reload).
  useEffect(() => {
    if (!supabase) {
      return undefined;
    }
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setSessionReady(true);
      }
    });

    // Keep this callback tiny: only store the session. Calling the database from here can freeze supabase-js.
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (active) {
        setSession(newSession);
        setSessionReady(true);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // 2) Whenever the logged-in user changes, load that user's profile (role, active flag, farm).
  useEffect(() => {
    if (!supabase || !userId) {
      return undefined;
    }
    let active = true;

    fetchProfile(userId).then((result) => {
      if (active) {
        setProfileState({ userId, profile: result.profile, error: result.error });
      }
    });

    return () => {
      active = false;
    };
  }, [userId]);

  const refreshProfile = useCallback(async () => {
    if (!supabase || !userId) {
      return;
    }
    const result = await fetchProfile(userId);
    setProfileState({ userId, profile: result.profile, error: result.error });
  }, [userId]);

  const signIn = useCallback(
    (email, password) => supabase.auth.signInWithPassword({ email: email.trim(), password }),
    [],
  );
  const signInWithGoogle = useCallback(() => {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/login`,
    },
  });
}, []);

// FACEBOOK SIGN-IN
const signInWithFacebook = useCallback(() => {
  return supabase.auth.signInWithOAuth({
    provider: 'facebook',
    options: {
      redirectTo: `${window.location.origin}/login?facebook_confirmation=1`,
    },
  });
}, []);

  // The signup trigger in the database reads these values. It only accepts "farmer" or "customer";
  // anything else (including "admin") becomes "customer" on the server.
  const signUp = useCallback((values) => {
    const metadata = { full_name: values.fullName.trim(), role: values.role };
    if (values.phone.trim()) {
      metadata.phone = values.phone.trim();
    }
    if (values.role === 'farmer') {
      metadata.farm_name = values.farmName.trim();
      metadata.farm_location = values.farmLocation.trim();
    }
    return supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: { data: metadata },
    });
  }, []);

  const signOut = useCallback(() => supabase.auth.signOut(), []);

  const profileReady = !userId || profileState.userId === userId;
  const profile = userId && profileState.userId === userId ? profileState.profile : null;
  const profileError = userId && profileState.userId === userId ? profileState.error : '';

  const value = useMemo(
  () => ({
    session,
    profile,
    profileError,
    loading: !sessionReady || !profileReady,
    signIn,
    signInWithGoogle,
    signInWithFacebook,
    signUp,
    signOut,
    refreshProfile,
  }),
  [
    session,
    profile,
    profileError,
    sessionReady,
    profileReady,
    signIn,
    signInWithGoogle,
    signInWithFacebook,
    signUp,
    signOut,
    refreshProfile,
  ],
);

return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}