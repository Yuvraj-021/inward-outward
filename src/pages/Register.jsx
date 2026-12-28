import { useEffect, useRef, useState } from 'react';
import { Save, RestartAlt } from '@mui/icons-material';
import { correspondenceApi } from '../services/api';
import IndicInput from '../components/IndicInput';

const marathiDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
const officeNumbers = Array.from({ length: 10 }, (_, index) => index + 1);
const defaultSenderOptions = ['मानवी हक्क आयोग', 'आयुक्तालय'];
const defaultKaryasanOptions = officeNumbers.map(
  (number) => `कार्यासन क्र. ${String(number).replace(/\d/g, (digit) => marathiDigits[Number(digit)])}`,
);
const optionStorageKeys = {
  sender: 'inwardOutward.senderOptions',
  karyasan: 'inwardOutward.karyasanOptions',
  upkaryasan: 'inwardOutward.upkaryasanOptions',
};

const makeInitialForm = () => ({
  letterNumber: '',
  letterDate: '',
  receivedDate: new Date().toISOString().slice(0, 10),
  sender: '',
  letterType: 'सामान्य',
  karyasan: '',
  karyasanOffice: '',
  karyasanSubOffice: '',
  subject: '',
  details: '',
  priority: 'सामान्य',
});

function readOptions(key, defaults) {
  const stored = window.localStorage.getItem(key);
  if (!stored) return defaults;

  const options = JSON.parse(stored);
  if (!Array.isArray(options) || options.some((option) => typeof option !== 'string')) {
    throw new Error('जतन केलेले dropdown पर्याय वाचता आले नाहीत.');
  }
  return [...new Set([...defaults, ...options])];
}

function toMarathiDigits(value) {
  return String(value).replace(/\d/g, (digit) => marathiDigits[Number(digit)]);
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export default function Register({ type }) {
  const [form, setForm] = useState(makeInitialForm);
  const [msg, setMsg] = useState('');
  const [senderOptions, setSenderOptions] = useState(defaultSenderOptions);
  const [karyasanOptions, setKaryasanOptions] = useState(defaultKaryasanOptions);
  const [upkaryasanOptions, setUpkaryasanOptions] = useState([]);
  const [keyboardLayout, setKeyboardLayout] = useState('native');
  const formElement = useRef(null);
  const optionInputs = useRef({});
  const inward = type === 'inward';

  useEffect(() => {
    try {
      setSenderOptions(readOptions(optionStorageKeys.sender, defaultSenderOptions));
      setKaryasanOptions(readOptions(optionStorageKeys.karyasan, defaultKaryasanOptions));
      setUpkaryasanOptions(readOptions(optionStorageKeys.upkaryasan, []));
    } catch (error) {
      setMsg(`Dropdown पर्याय लोड करता आले नाहीत: ${getErrorMessage(error)}`);
    }
  }, []);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'karyasanOffice' ? { karyasanSubOffice: '' } : {}),
    }));
  };

  function addOption(kind) {
    const input = optionInputs.current[kind];
    const value = input?.value.trim().normalize('NFC') || '';
    if (!value) {
      setMsg('नवीन पर्यायाचे नाव लिहा.');
      return;
    }
    if (kind === 'upkaryasan' && !form.karyasanOffice) {
      setMsg('उप-कार्यासन जोडण्यापूर्वी कार्यासन निवडा.');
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
      setMsg('हा पर्याय आधीपासून dropdown मध्ये आहे.');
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
      input.value = '';
      setMsg('नवीन dropdown पर्याय जोडला आणि जतन केला.');
    } catch (error) {
      setMsg(`पर्याय जतन करता आला नाही: ${getErrorMessage(error)}`);
    }
  }

  async function save(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const { karyasanOffice, karyasanSubOffice, ...formData } = form;
    const standardSubOffice = karyasanSubOffice.startsWith('standard:')
      ? Number(karyasanSubOffice.slice('standard:'.length))
      : null;
    const customSubOffice = upkaryasanOptions.find(
      (option) => `custom:${option}` === karyasanSubOffice,
    );
    const destination = standardSubOffice
      ? `${karyasanOffice} (${toMarathiDigits(standardSubOffice)})`
      : `${karyasanOffice} / ${customSubOffice || ''}`;
    const payload = {
      ...formData,
      letterNumber: String(fields.get('letterNumber') || ''),
      sender: inward ? form.sender : String(fields.get('sender') || ''),
      subject: String(fields.get('subject') || ''),
      details: String(fields.get('details') || ''),
      karyasan: destination,
      registerType: inward ? 'INWARD' : 'OUTWARD',
    };
    const normalizedPayload = Object.fromEntries(
      Object.entries(payload).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.normalize('NFC') : value,
      ]),
    );

    try {
      const result = await correspondenceApi.create(normalizedPayload);
      setMsg(`नोंद यशस्वी. नोंदणी क्रमांक: ${result.serialNumber || result.id}`);
      setForm(makeInitialForm());
      formElement.current?.reset();
    } catch (error) {
      setMsg(`डेमो मोड: ${getErrorMessage(error)}. बॅकएंड सुरू केल्यावर नोंद डेटाबेसमध्ये जतन होईल.`);
    }
  }

  const subOfficeOptions = form.karyasanOffice
    ? [
        ...officeNumbers.map((number) => ({
          value: `standard:${number}`,
          label: `${form.karyasanOffice} (${toMarathiDigits(number)})`,
        })),
        ...upkaryasanOptions.map((option) => ({
          value: `custom:${option}`,
          label: option,
        })),
      ]
    : [];

  return (
    <section className="panel form-panel">
      <div className="panel-head">
        <div>
          <h2>{inward ? 'आवक पत्राची नोंद' : 'जावक पत्राची नोंद'}</h2>
          <p>कृपया सर्व आवश्यक माहिती अचूक भरा. (*) आवश्यक माहिती दर्शविते.</p>
        </div>
        <span className="tag">{inward ? 'INWARD' : 'OUTWARD'}</span>
      </div>
      <form ref={formElement} onSubmit={save}>
        <div className="indic-input-mode">
          <label htmlFor="keyboardLayout">मराठी टायपिंग कीबोर्ड मॅपिंग</label>
          <select
            id="keyboardLayout"
            value={keyboardLayout}
            onChange={(event) => setKeyboardLayout(event.target.value)}
          >
            <option value="native">OS / ISM Unicode इनपुट</option>
            <option value="inscript">INSCRIPT (English US keys)</option>
            <option value="remington">Remington / Kruti Dev Typewriter</option>
          </select>
          <p>
            {keyboardLayout === 'native'
              ? 'ISM किंवा OS स्वतः मराठी अक्षरे देत असल्यास हा पर्याय वापरा.'
              : 'निवडलेल्या मॅपिंगसाठी keyboard English (US) ठेवा.'}
          </p>
        </div>
        <div className="form-grid">
          <label>
            पत्र क्रमांक <em>*</em>
            <input
              lang="mr"
              name="letterNumber"
              defaultValue={form.letterNumber}
              required
              maxLength="80"
              placeholder="पत्राचा क्रमांक"
            />
          </label>
          <label>
            पत्र दिनांक <em>*</em>
            <input type="date" name="letterDate" value={form.letterDate} onChange={update} required />
          </label>
          <label>
            {inward ? 'आवक दिनांक' : 'जावक दिनांक'} <em>*</em>
            <input type="date" name="receivedDate" value={form.receivedDate} onChange={update} required />
          </label>
          {inward ? (
            <div className="form-field">
              <label htmlFor="sender">पत्र कोणाकडून आले <em>*</em></label>
              <select id="sender" name="sender" value={form.sender} onChange={update} required>
                <option value="">विभाग / कार्यालय निवडा</option>
                {senderOptions.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
              <div className="add-option-row">
                <IndicInput
                  keyboardLayout={keyboardLayout}
                  name="newSenderOption"
                  aria-label="नवीन पत्र पाठवणारे कार्यालय"
                  ref={(element) => { optionInputs.current.sender = element; }}
                  maxLength="120"
                  placeholder="नवीन विभाग / कार्यालय"
                />
                <button type="button" className="btn secondary add-option" onClick={() => addOption('sender')}>+ पर्याय</button>
              </div>
            </div>
          ) : (
            <label>
              पत्र कोणाकडे पाठविले <em>*</em>
              <IndicInput
                keyboardLayout={keyboardLayout}
                name="sender"
                defaultValue={form.sender}
                required
                maxLength="200"
                placeholder="कार्यालय / विभाग / व्यक्ती"
              />
            </label>
          )}
          <label>
            पत्राचा प्रकार
            <select name="letterType" value={form.letterType} onChange={update}>
              <option>सामान्य</option>
              <option>तातडीचे</option>
              <option>अति तातडीचे</option>
              <option>गोपनीय</option>
            </select>
          </label>
          <div className="form-field">
            <label htmlFor="karyasanOffice">पत्र कोणास दिले — कार्यासन <em>*</em></label>
            <select id="karyasanOffice" name="karyasanOffice" value={form.karyasanOffice} onChange={update} required>
              <option value="">कार्यासन निवडा</option>
              {karyasanOptions.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <div className="add-option-row">
              <IndicInput
                keyboardLayout={keyboardLayout}
                name="newKaryasanOption"
                aria-label="नवीन कार्यासन"
                ref={(element) => { optionInputs.current.karyasan = element; }}
                maxLength="120"
                placeholder="नवीन कार्यासन"
              />
              <button type="button" className="btn secondary add-option" onClick={() => addOption('karyasan')}>+ पर्याय</button>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="karyasanSubOffice">पत्र कोणास दिले — उपकार्यासन <em>*</em></label>
            <select id="karyasanSubOffice" name="karyasanSubOffice" value={form.karyasanSubOffice} onChange={update} required disabled={!form.karyasanOffice}>
              <option value="">उपकार्यासन निवडा</option>
              {subOfficeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <div className="add-option-row">
              <IndicInput
                keyboardLayout={keyboardLayout}
                name="newUpkaryasanOption"
                aria-label="नवीन उपकार्यासन"
                ref={(element) => { optionInputs.current.upkaryasan = element; }}
                maxLength="120"
                placeholder="नवीन उपकार्यासन"
                disabled={!form.karyasanOffice}
              />
              <button type="button" className="btn secondary add-option" onClick={() => addOption('upkaryasan')} disabled={!form.karyasanOffice}>+ पर्याय</button>
            </div>
          </div>
          <label className="full">
            विषय <em>*</em>
            <IndicInput
              keyboardLayout={keyboardLayout}
              name="subject"
              defaultValue={form.subject}
              required
              maxLength="500"
              placeholder="पत्राचा विषय लिहा"
            />
          </label>
          <label className="full">
            तपशील / शेरे
            <IndicInput
              keyboardLayout={keyboardLayout}
              multiline
              name="details"
              defaultValue={form.details}
              rows="4"
              maxLength="4000"
              placeholder="अधिक माहिती (असल्यास)"
            />
          </label>
          <label>
            प्राधान्य
            <select name="priority" value={form.priority} onChange={update}>
              <option>सामान्य</option>
              <option>तातडीचे</option>
              <option>अति तातडीचे</option>
            </select>
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn secondary" onClick={() => { formElement.current?.reset(); setForm(makeInitialForm()); setMsg(''); }}>
            <RestartAlt /> पुन्हा भरा
          </button>
          <button className="btn primary" type="submit">
            <Save /> नोंद जतन करा
          </button>
        </div>
        {msg && <div className="form-message" role="status">{msg}</div>}
      </form>
    </section>
  );
}
