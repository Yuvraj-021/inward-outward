import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  RestartAlt,
  Add,
  Close,
  Edit,
  Delete,
  Search,
} from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import IndicInput from '../components/IndicInput';

const marathiDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const officeNumbers = Array.from({ length: 15 }, (_, index) => index + 1);
const defaultSenderOptions = ['मानवी हक्क आयोग', 'आयुक्तालय'];
const defaultKaryasanOptions = officeNumbers.map(
  (number) => `कार्यासन क्र. ${toMarathiDigits(number)}`,
);
const LETTER_TYPE_OPTIONS = [
  'शासन',
  'अर्धशासकिय',
  'गोपनिय',
  'आमदार',
  'खासदार',
  'राज्यमंत्री',
  'मंत्री',
  'इतर',
];
const optionStorageKeys = {
  sender: 'inwardOutward.senderOptions',
  karyasan: 'inwardOutward.karyasanOptions',
  upkaryasan: 'inwardOutward.upkaryasanOptions',
};

function toMarathiDigits(value) {
  return String(value).replace(/\d/g, (digit) => marathiDigits[Number(digit)]);
}

function fromMarathiDigits(value) {
  return String(value).replace(/[०-९]/g, (ch) => String(marathiDigits.indexOf(ch)));
}

function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatMarathiDate(isoDate) {
  if (!isoDate) return '';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return toMarathiDigits(isoDate);
  const [, year, month, day] = match;
  return toMarathiDigits(`${day}-${month}-${year}`);
}

function makeInitialForm(serialNumber = '') {
  return {
    serialNumber,
    receivedDate: getTodayLocalDate(),
    letterNumber: '',
    letterDate: '',
    sender: '',
    letterType: LETTER_TYPE_OPTIONS[0],
    karyasanOffice: '',
    karyasanSubOffice: '',
    subject: '',
    details: '',
    priority: 'सामान्य',
  };
}

function readOptions(key, defaults) {
  const stored = window.localStorage.getItem(key);
  if (!stored) return defaults;

  const options = JSON.parse(stored);
  if (!Array.isArray(options) || options.some((option) => typeof option !== 'string')) {
    throw new Error('जतन केलेले dropdown पर्याय वाचता आले नाहीत.');
  }
  return [...new Set([...defaults, ...options])];
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function parseKaryasan(value) {
  const text = (value || '').trim();
  const standardMatch = text.match(/^(.*?)\s*\(([०-९\d]+)\)\s*$/);
  if (standardMatch) {
    const office = standardMatch[1].trim();
    const num = Number(fromMarathiDigits(standardMatch[2]));
    if (officeNumbers.includes(num)) {
      return { office, subOffice: `standard:${num}`, customSubOffice: null };
    }
  }
  const slashIndex = text.indexOf(' / ');
  if (slashIndex !== -1) {
    const office = text.slice(0, slashIndex).trim();
    const custom = text.slice(slashIndex + 3).trim();
    return {
      office,
      subOffice: custom ? `custom:${custom}` : '',
      customSubOffice: custom || null,
    };
  }
  return { office: text, subOffice: '', customSubOffice: null };
}

export default function Register({ type }) {
  const inward = type === 'inward';
  const apiType = inward ? 'INWARD' : 'OUTWARD';

  const [form, setForm] = useState(() => makeInitialForm(''));
  const [nextSerial, setNextSerial] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [rows, setRows] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState('info');
  const [submitting, setSubmitting] = useState(false);

  const [senderOptions, setSenderOptions] = useState(defaultSenderOptions);
  const [karyasanOptions, setKaryasanOptions] = useState(defaultKaryasanOptions);
  const [upkaryasanOptions, setUpkaryasanOptions] = useState([]);
  const [openAddOption, setOpenAddOption] = useState({
    sender: false,
    karyasan: false,
    upkaryasan: false,
  });
  const [newOptionValue, setNewOptionValue] = useState({
    sender: '',
    karyasan: '',
    upkaryasan: '',
  });
  const optionInputs = useRef({});
  const formTopRef = useRef(null);

  const showStatus = useCallback((text, kind = 'info') => {
    setMsg(text);
    setMsgKind(kind);
  }, []);

  const loadNextSerial = useCallback(async () => {
    const today = getTodayLocalDate();
    try {
      const data = await correspondenceApi.nextSerial(apiType, today);
      const serial = data?.serialNumber || '';
      setNextSerial(serial);
      setForm((current) =>
        editingId ? current : { ...current, serialNumber: serial, receivedDate: today },
      );
    } catch {
      const fallback = '१';
      setNextSerial(fallback);
      setForm((current) =>
        editingId ? current : { ...current, serialNumber: fallback, receivedDate: today },
      );
    }
  }, [apiType, editingId, inward]);

  const loadList = useCallback(
    async (query = '') => {
      setLoadingList(true);
      try {
        const data = await correspondenceApi.list(apiType, query);
        setRows(Array.isArray(data) ? data : []);
      } catch (error) {
        setRows([]);
        showStatus(`नोंदी लोड करता आल्या नाहीत: ${getErrorMessage(error)}`, 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [apiType, showStatus],
  );

  useEffect(() => {
    try {
      setSenderOptions(readOptions(optionStorageKeys.sender, defaultSenderOptions));
      setKaryasanOptions(readOptions(optionStorageKeys.karyasan, defaultKaryasanOptions));
      setUpkaryasanOptions(readOptions(optionStorageKeys.upkaryasan, []));
    } catch (error) {
      showStatus(`Dropdown पर्याय लोड करता आले नाहीत: ${getErrorMessage(error)}`, 'error');
    }
  }, [showStatus]);

  // Reset form and reload list when switching between Inward and Outward registers.
  useEffect(() => {
    setEditingId(null);
    setSearchQuery('');
    setOpenAddOption({ sender: false, karyasan: false, upkaryasan: false });
    setNewOptionValue({ sender: '', karyasan: '', upkaryasan: '' });
    setForm(makeInitialForm(''));
    setMsg('');
    loadList('');
    loadNextSerial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiType]);

  // Debounced server search when user types in search box.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadList(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, loadList]);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'karyasanOffice' ? { karyasanSubOffice: '' } : {}),
    }));
  };

  function toggleAddOption(kind) {
    if (kind === 'upkaryasan' && !form.karyasanOffice) {
      showStatus('उप-कार्यासन जोडण्यापूर्वी कार्यासन निवडा.', 'error');
      return;
    }
    setOpenAddOption((current) => {
      const willOpen = !current[kind];
      if (willOpen) {
        setTimeout(() => optionInputs.current[kind]?.focus(), 0);
      }
      return { ...current, [kind]: willOpen };
    });
  }

  function addOption(kind) {
    const value = (newOptionValue[kind] || '').trim().normalize('NFC');
    if (!value) {
      showStatus('नवीन पर्यायाचे नाव लिहा.', 'error');
      return;
    }
    if (kind === 'upkaryasan' && !form.karyasanOffice) {
      showStatus('उप-कार्यासन जोडण्यापूर्वी कार्यासन निवडा.', 'error');
      return;
    }

    const config = {
      sender: {
        options: senderOptions,
        setOptions: setSenderOptions,
        defaults: defaultSenderOptions,
        field: 'sender',
      },
      karyasan: {
        options: karyasanOptions,
        setOptions: setKaryasanOptions,
        defaults: defaultKaryasanOptions,
        field: 'karyasanOffice',
      },
      upkaryasan: {
        options: upkaryasanOptions,
        setOptions: setUpkaryasanOptions,
        defaults: [],
        field: 'karyasanSubOffice',
      },
    }[kind];

    if (config.options.some((option) => option.toLocaleLowerCase() === value.toLocaleLowerCase())) {
      showStatus('हा पर्याय आधीपासून यादीत आहे.', 'error');
      return;
    }

    const nextOptions = [...config.options, value];
    try {
      window.localStorage.setItem(
        optionStorageKeys[kind],
        JSON.stringify(nextOptions.filter((option) => !config.defaults.includes(option))),
      );
      config.setOptions(nextOptions);
      setForm((current) => ({
        ...current,
        [config.field]: kind === 'upkaryasan' ? `custom:${value}` : value,
        ...(kind === 'karyasan' ? { karyasanSubOffice: '' } : {}),
      }));
      setNewOptionValue((current) => ({ ...current, [kind]: '' }));
      setOpenAddOption((current) => ({ ...current, [kind]: false }));
      showStatus('नवीन पर्याय यादीत जोडला आणि निवडला.', 'success');
    } catch (error) {
      showStatus(`पर्याय जतन करता आला नाही: ${getErrorMessage(error)}`, 'error');
    }
  }

  function clearForm() {
    setEditingId(null);
    setOpenAddOption({ sender: false, karyasan: false, upkaryasan: false });
    setNewOptionValue({ sender: '', karyasan: '', upkaryasan: '' });
    setForm(makeInitialForm(nextSerial));
    setMsg('');
    loadNextSerial();
  }

  function startEdit(row) {
    const parsed = parseKaryasan(row.karyasan);

    if (inward && row.sender && !senderOptions.includes(row.sender)) {
      setSenderOptions((prev) => [...new Set([...prev, row.sender])]);
    }
    if (parsed.office && !karyasanOptions.includes(parsed.office)) {
      setKaryasanOptions((prev) => [...new Set([...prev, parsed.office])]);
    }
    if (parsed.customSubOffice && !upkaryasanOptions.includes(parsed.customSubOffice)) {
      setUpkaryasanOptions((prev) => [...new Set([...prev, parsed.customSubOffice])]);
    }

    setEditingId(row.id);
    setForm({
      serialNumber: row.serialNumber || '',
      receivedDate: row.receivedDate || getTodayLocalDate(),
      letterNumber: row.letterNumber || '',
      letterDate: row.letterDate || '',
      sender: row.sender || '',
      letterType: row.letterType || LETTER_TYPE_OPTIONS[0],
      karyasanOffice: parsed.office || '',
      karyasanSubOffice: parsed.subOffice || '',
      subject: row.subject || '',
      details: row.details || '',
      priority: row.priority || 'सामान्य',
    });
    setOpenAddOption({ sender: false, karyasan: false, upkaryasan: false });
    showStatus(`संपादन सुरू: ${row.serialNumber}`, 'info');
    formTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleDelete(row) {
    const confirmed = window.confirm(
      `तुम्हाला खात्री आहे का की "${row.serialNumber}" ही नोंद कायमची हटवायची आहे?`,
    );
    if (!confirmed) return;

    try {
      await correspondenceApi.remove(row.id);
      if (editingId === row.id) {
        setEditingId(null);
        setForm(makeInitialForm(nextSerial));
      }
      showStatus(`नोंद हटवली: ${row.serialNumber}`, 'success');
      await loadList(searchQuery);
      await loadNextSerial();
    } catch (error) {
      showStatus(`नोंद हटवता आली नाही: ${getErrorMessage(error)}`, 'error');
    }
  }

  async function save(event) {
    event.preventDefault();
    const { karyasanOffice, karyasanSubOffice, serialNumber, receivedDate, ...rest } = form;
    const standardSubOffice = karyasanSubOffice.startsWith('standard:')
      ? Number(karyasanSubOffice.slice('standard:'.length))
      : null;
    const customSubOffice = upkaryasanOptions.find(
      (option) => `custom:${option}` === karyasanSubOffice,
    );
    const destination = standardSubOffice
      ? `${karyasanOffice} (${toMarathiDigits(standardSubOffice)})`
      : customSubOffice
        ? `${karyasanOffice} / ${customSubOffice}`
        : karyasanOffice;

    const basePayload = {
      ...rest,
      karyasan: destination,
    };
    const normalizedPayload = Object.fromEntries(
      Object.entries(basePayload).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.normalize('NFC').trim() : value,
      ]),
    );

    setSubmitting(true);
    try {
      if (editingId) {
        const result = await correspondenceApi.update(editingId, normalizedPayload);
        showStatus(`नोंद अद्ययावत झाली: ${result.serialNumber || serialNumber}`, 'success');
        setEditingId(null);
      } else {
        const result = await correspondenceApi.create({
          ...normalizedPayload,
          receivedDate: receivedDate || getTodayLocalDate(),
          registerType: apiType,
        });
        showStatus(`नोंद यशस्वी. ${inward ? 'आवक' : 'जावक'} क्रमांक: ${result.serialNumber || result.id}`, 'success');
      }
      await loadList(searchQuery);
      await loadNextSerial();
      setForm(makeInitialForm(''));
    } catch (error) {
      showStatus(`जतन करता आले नाही: ${getErrorMessage(error)}`, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const subOfficeOptions = useMemo(() => {
    if (!form.karyasanOffice) return [];
    return [
      ...officeNumbers.map((number) => ({
        value: `standard:${number}`,
        label: `${form.karyasanOffice} (${toMarathiDigits(number)})`,
      })),
      ...upkaryasanOptions.map((option) => ({
        value: `custom:${option}`,
        label: option,
      })),
    ];
  }, [form.karyasanOffice, upkaryasanOptions]);

  const letterTypeOptions = useMemo(() => {
    if (form.letterType && !LETTER_TYPE_OPTIONS.includes(form.letterType)) {
      return [...LETTER_TYPE_OPTIONS, form.letterType];
    }
    return LETTER_TYPE_OPTIONS;
  }, [form.letterType]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      [
        row.serialNumber,
        row.letterNumber,
        row.sender,
        row.letterType,
        row.karyasan,
        row.subject,
        row.details,
        row.receivedDate,
        row.letterDate,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [rows, searchQuery]);

  return (
    <>
      <section className="panel form-panel" ref={formTopRef}>
        <div className="panel-head">
          <div>
            <h2>{inward ? 'आवक पत्राची नोंद' : 'जावक पत्राची नोंद'}</h2>
            <p>कृपया सर्व आवश्यक माहिती अचूक भरा. (*) आवश्यक माहिती दर्शविते.</p>
          </div>
          <span className="tag">{editingId ? 'संपादन मोड' : apiType}</span>
        </div>

        {editingId && (
          <div className="edit-banner" role="status">
            <span>
              तुम्ही <b>{form.serialNumber}</b> ही नोंद संपादित करत आहात. {inward ? 'आवक क्रमांक आणि आवक दिनांक' : 'जावक क्रमांक आणि जावक दिनांक'} बदलता येणार नाहीत.
            </span>
            <button type="button" className="btn secondary" onClick={clearForm}>
              <Close /> संपादन रद्द करा
            </button>
          </div>
        )}

        <form onSubmit={save}>
          <div className="form-grid">
            <label>
              {inward ? 'आवक क्रमांक' : 'जावक क्रमांक'}
              <input
                type="text"
                name="serialNumber"
                value={toMarathiDigits(form.serialNumber || nextSerial)}
                readOnly
                className="readonly-field"
                aria-readonly="true"
                placeholder="स्वयंचलित क्रमांक"
              />
            </label>
            <label>
              {inward ? 'आवक दिनांक' : 'जावक दिनांक'}
              <input
                type="text"
                name="receivedDate"
                value={formatMarathiDate(form.receivedDate)}
                readOnly
                className="readonly-field"
                aria-readonly="true"
              />
            </label>

            <label>
              {inward ? 'आलेले पत्र क्रमांक' : 'पत्र क्रमांक'} <em>*</em>
              <input
                lang="mr"
                name="letterNumber"
                value={toMarathiDigits(form.letterNumber)}
                onChange={update}
                required
                maxLength="80"
                placeholder={inward ? 'आलेल्या पत्राचा क्रमांक' : 'पत्राचा क्रमांक'}
              />
            </label>
            <label>
              {inward ? 'आलेले पत्र दिनांक' : 'पत्र दिनांक'} <em>*</em>
              <input
                type="date"
                name="letterDate"
                value={form.letterDate}
                onChange={update}
                required
              />
            </label>

            {inward ? (
              <div className="form-field">
                <label htmlFor="sender">पत्र कोणाकडून आले <em>*</em></label>
                <div className="select-with-add">
                  <select id="sender" name="sender" value={form.sender} onChange={update} required>
                    <option value="">विभाग / कार्यालय निवडा</option>
                    {senderOptions.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`btn-plus ${openAddOption.sender ? 'active' : ''}`}
                    title={openAddOption.sender ? 'बंद करा' : 'नवीन पर्याय जोडा'}
                    aria-label={openAddOption.sender ? 'नवीन पर्याय बंद करा' : 'नवीन विभाग किंवा कार्यालय जोडा'}
                    aria-expanded={openAddOption.sender}
                    onClick={() => toggleAddOption('sender')}
                  >
                    {openAddOption.sender ? <Close fontSize="small" /> : <Add fontSize="small" />}
                  </button>
                </div>
                {openAddOption.sender && (
                  <div className="add-option-row">
                    <IndicInput
                      name="newSenderOption"
                      aria-label="नवीन पत्र पाठवणारे कार्यालय"
                      ref={(element) => { optionInputs.current.sender = element; }}
                      value={newOptionValue.sender}
                      onChange={(e) => setNewOptionValue((cur) => ({ ...cur, sender: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addOption('sender');
                        }
                      }}
                      maxLength="120"
                      placeholder="नवीन विभाग / कार्यालय लिहा"
                    />
                    <button
                      type="button"
                      className="btn secondary add-option"
                      onClick={() => addOption('sender')}
                    >
                      जोडा
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <label>
                पत्र कोणाकडे पाठविले <em>*</em>
                <IndicInput
                  name="sender"
                  value={form.sender}
                  onChange={update}
                  required
                  maxLength="200"
                  placeholder="कार्यालय / विभाग / व्यक्ती"
                />
              </label>
            )}

            <label>
              पत्राचा प्रकार <em>*</em>
              <select name="letterType" value={form.letterType} onChange={update} required>
                {letterTypeOptions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>

            <div className="form-field">
              <label htmlFor="karyasanOffice">पत्र कोणास दिले — कार्यासन <em>*</em></label>
              <div className="select-with-add">
                <select
                  id="karyasanOffice"
                  name="karyasanOffice"
                  value={form.karyasanOffice}
                  onChange={update}
                  required
                >
                  <option value="">कार्यासन निवडा</option>
                  {karyasanOptions.map((option) => (
                    <option key={option} value={option}>{toMarathiDigits(option)}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`btn-plus ${openAddOption.karyasan ? 'active' : ''}`}
                  title={openAddOption.karyasan ? 'बंद करा' : 'नवीन कार्यासन जोडा'}
                  aria-label={openAddOption.karyasan ? 'नवीन कार्यासन बंद करा' : 'नवीन कार्यासन जोडा'}
                  aria-expanded={openAddOption.karyasan}
                  onClick={() => toggleAddOption('karyasan')}
                >
                  {openAddOption.karyasan ? <Close fontSize="small" /> : <Add fontSize="small" />}
                </button>
              </div>
              {openAddOption.karyasan && (
                <div className="add-option-row">
                  <IndicInput
                    name="newKaryasanOption"
                    aria-label="नवीन कार्यासन"
                    ref={(element) => { optionInputs.current.karyasan = element; }}
                    value={toMarathiDigits(newOptionValue.karyasan)}
                    onChange={(e) => setNewOptionValue((cur) => ({ ...cur, karyasan: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addOption('karyasan');
                      }
                    }}
                    maxLength="120"
                    placeholder="नवीन कार्यासन लिहा"
                  />
                  <button
                    type="button"
                    className="btn secondary add-option"
                    onClick={() => addOption('karyasan')}
                  >
                    जोडा
                  </button>
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="karyasanSubOffice">पत्र कोणास दिले — उपकार्यासन <em>*</em></label>
              <div className="select-with-add">
                <select
                  id="karyasanSubOffice"
                  name="karyasanSubOffice"
                  value={form.karyasanSubOffice}
                  onChange={update}
                  required
                  disabled={!form.karyasanOffice}
                >
                  <option value="">उपकार्यासन निवडा</option>
                  {subOfficeOptions.map((option) => (
                    <option key={option.value} value={option.value}>{toMarathiDigits(option.label)}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className={`btn-plus ${openAddOption.upkaryasan ? 'active' : ''}`}
                  title={openAddOption.upkaryasan ? 'बंद करा' : 'नवीन उपकार्यासन जोडा'}
                  aria-label={openAddOption.upkaryasan ? 'नवीन उपकार्यासन बंद करा' : 'नवीन उपकार्यासन जोडा'}
                  aria-expanded={openAddOption.upkaryasan}
                  disabled={!form.karyasanOffice}
                  onClick={() => toggleAddOption('upkaryasan')}
                >
                  {openAddOption.upkaryasan ? <Close fontSize="small" /> : <Add fontSize="small" />}
                </button>
              </div>
              {openAddOption.upkaryasan && (
                <div className="add-option-row">
                  <IndicInput
                    name="newUpkaryasanOption"
                    aria-label="नवीन उपकार्यासन"
                    ref={(element) => { optionInputs.current.upkaryasan = element; }}
                    value={toMarathiDigits(newOptionValue.upkaryasan)}
                    onChange={(e) => setNewOptionValue((cur) => ({ ...cur, upkaryasan: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addOption('upkaryasan');
                      }
                    }}
                    maxLength="120"
                    placeholder="नवीन उपकार्यासन लिहा"
                    disabled={!form.karyasanOffice}
                  />
                  <button
                    type="button"
                    className="btn secondary add-option"
                    onClick={() => addOption('upkaryasan')}
                    disabled={!form.karyasanOffice}
                  >
                    जोडा
                  </button>
                </div>
              )}
            </div>

            <label className="full">
              विषय <em>*</em>
              <IndicInput
                multiline
                className="subject-textarea"
                name="subject"
                value={form.subject}
                onChange={update}
                required
                rows="4"
                maxLength="500"
                placeholder="पत्राचा विषय लिहा"
              />
            </label>
          </div>

          <div className="form-actions">
            <button type="button" className="btn secondary" onClick={clearForm}>
              <RestartAlt /> साफ करा
            </button>
            <button className="btn primary" type="submit" disabled={submitting}>
              <Save /> {editingId ? 'बदल जतन करा' : 'नोंद जतन करा'}
            </button>
          </div>
          {msg && (
            <div className={`form-message ${msgKind}`} role="status">
              {msg}
            </div>
          )}
        </form>
      </section>

      <section className="panel register-list-panel">
        <div className="panel-head">
          <div>
            <h2>{inward ? 'आवक नोंदवही यादी' : 'जावक नोंदवही यादी'}</h2>
            <p>नोंदी शोधा, संपादित करा किंवा हटवा.</p>
          </div>
          <span className="tag">एकूण {toMarathiDigits(visibleRows.length)} नोंदी</span>
        </div>

        <div className="toolbar">
          <div className="searchbox searchbox-wide">
            <Search fontSize="small" />
            <input
              placeholder={
                inward
                  ? 'आवक क्रमांक, आलेले पत्र क्रमांक, कोणाकडून आले किंवा विषय शोधा'
                  : 'जावक क्रमांक, पत्र क्रमांक, कार्यासन किंवा विषय शोधा'
              }
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="icon-btn"
                title="शोध साफ करा"
                aria-label="शोध साफ करा"
                onClick={() => setSearchQuery('')}
              >
                <Close fontSize="small" />
              </button>
            )}
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{inward ? 'आवक क्रमांक' : 'जावक क्रमांक'}</th>
                <th>{inward ? 'आवक दिनांक' : 'जावक दिनांक'}</th>
                <th>{inward ? 'आलेले पत्र क्र.' : 'पत्र क्रमांक'}</th>
                <th>{inward ? 'आलेले पत्र दिनांक' : 'पत्र दिनांक'}</th>
                <th>{inward ? 'पत्र कोणाकडून आले' : 'पत्र कोणाकडे पाठविले'}</th>
                <th>पत्राचा प्रकार</th>
                <th>पत्र कोणास दिले</th>
                <th>विषय</th>
                <th>कृती</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id} className={editingId === row.id ? 'editing-row' : ''}>
                  <td><b>{toMarathiDigits(row.serialNumber)}</b></td>
                  <td>{formatMarathiDate(row.receivedDate)}</td>
                  <td>{toMarathiDigits(row.letterNumber)}</td>
                  <td>{formatMarathiDate(row.letterDate)}</td>
                  <td>{row.sender}</td>
                  <td>{row.letterType}</td>
                  <td>{toMarathiDigits(row.karyasan)}</td>
                  <td className="subject-cell">{row.subject}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        title="संपादित करा"
                        aria-label={`${row.serialNumber} संपादित करा`}
                        onClick={() => startEdit(row)}
                      >
                        <Edit fontSize="small" />
                      </button>
                      <button
                        type="button"
                        className="danger-btn"
                        title="हटवा"
                        aria-label={`${row.serialNumber} हटवा`}
                        onClick={() => handleDelete(row)}
                      >
                        <Delete fontSize="small" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!visibleRows.length && (
                <tr>
                  <td colSpan="9">
                    {loadingList ? 'माहिती लोड होत आहे…' : 'कोणतीही नोंद आढळली नाही.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
