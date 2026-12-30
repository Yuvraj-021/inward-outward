import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActive, setSelectedLetterId } from '../features/uiSlice';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import Dashboard from '../pages/Dashboard';
import Register from '../pages/Register';
import Karyasan from '../pages/Karyasan';
import Reports from '../pages/Reports';
import SuperAdmin from '../pages/SuperAdmin';
import Login from '../pages/Login';
import {
  authApi,
  clearStoredAuth,
  correspondenceApi,
  getStoredAuth,
  saveStoredAuth,
} from '../services/api';
import { toMarathiDigits } from '../utils/marathi';

function isTabAllowed(role, tab) {
  if (role === 'SUPER_ADMIN') {
    return true;
  }
  if (tab === 'admin') {
    return false;
  }
  if (role === 'KARYASAN') {
    return tab !== 'inward' && tab !== 'outward';
  }
  if (role === 'INWARD') {
    return tab !== 'outward' && tab !== 'karyasan';
  }
  if (role === 'OUTWARD') {
    return tab !== 'inward' && tab !== 'karyasan';
  }
  return true;
}

export default function App() {
  const active = useSelector((s) => s.ui.active);
  const dispatch = useDispatch();
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [verifying, setVerifying] = useState(() => Boolean(getStoredAuth()));
  const [remindersDueCount, setRemindersDueCount] = useState(0);

  const user = auth?.user || null;

  const refreshRemindersCount = useCallback(async () => {
    if (!getStoredAuth()) {
      setRemindersDueCount(0);
      return;
    }
    try {
      const list = await correspondenceApi.reminders();
      const due = Array.isArray(list)
        ? list.filter((r) => r.urgency === 'TODAY' || r.urgency === 'OVERDUE').length
        : 0;
      setRemindersDueCount(due);
    } catch {
      setRemindersDueCount(0);
    }
  }, []);

  useEffect(() => {
    if (!auth?.token) {
      setVerifying(false);
      return;
    }
    authApi
      .me()
      .then((freshUser) => {
        const next = { token: auth.token, user: freshUser };
        saveStoredAuth(next);
        setAuth(next);
        if (!isTabAllowed(freshUser.role, active)) {
          dispatch(setActive('dashboard'));
        }
      })
      .catch(() => {
        clearStoredAuth();
        setAuth(null);
      })
      .finally(() => setVerifying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user) {
      document.title = `${user.officeName} · ${user.regionName} (${toMarathiDigits(user.activeYear)})`;
      refreshRemindersCount();
    } else {
      document.title = 'कार्यालयीन पत्रव्यवहार प्रणाली';
    }
  }, [user, active, refreshRemindersCount]);

  useEffect(() => {
    const handler = (event) => {
      const target = event.detail;
      if (!user || isTabAllowed(user.role, target)) {
        dispatch(setActive(target));
      }
    };
    window.addEventListener('navigate', handler);
    return () => window.removeEventListener('navigate', handler);
  }, [dispatch, user]);

  function handleLoginSuccess(loginResponse) {
    saveStoredAuth(loginResponse);
    setAuth(loginResponse);
    dispatch(setSelectedLetterId(null));
    dispatch(setActive(loginResponse.user?.role === 'SUPER_ADMIN' ? 'admin' : 'dashboard'));
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if server restarted
    }
    clearStoredAuth();
    setAuth(null);
    setRemindersDueCount(0);
    dispatch(setSelectedLetterId(null));
    dispatch(setActive('dashboard'));
  }

  if (verifying) {
    return (
      <div className="login-loading">
        <span>प्रणाली सुरू होत आहे…</span>
      </div>
    );
  }

  if (!user) {
    const path = window.location.pathname.replace(/\/+$/, '');
    const isAdminRoute =
      path === '/superadmin' ||
      path === '/admin-login' ||
      path === '/superadmin/admin-login';
    return <Login onLoginSuccess={handleLoginSuccess} adminOnly={isAdminRoute} />;
  }

  const effectiveTab = isTabAllowed(user.role, active) ? active : 'dashboard';

  const karyasanLabel = toMarathiDigits(user.subKaryasan || user.karyasan || 'कार्यासन');
  const titles = {
    dashboard: user.role === 'KARYASAN' ? `${karyasanLabel} आढावा` : 'कार्यालयीन आढावा',
    admin: 'सुपर अॅडमिन पॅनेल',
    inward: 'आवक नोंदवही',
    karyasan: `${karyasanLabel} रजिस्टर`,
    outward: 'जावक नोंदवही',
    pending: 'प्रलंबित यादी',
    reminders: 'स्मरणपत्र यादी',
    reports: 'अहवाल',
    settings: 'सेटिंग्ज',
  };

  return (
    <div className="shell">
      <Sidebar user={user} onLogout={handleLogout} remindersDueCount={remindersDueCount} />
      <main className="main">
        <Header user={user} remindersDueCount={remindersDueCount} />
        <div className="page">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {user.officeName} · {user.regionName} · वर्ष {toMarathiDigits(user.activeYear)}
              </div>
              <h1>{titles[effectiveTab] || 'कार्यालयीन आढावा'}</h1>
              <p>पत्रांची नोंद, कार्यवाही आणि प्रगती एकाच ठिकाणी व्यवस्थापित करा.</p>
            </div>
            <div className="date-pill">● प्रणाली कार्यरत</div>
          </div>

          {effectiveTab === 'dashboard' ? (
            <Dashboard user={user} onRemindersChange={refreshRemindersCount} />
          ) : effectiveTab === 'admin' ? (
            <SuperAdmin user={user} />
          ) : effectiveTab === 'inward' || effectiveTab === 'outward' ? (
            <Register type={effectiveTab} />
          ) : effectiveTab === 'karyasan' ? (
            <Karyasan user={user} onRemindersChange={refreshRemindersCount} />
          ) : effectiveTab === 'reports' ||
            effectiveTab === 'pending' ||
            effectiveTab === 'reminders' ? (
            <Reports mode={effectiveTab} user={user} />
          ) : (
            <div className="panel">सेटिंग्ज लवकरच उपलब्ध होतील.</div>
          )}
        </div>

        <footer className="site-footer">
          <div className="footer-left">
            <strong>D-soft Technology</strong>
            <span className="footer-divider">•</span>
            <span className="footer-copyright-inline">
              Copyright © {user.activeYear} D-soft Technology. All rights reserved.
            </span>
          </div>
          <div className="footer-contact">
            <a href="tel:8888668502">8888668502</a>
            <span>/</span>
            <a href="tel:7020208078">7020208078</a>
            <span className="footer-divider">•</span>
            <a href="mailto:Dsofttechnology@gmail.com">Dsofttechnology@gmail.com</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
