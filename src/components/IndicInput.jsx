import { forwardRef, useEffect, useRef } from 'react';
import { typeKey } from './remington';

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
  keyboardLayout = 'remington',
  onKeyDown,
  onChange,
  onMouseDown,
  onBlur,
  lang = 'mr',
  ...props
}, ref) {
  const pendingAt = useRef(-1);
  const Tag = multiline ? 'textarea' : 'input';

  useEffect(() => {
    pendingAt.current = -1;
  }, [keyboardLayout]);

  function notifyChange(element) {
    if (!onChange) return;
    onChange({ target: element, currentTarget: element });
  }

  function handleKeyDown(event) {
    onKeyDown?.(event);
    if (event.defaultPrevented || keyboardLayout === 'native') return;

    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.keyCode === 229) {
      pendingAt.current = -1;
      return;
    }

    if (event.key.length !== 1) {
      if (event.key !== 'Shift' && event.key !== 'CapsLock') pendingAt.current = -1;
      return;
    }

    const key = /^[a-z]$/i.test(event.key)
      ? (event.shiftKey ? event.key.toUpperCase() : event.key.toLowerCase())
      : event.key;
    const element = event.currentTarget;
    let mapped;

    if (keyboardLayout === 'inscript') {
      mapped = INSCRIPT[key];
      if (!mapped) return;
    } else {
      const start = element.selectionStart;
      const result = typeKey(
        element.value.slice(0, start),
        key,
        pendingAt.current === start,
      );
      if (!result) {
        pendingAt.current = -1;
        return;
      }

      event.preventDefault();
      element.setRangeText(result.text, 0, element.selectionEnd, 'end');
      pendingAt.current = result.pending ? result.text.length : -1;
      notifyChange(element);
      return;
    }

    event.preventDefault();
    element.setRangeText(mapped, element.selectionStart, element.selectionEnd, 'end');
    notifyChange(element);
  }

  function handleMouseDown(event) {
    pendingAt.current = -1;
    onMouseDown?.(event);
  }

  function handleBlur(event) {
    pendingAt.current = -1;
    onBlur?.(event);
  }

  return (
    <Tag
      {...props}
      ref={ref}
      lang={lang}
      spellCheck={false}
      onChange={onChange}
      onKeyDown={handleKeyDown}
      onMouseDown={handleMouseDown}
      onBlur={handleBlur}
    />
  );
});

export default IndicInput;
