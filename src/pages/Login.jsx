import { useEffect, useRef, useState } from 'react';
import { KeyboardArrowDown, ArrowBack } from '@mui/icons-material';
import { authApi } from '../services/api';
import { toMarathiDigits } from '../utils/marathi';
import departmentLogo from '../../logo.jpg';

const DEFAULT_REGIONS = [
  {
    id: 'nashik',
    officeName: 'आदिवासी विकास आयुक्तालय, महाराष्ट्र राज्य',
    regionName: 'नाशिक',
    activeYear: 2026,
    years: [2026],
  },
];

const DEFAULT_USERS = [
  { username: 'inward', role: 'INWARD', displayName: 'आवक विभाग (Inward)', karyasan: null },
  { username: 'outward', role: 'OUTWARD', displayName: 'जावक विभाग (Outward)', karyasan: null },
  { username: 'karyasan1', role: 'KARYASAN', displayName: 'कार्यासन क्र. १', karyasan: 'कार्यासन क्र. १' },
  { username: 'karyasan2', role: 'KARYASAN', displayName: 'कार्यासन क्र. २', karyasan: 'कार्यासन क्र. २' },
  { username: 'karyasan3', role: 'KARYASAN', displayName: 'कार्यासन क्र. ३', karyasan: 'कार्यासन क्र. ३' },
  { username: 'karyasan4', role: 'KARYASAN', displayName: 'कार्यासन क्र. ४', karyasan: 'कार्यासन क्र. ४' },
  { username: 'karyasan5', role: 'KARYASAN', displayName: 'कार्यासन क्र. ५', karyasan: 'कार्यासन क्र. ५' },
  { username: 'karyasan6', role: 'KARYASAN', displayName: 'कार्यासन क्र. ६', karyasan: 'कार्यासन क्र. ६' },
  { username: 'karyasan7', role: 'KARYASAN', displayName: 'कार्यासन क्र. ७', karyasan: 'कार्यासन क्र. ७' },
  { username: 'karyasan8', role: 'KARYASAN', displayName: 'कार्यासन क्र. ८', karyasan: 'कार्यासन क्र. ८' },
  { username: 'karyasan9', role: 'KARYASAN', displayName: 'कार्यासन क्र. ९', karyasan: 'कार्यासन क्र. ९' },
  { username: 'karyasan10', role: 'KARYASAN', displayName: 'कार्यासन क्र. १०', karyasan: 'कार्यासन क्र. १०' },
  { username: 'karyasan11', role: 'KARYASAN', displayName: 'कार्यासन क्र. ११', karyasan: 'कार्यासन क्र. ११' },
  { username: 'karyasan12', role: 'KARYASAN', displayName: 'कार्यासन क्र. १२', karyasan: 'कार्यासन क्र. १२' },
  { username: 'karyasan13', role: 'KARYASAN', displayName: 'कार्यासन क्र. १३', karyasan: 'कार्यासन क्र. १३' },
  { username: 'karyasan14', role: 'KARYASAN', displayName: 'कार्यासन क्र. १४', karyasan: 'कार्यासन क्र. १४' },
  { username: 'karyasan15', role: 'KARYASAN', displayName: 'कार्यासन क्र. १५', karyasan: 'कार्यासन क्र. १५' },
];

const SUB_KARYASAN_NUMBERS = Array.from({ length: 15 }, (_, i) => i + 1);

function WarliArtwork() {
  const ringCount = 24;
  const dancers = Array.from({ length: ringCount }, (_, i) => {
    const angle = (i / ringCount) * Math.PI * 2;
    const x = 200 + Math.cos(angle) * 92;
    const y = 200 + Math.sin(angle) * 92;
    const deg = (angle * 180) / Math.PI + 90;
    return (
      <g key={i} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
        <circle cx="0" cy="-9" r="3" fill="#fff" />
        <polygon points="0,-5 -4,3 4,3" fill="#fff" />
        <polygon points="0,3 -4,10 4,10" fill="#fff" />
        <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#fff" strokeWidth="1.6" />
      </g>
    );
  });

  const innerCount = 12;
  const innerDancers = Array.from({ length: innerCount }, (_, i) => {
    const angle = (i / innerCount) * Math.PI * 2 + 0.12;
    const x = 200 + Math.cos(angle) * 52;
    const y = 200 + Math.sin(angle) * 52;
    const deg = (angle * 180) / Math.PI + 90;
    return (
      <g key={i} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`}>
        <circle cx="0" cy="-7" r="2.5" fill="#fff" />
        <polygon points="0,-4 -3.2,2 3.2,2" fill="#fff" />
        <polygon points="0,2 -3.2,8 3.2,8" fill="#fff" />
        <line x1="-6.5" y1="-1" x2="6.5" y2="-1" stroke="#fff" strokeWidth="1.4" />
      </g>
    );
  });

  return (
    <div className="warli-frame" aria-hidden="true">
      <svg viewBox="0 0 400 380" className="warli-svg">
        {/* Outer Warli triangular border */}
        <rect x="8" y="8" width="384" height="364" fill="none" stroke="#fff" strokeWidth="2.5" />
        <rect x="18" y="18" width="364" height="344" fill="none" stroke="#fff" strokeWidth="1.5" />

        {/* Sun */}
        <g transform="translate(64, 62)">
          <circle cx="0" cy="0" r="14" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="0" cy="0" r="7" fill="#fff" />
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="0"
              y1="-17"
              x2="0"
              y2="-24"
              stroke="#fff"
              strokeWidth="2"
              transform={`rotate(${i * 30})`}
            />
          ))}
        </g>

        {/* Mountains */}
        <polygon points="150,82 200,32 250,82" fill="none" stroke="#fff" strokeWidth="2" />
        <polygon points="120,82 158,46 196,82" fill="none" stroke="#fff" strokeWidth="1.8" />
        <polygon points="204,82 242,46 280,82" fill="none" stroke="#fff" strokeWidth="1.8" />
        <line x1="168" y1="64" x2="232" y2="64" stroke="#fff" strokeWidth="1.2" />

        {/* Moon */}
        <path d="M336,42 A18,18 0 1,0 336,78 A13,13 0 1,1 336,42 Z" fill="#fff" />

        {/* Birds */}
        <path d="M98,48 Q104,42 108,48 Q112,42 118,48" fill="none" stroke="#fff" strokeWidth="1.6" />
        <path d="M108,64 Q113,59 116,64 Q119,59 124,64" fill="none" stroke="#fff" strokeWidth="1.4" />
        <path d="M278,52 Q284,46 288,52 Q292,46 298,52" fill="none" stroke="#fff" strokeWidth="1.6" />

        {/* Tarpa Dance Rings */}
        {dancers}
        {innerDancers}

        {/* Center Tarpa Player */}
        <g transform="translate(200, 200)">
          <circle cx="0" cy="-14" r="5" fill="#fff" />
          <polygon points="0,-8 -7,5 7,5" fill="#fff" />
          <polygon points="0,5 -7,17 7,17" fill="#fff" />
          <line x1="-10" y1="-2" x2="10" y2="-2" stroke="#fff" strokeWidth="2.2" />
          <path d="M8,-3 Q24,-10 26,10 L18,16 Q16,2 8,-1" fill="#fff" />
        </g>

        {/* Bottom huts & trees */}
        <g transform="translate(52, 316)">
          <line x1="0" y1="30" x2="0" y2="-24" stroke="#fff" strokeWidth="2.5" />
          <line x1="0" y1="-4" x2="-18" y2="-22" stroke="#fff" strokeWidth="1.8" />
          <line x1="0" y1="-8" x2="18" y2="-24" stroke="#fff" strokeWidth="1.8" />
          <line x1="0" y1="-16" x2="-12" y2="-32" stroke="#fff" strokeWidth="1.5" />
          <line x1="0" y1="-16" x2="12" y2="-32" stroke="#fff" strokeWidth="1.5" />
        </g>

        <g transform="translate(285, 344)">
          <polygon points="-28,-22 0,-46 28,-22" fill="none" stroke="#fff" strokeWidth="2" />
          <rect x="-24" y="-22" width="48" height="22" fill="none" stroke="#fff" strokeWidth="2" />
          <line x1="-24" y1="-22" x2="24" y2="0" stroke="#fff" strokeWidth="1.2" />
          <line x1="24" y1="-22" x2="-24" y2="0" stroke="#fff" strokeWidth="1.2" />
          <rect x="-6" y="-12" width="12" height="12" fill="#fff" />
        </g>
        <g transform="translate(342, 344)">
          <polygon points="-24,-18 0,-38 24,-18" fill="none" stroke="#fff" strokeWidth="2" />
          <rect x="-20" y="-18" width="40" height="18" fill="none" stroke="#fff" strokeWidth="2" />
          <rect x="-5" y="-10" width="10" height="10" fill="#fff" />
        </g>

        {/* Ground line */}
        <line x1="24" y1="346" x2="376" y2="346" stroke="#fff" strokeWidth="2" />
      </svg>
    </div>
  );
}

export default function Login({ onLoginSuccess, adminOnly = false }) {
  const [regions, setRegions] = useState(DEFAULT_REGIONS);
  const [selectedRegionId, setSelectedRegionId] = useState(DEFAULT_REGIONS[0].id);
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [users, setUsers] = useState(DEFAULT_USERS);
  const [selectedUser, setSelectedUser] = useState('inward');
  const [subKaryasan, setSubKaryasan] = useState('');
  const [username, setUsername] = useState(adminOnly ? 'superadmin' : 'inward');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const regionMenuRef = useRef(null);

  const isAdminMode = adminOnly;
  const currentRegion = regions.find((r) => r.id === selectedRegionId) || regions[0];
  const selectedUserObj = users.find((u) => u.username === selectedUser);
  const isKaryasanSelected = !isAdminMode && selectedUserObj?.role === 'KARYASAN';

  useEffect(() => {
    function handleOutsideClick(event) {
      if (regionMenuRef.current && !regionMenuRef.current.contains(event.target)) {
        setRegionMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    authApi
      .regions()
      .then((list) => {
        if (Array.isArray(list) && list.length) {
          setRegions(list);
          setSelectedRegionId(list[0].id);
        }
      })
      .catch(() => {
        // Keep default region fallback when backend isn't reachable yet
      });
  }, []);

  useEffect(() => {
    authApi
      .users(selectedRegionId)
      .then((list) => {
        if (Array.isArray(list) && list.length) {
          const officeUsers = list.filter((u) => u.role !== 'SUPER_ADMIN');
          setUsers(officeUsers);
          if (!isAdminMode && officeUsers.length) {
            const preferred =
              officeUsers.find((u) => u.role === 'INWARD') || officeUsers[0];
            setSelectedUser(preferred.username);
            setUsername(preferred.username);
          }
        }
      })
      .catch(() => {
        // Keep default user list when backend isn't reachable yet
      });
  }, [selectedRegionId, isAdminMode]);

  function handleSelectUser(event) {
    const nextUsername = event.target.value;
    setSelectedUser(nextUsername);
    setUsername(nextUsername);
    setSubKaryasan('');
    setError('');
  }

  function handleSwitchRegion(regionId) {
    setSelectedRegionId(regionId);
    setRegionMenuOpen(false);
    setSubKaryasan('');
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await authApi.login(
        username.trim(),
        password,
        selectedRegionId,
        isKaryasanSelected ? subKaryasan : '',
      );
      onLoginSuccess(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'लॉगिन अयशस्वी झाले.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-shell">
      <header className="login-topbar">
        <div className="login-brand">
          <img src={departmentLogo} alt={currentRegion.officeName} className="login-logo" />
          <div className="login-brand-info" ref={regionMenuRef}>
            <strong>{currentRegion.officeName}</strong>
            <button
              type="button"
              className="login-region-trigger"
              onClick={() => setRegionMenuOpen((prev) => !prev)}
              aria-expanded={regionMenuOpen}
              aria-haspopup="listbox"
              title="क्षेत्र / कार्यालय बदला"
            >
              <span>
                {currentRegion.regionName} · वर्ष {toMarathiDigits(currentRegion.activeYear)}
              </span>
              <KeyboardArrowDown
                fontSize="small"
                className={`region-chevron ${regionMenuOpen ? 'open' : ''}`}
              />
            </button>

            {regionMenuOpen && (
              <div className="login-region-dropdown" role="listbox" aria-label="क्षेत्र / कार्यालय निवडा">
                {regions.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="option"
                    aria-selected={r.id === selectedRegionId}
                    className={`login-region-option ${r.id === selectedRegionId ? 'active' : ''}`}
                    onClick={() => handleSwitchRegion(r.id)}
                  >
                    <b>{r.regionName}</b>
                    <small>
                      {r.officeName} · वर्ष {toMarathiDigits(r.activeYear)}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>
      <div className="login-red-bar" />

      <main className="login-body">
        <section className="login-art-panel">
          <WarliArtwork />
          <div className="login-art-caption">
            <h1>कार्यालयीन पत्रव्यवहार प्रणाली</h1>
            <p>पारदर्शक, सुलभ आणि गतिमान सेवा</p>
          </div>
        </section>

        <section className="login-form-panel">
          <div className="login-card">
            <h2>{isAdminMode ? 'सुपर अॅडमिन लॉगिन' : 'लॉगिन करा'}</h2>
            <p className="login-subtitle">
              {isAdminMode
                ? 'प्रशासन पॅनेलसाठी सुपर अॅडमिन आयडी आणि पासवर्ड वापरा.'
                : 'पुढे जाण्यासाठी आपला वापरकर्ता निवडा आणि नोंदणीकृत पासवर्ड वापरा.'}
            </p>

            <form onSubmit={handleSubmit}>
              {!isAdminMode && (
                <div className="login-user-year-row">
                  <label className="login-field">
                    वापरकर्ता निवडा
                    <select value={selectedUser} onChange={handleSelectUser}>
                      {users.map((u) => (
                        <option key={u.username} value={u.username}>
                          {u.displayName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="login-field login-year-field">
                    वर्ष
                    <input
                      type="text"
                      readOnly
                      className="readonly-field"
                      value={toMarathiDigits(currentRegion.activeYear)}
                      aria-readonly="true"
                    />
                  </label>
                </div>
              )}

              {isKaryasanSelected && selectedUserObj?.karyasan && (
                <label className="login-field">
                  उप-कार्यासन निवडा
                  <select value={subKaryasan} onChange={(e) => setSubKaryasan(e.target.value)}>
                    <option value="">सर्व उप-कार्यासने (प्रमुख)</option>
                    {SUB_KARYASAN_NUMBERS.map((num) => {
                      const label = `${selectedUserObj.karyasan} (${toMarathiDigits(num)})`;
                      return (
                        <option key={num} value={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </label>
              )}

              <label className="login-field">
                वापरकर्ता आयडी
                <input
                  type="text"
                  name="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (!isAdminMode) {
                      const matched = users.find(
                        (u) => u.username === e.target.value.trim().toLowerCase(),
                      );
                      if (matched) setSelectedUser(matched.username);
                    }
                  }}
                  required
                  autoComplete="username"
                  placeholder={isAdminMode ? 'superadmin' : 'उदा. inward, outward, karyasan1'}
                />
              </label>

              <label className="login-field">
                पासवर्ड
                <div className="login-password-row">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="पासवर्ड लिहा"
                  />
                  <button
                    type="button"
                    className="login-toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? 'लपवा' : 'दाखवा'}
                  </button>
                </div>
              </label>

              {error && <div className="form-message error login-error" role="alert">{error}</div>}

              <button type="submit" className="login-submit-btn" disabled={submitting}>
                {submitting ? 'तपासत आहे…' : 'लॉगिन'}
              </button>

              <div className="login-help-note">
                <span>आपला पासवर्ड कोणालाही सांगू नका.</span>
                {isAdminMode && (
                  <a className="login-admin-link" href="/">
                    <ArrowBack fontSize="inherit" /> कार्यालयीन लॉगिनवर परत जा
                  </a>
                )}
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="login-footer">
        <span>© {currentRegion.officeName}, {currentRegion.regionName}</span>
        <div className="login-footer-links">
          <span>मदत</span>
          <span>गोपनीयता धोरण</span>
          <span>D-soft Technology</span>
        </div>
      </footer>
    </div>
  );
}
