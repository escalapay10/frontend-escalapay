/**
 * Validaciones de los formularios de auth (funciones puras: fáciles de testear).
 * Cada una devuelve el mensaje de error, o `undefined` si el valor es válido.
 *
 * ⚠️ Las reglas de contraseña son PROVISORIAS hasta acordarlas con el backend:
 * el front y el back tienen que validar lo mismo.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MIN_LENGTH = 2;
/** Provisorio hasta confirmar el límite real del backend. */
export const NAME_MAX_LENGTH = 50;

/**
 * Un nombre empieza con una letra (cualquier idioma, con tildes) y solo puede
 * llevar letras, espacios, apóstrofes, guiones y puntos: "Ana-María", "O'Brien", "José Pérez".
 * Así no entran emails (@), números ni símbolos como < > que no tienen sentido en un nombre.
 */
const NAME_REGEX = /^\p{L}[\p{L}\p{M}'’ .-]*$/u;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return 'Ingresá tu nombre.';
  if (name.length < NAME_MIN_LENGTH) {
    return `El nombre debe tener al menos ${NAME_MIN_LENGTH} caracteres.`;
  }
  if (name.length > NAME_MAX_LENGTH) {
    return `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.`;
  }
  if (!NAME_REGEX.test(name)) {
    return 'El nombre solo puede tener letras, espacios, guiones y apóstrofes (no un email).';
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Ingresá tu email.';
  if (!EMAIL_REGEX.test(email)) return 'Ingresá un email válido.';
  return undefined;
}

/** Para el registro: exige el largo mínimo. */
export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Ingresá una contraseña.';
  // Una contraseña hecha solo de espacios cumpliría el largo mínimo pero no protege nada.
  if (!value.trim()) return 'La contraseña no puede estar formada solo por espacios.';
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  return undefined;
}

/**
 * Para el login: solo exige que no esté vacía. No re-validamos el largo porque
 * el backend es quien decide si las credenciales son correctas (y así no
 * revelamos las reglas de contraseña a quien intenta adivinarla).
 */
export function validateLoginPassword(value: string): string | undefined {
  if (!value) return 'Ingresá tu contraseña.';
  return undefined;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | undefined {
  if (!confirmation) return 'Repetí tu contraseña.';
  if (password !== confirmation) return 'Las contraseñas no coinciden.';
  return undefined;
}

/*
 * Errores "al instante" del registro (pedido del mentor): solo lo que YA es seguro que está mal
 * mientras se escribe, porque escribir más no lo arregla. Lo incompleto ("C", "caro@gmai") no
 * va acá: se sigue avisando al salir del campo con las validaciones de arriba, que no cambian.
 */

/** Un número o un símbolo en el nombre, o pasarse del largo máximo. */
export function instantNameError(value: string): string | undefined {
  const name = value.trim();
  if (!name) return undefined;
  if (name.length > NAME_MAX_LENGTH) {
    return `El nombre no puede superar los ${NAME_MAX_LENGTH} caracteres.`;
  }
  if (!NAME_REGEX.test(name)) {
    return 'El nombre solo puede tener letras, espacios, guiones y apóstrofes (no un email).';
  }
  return undefined;
}

/** Un espacio o una segunda @ en el email. */
export function instantEmailError(value: string): string | undefined {
  const email = value.trim();
  if (/\s/.test(email)) return 'El email no puede tener espacios.';
  if (email.split('@').length > 2) return 'El email solo puede tener una @.';
  return undefined;
}

/**
 * La confirmación deja de coincidir en cuanto no es el comienzo de la contraseña (por ejemplo,
 * la primera letra distinta). Mientras lo sea, todavía se puede estar escribiendo: no hay error.
 */
export function instantConfirmationError(
  password: string,
  confirmation: string,
): string | undefined {
  if (confirmation && !password.startsWith(confirmation)) return 'Las contraseñas no coinciden.';
  return undefined;
}
