export const KEYS = {
  q: 'ु', w: 'ू', e: 'म', r: 'त', t: 'ज', y: 'ल', u: 'न', i: 'प', o: 'व', p: 'च', '[': 'ख्', ']': ',',
  a: 'ं', s: 'े', d: 'क', f: 'ि', g: 'ह', h: 'ी', j: 'र', k: 'ा', l: 'स', ';': 'य', "'": 'श्',
  z: '्र', x: 'ग', c: 'ब', v: 'अ', b: 'इ', n: 'द', m: 'उ', ',': 'ए', '.': 'ण्', '/': 'ध्',
  Q: 'फ', W: 'ॅ', E: 'म्', R: 'त्', T: 'ज्', Y: 'ल्', U: 'न्', I: 'प्', O: 'व्', P: 'च्', '{': 'क्ष्', '}': 'द्व',
  A: '।', S: 'ै', D: 'क्', F: 'थ्', G: 'ळ', H: 'भ्', J: 'श्र', K: 'ज्ञ', L: 'स्', ':': 'रू', '"': 'ष्',
  Z: 'र्', X: 'ग्', C: 'ब्', V: 'ट', B: 'ठ', N: 'छ', M: 'ड', '<': 'ढ', '>': 'झ', '?': 'घ्',
  '`': 'ृ', '~': '्', '=': 'त्र', '+': '़', '|': 'द्य', '-': '.',
};

const JOIN = {
  'अा': 'आ', 'आे': 'ओ', 'आै': 'औ', 'आॅ': 'ऑ', 'एे': 'ऐ',
  'ाे': 'ो', 'ाै': 'ौ', 'ाॅ': 'ॉ',
};

const SYLLABLE = /(?:[क-ह]़?्)*[अ-ह]़?(?:्र)?[ा-ौँंः]*$/;

export function typeKey(text, key, pending = false) {
  const ch = KEYS[key];
  if (!ch) return null;

  if (ch === 'ि') return { text: `${text}${ch}`, pending: true };

  let head = pending ? text.slice(0, -1) : text;

  if (key === 'Z') {
    head = text.replace(SYLLABLE, (syllable) => `र्${syllable}`);
    return { text: head === text ? `${text}${ch}` : head, pending: false };
  }

  if (ch === 'ा' && head.endsWith('्')) {
    head = head.slice(0, -1);
  } else {
    const joined = JOIN[head.slice(-1) + ch];
    head = joined ? `${head.slice(0, -1)}${joined}` : `${head}${ch}`;
  }

  if (!pending) return { text: head, pending: false };
  return { text: `${head}ि`, pending: head.endsWith('्') };
}
