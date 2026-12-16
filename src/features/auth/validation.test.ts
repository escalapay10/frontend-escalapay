import { describe, expect, it } from 'vitest';
import {
  instantConfirmationError,
  instantEmailError,
  instantNameError,
  PASSWORD_MIN_LENGTH,
  validateEmail,
  validateLoginPassword,
  validateName,
  validateNewPassword,
  validatePasswordConfirmation,
} from './validation';

describe('validateEmail', () => {
  it('acepta un email válido (ignorando espacios alrededor)', () => {
    expect(validateEmail('ana@escalapay.com')).toBeUndefined();
    expect(validateEmail('  ana@escalapay.com  ')).toBeUndefined();
  });

  it('rechaza vacío y formatos inválidos', () => {
    expect(validateEmail('')).toBe('Ingresá tu email.');
    expect(validateEmail('   ')).toBe('Ingresá tu email.');
    expect(validateEmail('ana')).toBe('Ingresá un email válido.');
    expect(validateEmail('ana@')).toBe('Ingresá un email válido.');
    expect(validateEmail('ana@escalapay')).toBe('Ingresá un email válido.');
  });
});

describe('validateName', () => {
  it('acepta nombres razonables', () => {
    expect(validateName('Caro')).toBeUndefined();
    expect(validateName('José Pérez')).toBeUndefined();
    expect(validateName('Ana-María')).toBeUndefined();
    expect(validateName("O'Brien")).toBeUndefined();
    expect(validateName('  Lucía  ')).toBeUndefined();
  });

  it('rechaza emails, números y símbolos', () => {
    const msg = 'El nombre solo puede tener letras, espacios, guiones y apóstrofes (no un email).';
    expect(validateName('pedro@gmail.com')).toBe(msg);
    expect(validateName('prueba1')).toBe(msg);
    expect(validateName('<script>')).toBe(msg);
    expect(validateName('-Ana')).toBe(msg);
  });

  it('rechaza nombres demasiado largos', () => {
    expect(validateName('a'.repeat(51))).toContain('no puede superar');
    expect(validateName('a'.repeat(50))).toBeUndefined();
  });

  it('rechaza vacío o demasiado corto', () => {
    expect(validateName('  ')).toBe('Ingresá tu nombre.');
    expect(validateName('A')).toContain('al menos');
  });
});

describe('validateNewPassword', () => {
  it('exige el largo mínimo', () => {
    expect(validateNewPassword('')).toBe('Ingresá una contraseña.');
    expect(validateNewPassword('a'.repeat(PASSWORD_MIN_LENGTH - 1))).toContain('al menos');
    expect(validateNewPassword('a'.repeat(PASSWORD_MIN_LENGTH))).toBeUndefined();
  });

  it('rechaza una contraseña formada solo por espacios, aunque llegue al largo mínimo', () => {
    expect(validateNewPassword(' '.repeat(PASSWORD_MIN_LENGTH))).toBe(
      'La contraseña no puede estar formada solo por espacios.',
    );
    expect(validateNewPassword(' '.repeat(3))).toContain('solo por espacios');
  });

  it('acepta espacios si hay otros caracteres (frases de contraseña)', () => {
    expect(validateNewPassword('mi clave larga')).toBeUndefined();
  });
});

describe('validateLoginPassword', () => {
  it('solo exige que no esté vacía (el backend decide si es correcta)', () => {
    expect(validateLoginPassword('')).toBe('Ingresá tu contraseña.');
    expect(validateLoginPassword('x')).toBeUndefined();
  });
});

describe('validatePasswordConfirmation', () => {
  it('detecta vacío y contraseñas distintas', () => {
    expect(validatePasswordConfirmation('Demo1234', '')).toBe('Repetí tu contraseña.');
    expect(validatePasswordConfirmation('Demo1234', 'Demo12345')).toBe(
      'Las contraseñas no coinciden.',
    );
    expect(validatePasswordConfirmation('Demo1234', 'Demo1234')).toBeUndefined();
  });
});

describe('errores al instante del registro', () => {
  it('nombre: avisa números, símbolos o el largo máximo, pero no lo incompleto', () => {
    expect(instantNameError('Caro3')).toMatch(/solo puede tener letras/);
    expect(instantNameError('ana@mail.com')).toMatch(/solo puede tener letras/);
    expect(instantNameError('A'.repeat(51))).toMatch(/no puede superar/);
    // Incompleto o vacío todavía no es un error: se avisa al salir del campo
    expect(instantNameError('C')).toBeUndefined();
    expect(instantNameError('')).toBeUndefined();
    expect(instantNameError('José Pérez')).toBeUndefined();
  });

  it('email: avisa un espacio o una segunda @, pero no un email incompleto', () => {
    expect(instantEmailError('caro gmail')).toBe('El email no puede tener espacios.');
    expect(instantEmailError('caro@gmail@com')).toBe('El email solo puede tener una @.');
    expect(instantEmailError('caro@gmai')).toBeUndefined();
    expect(instantEmailError('  caro@gmail.com  ')).toBeUndefined();
    expect(instantEmailError('')).toBeUndefined();
  });

  it('confirmación: avisa en cuanto deja de ser el comienzo de la contraseña', () => {
    expect(instantConfirmationError('Clave123', 'Cla')).toBeUndefined();
    expect(instantConfirmationError('Clave123', 'Clave123')).toBeUndefined();
    expect(instantConfirmationError('Clave123', '')).toBeUndefined();
    expect(instantConfirmationError('Clave123', 'Clx')).toBe('Las contraseñas no coinciden.');
    expect(instantConfirmationError('Clave123', 'Clave1234')).toBe('Las contraseñas no coinciden.');
  });
});
