import { adjustLineValue, normalizeLineInput } from '../utils/input';

test('normalizeLineInput filtra caratteri e aggiunge .5 se intero', () => {
  expect(normalizeLineInput('abc12')).toBe('12.5');
  expect(normalizeLineInput('12.5')).toBe('12.5');
  expect(normalizeLineInput('.5')).toBe('0.5');
  expect(normalizeLineInput('')).toBe('');
});

test('adjustLineValue incrementa/decrementa in passi di 1 e mantiene .5', () => {
  expect(adjustLineValue('10.5', true)).toBe('11.5');
  expect(adjustLineValue('10.5', false)).toBe('9.5');
  expect(adjustLineValue('0.5', false)).toBe('0.5'); // no negativi
  expect(adjustLineValue('abc', true)).toBe('abc'); // input non numerico rimane
});
