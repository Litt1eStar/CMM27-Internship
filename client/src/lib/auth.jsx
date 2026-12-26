import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import { api } from './api';
import { errorText } from './errors';
import { saveProfile, savedProfile } from './savedProfile';
import { endsSession, isAuthOutage } from './session';
import { clearData, openSavedData } from './useData';

// Advisors share one account: signing out must not sign the others out too, which is Supabase's default.
const THIS_DEVICE = { scope: 'local' };

export const AuthContext = createContext(null);

/**
 * state: loading | signedOut | offline | needsLink | ready
 * error: { code, message, email } from the last failed sign-in (e.g. wrong domain)
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState('loading');
  const [me, setMe] = useState(null);
  const [error, setError] = useState(null);
  const loadedFor = useRef(null); // auth user whose profile is on screen
  const loadedProfile = useRef(null); // and that profile's ID: an advisor can unlink an account, which then links another one
  const current = useRef(null); // auth user signed in now, to drop answers that arrive after they left
  const checked = useRef(false); // the API has confirmed that profile
  const started = useRef(false);

  const loadMe = useCallback(async ({ session, error: sessionError }) => {
    const reset = (next) => {
      loadedFor.current = null;
      loadedProfile.current = null;
      checked.current = false;
      clearData();
      setMe(null);
      setState(next);
    };
    if (!session) {
      if (isAuthOutage(sessionError)) setState((s) => (s === 'ready' || s === 'needsLink' ? s : 'offline'));
      else {
        current.current = null;
        clearData(); // first, so nothing is saved again
        saveProfile(null);
        reset('signedOut');
      }
      return;
    }
    const userId = session.user.id;
    current.current = userId;
    const saved = !started.current && savedProfile(userId);
    started.current = true;
    if (saved) {
      loadedFor.current = userId;
      loadedProfile.current = saved.profile.id;
      if (saved.profile.role === 'STUDENT') openSavedData(userId);
      setMe(saved);
      setState('ready');
    }
    try {
      const data = await api.me();
      if (current.current !== userId) return;
      const profileId = data.profile?.id ?? null;
      if (loadedFor.current !== userId || loadedProfile.current !== profileId) clearData();
      loadedFor.current = userId;
      loadedProfile.current = profileId;
      checked.current = true;
      saveProfile(userId, data);
      if (data.profile?.role === 'STUDENT') openSavedData(userId);
      setMe(data);
      setError(null);
      setState(data.needsLink ? 'needsLink' : 'ready');
    } catch (err) {
      if (current.current !== userId) return;
      if (endsSession(err)) {
        setError({ code: err.code, message: errorText(err), email: session.user?.email ?? null });
        clearData();
        saveProfile(null);
        await supabase.auth.signOut(THIS_DEVICE);
        reset('signedOut');
      } else if (!checked.current || loadedFor.current !== userId) {
        reset('offline');
      }
      // Otherwise this was a background refresh: keep showing the page.
    }
  }, []);

  const refresh = useCallback(async () => {
    const { data, error: sessionError } = await supabase.auth.getSession();
    await loadMe({ session: data.session, error: sessionError });
  }, [loadMe]);

  useEffect(() => {
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Supabase holds a lock while this runs, and loadMe needs the session: do it afterwards.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => loadMe({ session }), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadMe, refresh]);

  // Offline with an expired token, Supabase can't sign out: true means it failed and the user should be told.
  const signOut = useCallback(async () => Boolean((await supabase.auth.signOut(THIS_DEVICE)).error), []);

  return (
    <AuthContext.Provider value={{ state, me, profile: me?.profile, error, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
