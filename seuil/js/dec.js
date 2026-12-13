/* Seuil — reading a typed number. Decimal fields are plain text with a decimal keypad: a French keypad offers a
   comma, which a number field refuses. Both the comma and the point are read as the decimal mark, and spaces or
   apostrophes between thousands are ignored. Half-typed input ("", "-", ".") is NaN. */
export const dec = v => { const s = String(v ?? '').trim().replace(/[\s\u00a0\u202f']/g, '').replace(',', '.'); return s === '' || s === '-' || s === '.' ? NaN : Number(s); };
