import { useCallback, useEffect, useState } from 'react';
import {
  AddBusiness,
  CalendarMonth,
  Key,
  PictureAsPdf,
  Print,
  Assessment,
  Visibility,
  VisibilityOff,
  CheckCircle,
} from '@mui/icons-material';
import { adminApi } from '../services/api';
import IndicInput from '../components/IndicInput';
import { formatMarathiDate, toMarathiDigits } from '../utils/marathi';

const ROLE_LABEL = {
  SUPER_ADMIN: 'सुपर अॅडमिन',
  INWARD: 'आवक विभाग',
  OUTWARD: 'जावक विभाग',
  KARYASAN: 'कार्यासन प्रमुख',
};

const STATUS_LABEL = {
  PENDING: 'प्रलंबित',
  APPROVED: 'निकाली',
  REJECTED: 'नामंजूर',
  RETURNED: 'परत पाठविले',
  DISPATCHED: 'जावक पूर्ण',
};

const MONTHS = [
  'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
  'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर',
];

export default function SuperAdmin() {
  const [tab, setTab] = useState('summary');
  const [summary, setSummary] = useState(null);
  const [regions, setRegions] = useState([]);
  const [users, setUsers] = useState([]);
  const [showPasswords, setShowPasswords] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState('info');

  const [regionForm, setRegionForm] = useState({
    officeName: '',
    regionName: '',
    year: 2026,
  });

  const [yearForm, setYearForm] = useState({
    regionId: '',
    year: 2027,
    setActive: true,
  });

  const [userForm, setUserForm] = useState({
    username: '',
    password: '',
    role: 'INWARD',
    displayName: '',
    karyasan: '',
    regionId: '',
  });

  const [backupFilters, setBackupFilters] = useState({
    period: 'MONTHLY',
    regionId: '',
    year: 2026,
    month: new Date().getMonth() + 1,
  });
  const [backupData, setBackupData] = useState(null);
  const [backupLoading, setBackupLoading] = useState(false);

  const showStatus = useCallback((text, kind = 'info') => {
    setMsg(text);
    setMsgKind(kind);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [sumRes, regRes, usrRes] = await Promise.all([
        adminApi.summary(),
        adminApi.regions(),
        adminApi.users(),
      ]);
      setSummary(sumRes);
      setRegions(Array.isArray(regRes) ? regRes : []);
      setUsers(Array.isArray(usrRes) ? usrRes : []);
      if (Array.isArray(regRes) && regRes.length) {
        const firstId = regRes[0].id;
        setYearForm((cur) => ({ ...cur, regionId: cur.regionId || firstId }));
        setUserForm((cur) => ({ ...cur, regionId: cur.regionId || firstId }));
        setBackupFilters((cur) => ({
          ...cur,
          regionId: cur.regionId || firstId,
          year: cur.year || regRes[0].activeYear,
        }));
      }
    } catch (err) {
      showStatus(`सुपर अॅडमिन माहिती लोड झाली नाही: ${err.message}`, 'error');
    }
  }, [showStatus]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  async function handleCreateRegion(e) {
    e.preventDefault();
    try {
      const created = await adminApi.createRegion({
        officeName: regionForm.officeName.trim(),
        regionName: regionForm.regionName.trim(),
        year: Number(regionForm.year) || 2026,
      });
      setRegionForm({ officeName: '', regionName: '', year: 2026 });
      showStatus(
        `नवीन क्षेत्र तयार झाले: ${created.regionName} (${created.officeName}) — वर्ष ${toMarathiDigits(created.activeYear)}.`,
        'success',
      );
      await refreshAll();
    } catch (err) {
      showStatus(`क्षेत्र तयार करता आले नाही: ${err.message}`, 'error');
    }
  }

  async function handleCreateYear(e) {
    e.preventDefault();
    try {
      const updated = await adminApi.createYear({
        regionId: yearForm.regionId,
        year: Number(yearForm.year),
        setActive: yearForm.setActive,
      });
      showStatus(
        `${updated.regionName} साठी वर्ष ${toMarathiDigits(yearForm.year)} तयार केले. सक्रिय वर्ष: ${toMarathiDigits(updated.activeYear)}.`,
        'success',
      );
      await refreshAll();
    } catch (err) {
      showStatus(`वर्ष तयार करता आले नाही: ${err.message}`, 'error');
    }
  }

  async function handleActivateYear(regionId, year) {
    try {
      const updated = await adminApi.activateYear(regionId, year);
      showStatus(
        `${updated.regionName} साठी सक्रिय वर्ष आता ${toMarathiDigits(year)} आहे.`,
        'success',
      );
      await refreshAll();
    } catch (err) {
      showStatus(`वर्ष सक्रिय करता आले नाही: ${err.message}`, 'error');
    }
  }

  async function handleSaveUser(e) {
    e.preventDefault();
    try {
      const saved = await adminApi.upsertUser({
        username: userForm.username.trim(),
        password: userForm.password,
        role: userForm.role,
        displayName: userForm.displayName.trim(),
        karyasan: userForm.role === 'KARYASAN' ? userForm.karyasan.trim() : null,
        regionId: userForm.regionId,
      });
      setUserForm((cur) => ({
        ...cur,
        username: '',
        password: '',
        displayName: '',
        karyasan: '',
      }));
      showStatus(`वापरकर्ता जतन झाला: ${saved.username}`, 'success');
      await refreshAll();
    } catch (err) {
      showStatus(`वापरकर्ता जतन करता आला नाही: ${err.message}`, 'error');
    }
  }

  async function handleLoadBackup(e) {
    if (e) e.preventDefault();
    setBackupLoading(true);
    try {
      const data = await adminApi.backup(backupFilters);
      setBackupData(data);
      showStatus('बॅकअप अहवाल तयार आहे. PDF जतन करण्यासाठी "PDF जतन करा / छापा" क्लिक करा.', 'success');
    } catch (err) {
      setBackupData(null);
      showStatus(`बॅकअप तयार करता आला नाही: ${err.message}`, 'error');
    } finally {
      setBackupLoading(false);
    }
  }

  function regionLabelById(regionId) {
    const found = regions.find((r) => r.id === regionId);
    return found ? `${found.regionName} — ${found.officeName}` : regionId;
  }

  return (
    <div className="admin-shell">
      <div className="admin-tabs no-print">
        <button
          type="button"
          className={`btn ${tab === 'summary' ? 'primary' : 'secondary'}`}
          onClick={() => setTab('summary')}
        >
          <Assessment fontSize="small" /> सर्वसमावेशक सारांश
        </button>
        <button
          type="button"
          className={`btn ${tab === 'regions' ? 'primary' : 'secondary'}`}
          onClick={() => setTab('regions')}
        >
          <AddBusiness fontSize="small" /> क्षेत्र व वर्ष व्यवस्थापन
        </button>
        <button
          type="button"
          className={`btn ${tab === 'users' ? 'primary' : 'secondary'}`}
          onClick={() => setTab('users')}
        >
          <Key fontSize="small" /> वापरकर्ता यादी व पासवर्ड
        </button>
        <button
          type="button"
          className={`btn ${tab === 'backup' ? 'primary' : 'secondary'}`}
          onClick={() => setTab('backup')}
        >
          <PictureAsPdf fontSize="small" /> बॅकअप अहवाल (PDF)
        </button>
      </div>

      {msg && (
        <div className={`form-message ${msgKind} no-print`} role="status">
          {msg}
        </div>
      )}

      {tab === 'summary' && summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon red"><AddBusiness /></div>
              <div>
                <span>एकूण क्षेत्रे / कार्यालये</span>
                <strong>{toMarathiDigits(summary.totalRegions || 0)}</strong>
                <small>सक्रिय आस्थापना</small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon dark"><Assessment /></div>
              <div>
                <span>एकूण आवक / जावक</span>
                <strong>
                  {toMarathiDigits(summary.totalInward || 0)} / {toMarathiDigits(summary.totalOutward || 0)}
                </strong>
                <small>सर्व क्षेत्रातील नोंदी</small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon amber"><CalendarMonth /></div>
              <div>
                <span>प्रलंबित पत्रे</span>
                <strong>{toMarathiDigits(summary.pending || 0)}</strong>
                <small>कार्यवाही बाकी</small>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><CheckCircle /></div>
              <div>
                <span>निकाली / उर्वरित</span>
                <strong>
                  {toMarathiDigits(summary.approved || 0)} / {toMarathiDigits(summary.other || 0)}
                </strong>
                <small>पूर्ण व इतर पत्रे</small>
              </div>
            </div>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>क्षेत्रनिहाय व वर्षनिहाय आढावा</h2>
                <p>प्रत्येक क्षेत्र → वर्ष → आवक/जावक/प्रलंबित/निकाली/उर्वरित स्थिती.</p>
              </div>
              <span className="tag">एकूण {toMarathiDigits((summary.byRegion || []).length)} क्षेत्रे</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>क्षेत्र</th>
                    <th>कार्यालयाचे नाव</th>
                    <th>सक्रिय वर्ष</th>
                    <th>उपलब्ध वर्षे</th>
                    <th>आवक</th>
                    <th>जावक</th>
                    <th>प्रलंबित</th>
                    <th>निकाली</th>
                    <th>उर्वरित</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary.byRegion || []).map((r) => (
                    <tr key={r.regionId}>
                      <td><b>{r.regionName}</b></td>
                      <td>{r.officeName}</td>
                      <td><span className="status done">{toMarathiDigits(r.activeYear)}</span></td>
                      <td>{(r.years || []).map((y) => toMarathiDigits(y)).join(', ')}</td>
                      <td>{toMarathiDigits(r.totalInward || 0)}</td>
                      <td>{toMarathiDigits(r.totalOutward || 0)}</td>
                      <td><span className="number-badge amber-text">{toMarathiDigits(r.pending || 0)}</span></td>
                      <td><span className="number-badge green-text">{toMarathiDigits(r.approved || 0)}</span></td>
                      <td><span className="number-badge slate-text">{toMarathiDigits(r.other || 0)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'regions' && (
        <>
          <div className="content-grid">
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>नवीन क्षेत्र / कार्यालय तयार करा</h2>
                  <p>उदा. प्रकल्प अधिकारी कार्यालय (PO), धुळे / कळवण. तयार करताच आवक, जावक व कार्यासन क्र. १–१० खाती तयार होतील.</p>
                </div>
              </div>
              <form onSubmit={handleCreateRegion} className="form-grid">
                <label className="full">
                  कार्यालयाचे नाव <em>*</em>
                  <IndicInput
                    type="text"
                    required
                    value={regionForm.officeName}
                    onChange={(e) => setRegionForm((c) => ({ ...c, officeName: e.target.value }))}
                    placeholder="उदा. प्रकल्प अधिकारी कार्यालय (PO)"
                  />
                </label>
                <label>
                  क्षेत्र / शहर <em>*</em>
                  <IndicInput
                    type="text"
                    required
                    value={regionForm.regionName}
                    onChange={(e) => setRegionForm((c) => ({ ...c, regionName: e.target.value }))}
                    placeholder="उदा. धुळे / कळवण"
                  />
                </label>
                <label>
                  सुरुवातीचे वर्ष <em>*</em>
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    required
                    value={regionForm.year}
                    onChange={(e) => setRegionForm((c) => ({ ...c, year: e.target.value }))}
                  />
                </label>
                <div className="full form-actions">
                  <button type="submit" className="btn primary">
                    <AddBusiness fontSize="small" /> नवीन क्षेत्र तयार करा
                  </button>
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>नवीन वर्ष तयार करा</h2>
                  <p>सुपर अॅडमिनने नवीन वर्ष (उदा. २०२७) तयार व सक्रिय केल्याशिवाय नवीन नोंदी सध्याच्या सक्रिय वर्षातच (२०२६) जतन होतील.</p>
                </div>
              </div>
              <form onSubmit={handleCreateYear} className="form-grid">
                <label className="full">
                  क्षेत्र निवडा <em>*</em>
                  <select
                    value={yearForm.regionId}
                    onChange={(e) => setYearForm((c) => ({ ...c, regionId: e.target.value }))}
                    required
                  >
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.regionName} — {r.officeName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  नवीन वर्ष <em>*</em>
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    required
                    value={yearForm.year}
                    onChange={(e) => setYearForm((c) => ({ ...c, year: e.target.value }))}
                  />
                </label>
                <label className="reminder-checkbox admin-checkbox">
                  <input
                    type="checkbox"
                    checked={yearForm.setActive}
                    onChange={(e) => setYearForm((c) => ({ ...c, setActive: e.target.checked }))}
                  />
                  <span>तयार करताच सक्रिय वर्ष करा</span>
                </label>
                <div className="full form-actions">
                  <button type="submit" className="btn primary">
                    <CalendarMonth fontSize="small" /> वर्ष तयार करा
                  </button>
                </div>
              </form>
            </section>
          </div>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>क्षेत्र व वर्ष रचना (Region → Year)</h2>
                <p>प्रत्येक क्षेत्रासाठी तयार केलेली वर्षे व सक्रिय वर्ष.</p>
              </div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>क्षेत्र</th>
                    <th>कार्यालयाचे नाव</th>
                    <th>सक्रिय वर्ष</th>
                    <th>उपलब्ध वर्षे व कृती</th>
                  </tr>
                </thead>
                <tbody>
                  {regions.map((r) => (
                    <tr key={r.id}>
                      <td><b>{r.regionName}</b></td>
                      <td>{r.officeName}</td>
                      <td><span className="status done">{toMarathiDigits(r.activeYear)}</span></td>
                      <td>
                        <div className="year-pill-row">
                          {(r.years || []).map((y) => (
                            <button
                              key={y}
                              type="button"
                              className={`btn ${y === r.activeYear ? 'primary' : 'secondary'} year-pill-btn`}
                              onClick={() => handleActivateYear(r.id, y)}
                              disabled={y === r.activeYear}
                            >
                              {toMarathiDigits(y)} {y === r.activeYear ? '(सक्रिय)' : 'सक्रिय करा'}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'users' && (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>नवीन वापरकर्ता जोडा / पासवर्ड बदला</h2>
                <p>आधीपासून असलेला वापरकर्ता आयडी दिल्यास त्याचा पासवर्ड अद्ययावत होईल.</p>
              </div>
            </div>
            <form onSubmit={handleSaveUser} className="form-grid">
              <label>
                वापरकर्ता आयडी <em>*</em>
                <input
                  type="text"
                  required
                  value={userForm.username}
                  onChange={(e) => setUserForm((c) => ({ ...c, username: e.target.value }))}
                  placeholder="उदा. dhule_inward"
                />
              </label>
              <label>
                पासवर्ड <em>*</em>
                <input
                  type="text"
                  required
                  value={userForm.password}
                  onChange={(e) => setUserForm((c) => ({ ...c, password: e.target.value }))}
                  placeholder="पासवर्ड"
                />
              </label>
              <label>
                भूमिका <em>*</em>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm((c) => ({ ...c, role: e.target.value }))}
                >
                  <option value="INWARD">आवक विभाग</option>
                  <option value="OUTWARD">जावक विभाग</option>
                  <option value="KARYASAN">कार्यासन प्रमुख</option>
                  <option value="SUPER_ADMIN">सुपर अॅडमिन</option>
                </select>
              </label>
              <label>
                क्षेत्र / कार्यालय <em>*</em>
                <select
                  value={userForm.regionId}
                  onChange={(e) => setUserForm((c) => ({ ...c, regionId: e.target.value }))}
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.regionName} — {r.officeName}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                प्रदर्शित नाव <em>*</em>
                <IndicInput
                  type="text"
                  required
                  value={userForm.displayName}
                  onChange={(e) => setUserForm((c) => ({ ...c, displayName: e.target.value }))}
                  placeholder="उदा. आवक विभाग (धुळे)"
                />
              </label>
              {userForm.role === 'KARYASAN' && (
                <label>
                  कार्यासन नाव <em>*</em>
                  <IndicInput
                    type="text"
                    required
                    value={userForm.karyasan}
                    onChange={(e) => setUserForm((c) => ({ ...c, karyasan: e.target.value }))}
                    placeholder="उदा. कार्यासन क्र. १"
                  />
                </label>
              )}
              <div className="full form-actions">
                <button type="submit" className="btn primary">
                  <Key fontSize="small" /> वापरकर्ता जतन करा
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>सर्व वापरकर्त्यांची संपूर्ण यादी (आयडी व पासवर्ड)</h2>
                <p>प्रणालीतील सर्व क्षेत्रांचे वापरकर्ता आयडी आणि पासवर्ड.</p>
              </div>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setShowPasswords((p) => !p)}
              >
                {showPasswords ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                {showPasswords ? 'पासवर्ड लपवा' : 'पासवर्ड दाखवा'}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>वापरकर्ता आयडी</th>
                    <th>पासवर्ड</th>
                    <th>नाव</th>
                    <th>भूमिका</th>
                    <th>क्षेत्र / कार्यालय</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.username}>
                      <td><b>{u.username}</b></td>
                      <td>{showPasswords ? <code>{u.password}</code> : '••••••••'}</td>
                      <td>{u.displayName}</td>
                      <td>{ROLE_LABEL[u.role] || u.role}</td>
                      <td>{regionLabelById(u.regionId)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === 'backup' && (
        <>
          <section className="panel no-print">
            <div className="panel-head">
              <div>
                <h2>साप्ताहिक / मासिक / वार्षिक PDF बॅकअप</h2>
                <p>क्षेत्र, वर्ष आणि कालावधी निवडा आणि PDF स्वरूपात बॅकअप जतन करा किंवा छापा.</p>
              </div>
            </div>
            <form onSubmit={handleLoadBackup} className="filters">
              <label>
                बॅकअप कालावधी
                <select
                  value={backupFilters.period}
                  onChange={(e) => setBackupFilters((c) => ({ ...c, period: e.target.value }))}
                >
                  <option value="WEEKLY">साप्ताहिक (मागील ७ दिवस)</option>
                  <option value="MONTHLY">मासिक</option>
                  <option value="YEARLY">वार्षिक</option>
                </select>
              </label>
              <label>
                क्षेत्र / कार्यालय
                <select
                  value={backupFilters.regionId}
                  onChange={(e) => {
                    const reg = regions.find((r) => r.id === e.target.value);
                    setBackupFilters((c) => ({
                      ...c,
                      regionId: e.target.value,
                      year: reg ? reg.activeYear : c.year,
                    }));
                  }}
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.regionName} — {r.officeName}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                वर्ष
                <select
                  value={backupFilters.year}
                  onChange={(e) => setBackupFilters((c) => ({ ...c, year: Number(e.target.value) }))}
                >
                  {(regions.find((r) => r.id === backupFilters.regionId)?.years || [2026]).map((y) => (
                    <option key={y} value={y}>{toMarathiDigits(y)}</option>
                  ))}
                </select>
              </label>
              {backupFilters.period === 'MONTHLY' && (
                <label>
                  महिना
                  <select
                    value={backupFilters.month}
                    onChange={(e) => setBackupFilters((c) => ({ ...c, month: Number(e.target.value) }))}
                  >
                    {MONTHS.map((m, idx) => (
                      <option key={m} value={idx + 1}>{m}</option>
                    ))}
                  </select>
                </label>
              )}
              <div className="backup-btn-row">
                <button type="submit" className="btn primary" disabled={backupLoading}>
                  <PictureAsPdf fontSize="small" /> {backupLoading ? 'तयार होत आहे…' : 'बॅकअप तयार करा'}
                </button>
                {backupData && (
                  <button type="button" className="btn secondary" onClick={() => window.print()}>
                    <Print fontSize="small" /> PDF जतन करा / छापा
                  </button>
                )}
              </div>
            </form>
          </section>

          {backupData && (
            <section className="panel backup-print-sheet">
              <div className="print-official-header">
                <h2>{backupData.officeName}</h2>
                <p>
                  {backupData.regionName} · वर्ष {toMarathiDigits(backupData.year)} · {toMarathiDigits(backupData.periodLabel)}
                </p>
                <small>निर्मिती दिनांक: {formatMarathiDate(backupData.generatedAt)}</small>
              </div>

              <div className="backup-summary-strip">
                <div><b>एकूण आवक:</b> {toMarathiDigits(backupData.inwardCount || 0)}</div>
                <div><b>एकूण जावक:</b> {toMarathiDigits(backupData.outwardCount || 0)}</div>
                <div><b>प्रलंबित:</b> {toMarathiDigits(backupData.pendingCount || 0)}</div>
                <div><b>निकाली:</b> {toMarathiDigits(backupData.approvedCount || 0)}</div>
                <div><b>उर्वरित:</b> {toMarathiDigits(backupData.otherCount || 0)}</div>
              </div>

              <h3>आवक नोंदवही बॅकअप</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>आवक क्रमांक</th>
                      <th>आवक दिनांक</th>
                      <th>आलेले पत्र क्र.</th>
                      <th>आलेले पत्र दिनांक</th>
                      <th>पत्र कोणाकडून आले</th>
                      <th>प्रकार</th>
                      <th>पत्र कोणास दिले</th>
                      <th>विषय</th>
                      <th>स्थिती</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(backupData.inward || []).map((l) => (
                      <tr key={l.id}>
                        <td><b>{toMarathiDigits(l.serialNumber)}</b></td>
                        <td>{formatMarathiDate(l.receivedDate)}</td>
                        <td>{toMarathiDigits(l.letterNumber)}</td>
                        <td>{formatMarathiDate(l.letterDate)}</td>
                        <td>{l.sender}</td>
                        <td>{l.letterType}</td>
                        <td>{l.karyasan}</td>
                        <td>{l.subject}</td>
                        <td>{STATUS_LABEL[l.status] || l.status}</td>
                      </tr>
                    ))}
                    {!(backupData.inward || []).length && (
                      <tr><td colSpan="9">या कालावधीत आवक नोंदी नाहीत.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <h3 style={{ marginTop: 22 }}>जावक नोंदवही बॅकअप</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>जावक क्रमांक</th>
                      <th>जावक दिनांक</th>
                      <th>पत्र क्रमांक</th>
                      <th>पत्र दिनांक</th>
                      <th>पत्र कोणाकडे पाठविले</th>
                      <th>प्रकार</th>
                      <th>कार्यासन</th>
                      <th>विषय</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(backupData.outward || []).map((l) => (
                      <tr key={l.id}>
                        <td><b>{toMarathiDigits(l.serialNumber)}</b></td>
                        <td>{formatMarathiDate(l.receivedDate)}</td>
                        <td>{toMarathiDigits(l.letterNumber)}</td>
                        <td>{formatMarathiDate(l.letterDate)}</td>
                        <td>{l.sender}</td>
                        <td>{l.letterType}</td>
                        <td>{l.karyasan}</td>
                        <td>{l.subject}</td>
                      </tr>
                    ))}
                    {!(backupData.outward || []).length && (
                      <tr><td colSpan="8">या कालावधीत जावक नोंदी नाहीत.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
