import { forwardRef } from 'react';

const INSCRIPT = {
  '!': 'ऍ', '@': 'ॅ', '#': '्र', '$': 'र्', '%': 'ज्ञ', '^': 'त्र',
  '&': 'क्ष', '*': 'श्र', '_': 'ः', '=': 'ृ', '+': 'ऋ', '`': 'ॊ', '~': 'ऒ',
  q: 'ौ', Q: 'औ', w: 'ै', W: 'ऐ', e: 'ा', E: 'आ', r: 'ी', R: 'ई',
  t: 'ू', T: 'ऊ', y: 'ब', Y: 'भ', u: 'ह', U: 'ङ', i: 'ग', I: 'घ',
  o: 'द', O: 'ध', p: 'ज', P: 'झ', '[': 'ड', '{': 'ढ', ']': '़', '}': 'ञ',
  '\\': 'ॉ', '|': 'ऑ',
  a: 'ो', A: 'ओ', s: 'े', S: 'ए', d: '्', D: 'अ', f: 'ि', F: 'इ',
  g: 'ु', G: 'उ', h: 'प', H: 'फ', j: 'र', J: 'ऱ', k: 'क', K: 'ख',
  l: 'त', L: 'थ', ';': 'च', ':': 'छ', "'": 'ट', '"': 'ठ',
  z: 'ॆ', Z: 'ऎ', x: 'ं', X: 'ँ', c: 'म', C: 'ण', v: 'न', V: 'ऩ',
  b: 'व', B: 'ऴ', n: 'ल', N: 'ळ', m: 'स', M: 'श', '<': 'ष', '>': '।',
  '/': 'य', '?': 'य़',
};

const IndicInput = forwardRef(function IndicInput({
  multiline = false,
  inscriptEnabled = false,
  onKeyDown,
  lang = 'mr',
  ...props
}, ref) {
  const Tag = multiline ? 'textarea' : 'input';

  function handleKeyDown(event) {
    onKeyDown?.(event);
    if (
      event.defaultPrevented
      || !inscriptEnabled
      || event.ctrlKey
      || event.metaKey
      || event.altKey
      || event.isComposing
      || event.key.length !== 1
      || event.key.charCodeAt(0) > 127
    ) {
      return;
    }

    const key = /^[a-z]$/i.test(event.key)
      ? (event.shiftKey ? event.key.toUpperCase() : event.key.toLowerCase())
      : event.key;
    const mapped = INSCRIPT[key];
    if (!mapped) return;

    event.preventDefault();
    const element = event.currentTarget;
    element.setRangeText(mapped, element.selectionStart, element.selectionEnd, 'end');
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }

  return <Tag {...props} ref={ref} lang={lang} onKeyDown={handleKeyDown} />;
});

export default IndicInput;
