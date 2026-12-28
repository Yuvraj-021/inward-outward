const MARATHI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toMarathiDigits(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\d/g, (digit) => MARATHI_DIGITS[Number(digit)]);
}

export function fromMarathiDigits(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[०-९]/g, (ch) => String(MARATHI_DIGITS.indexOf(ch)));
}

export function getTodayLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatMarathiDate(isoDate) {
  if (!isoDate) return '';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return toMarathiDigits(isoDate);
  const [, year, month, day] = match;
  return toMarathiDigits(`${day}-${month}-${year}`);
}
