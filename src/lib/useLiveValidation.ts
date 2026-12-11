import { useCallback, useState } from 'react';

/**
 * Validación en vivo ("avisar tarde, festejar temprano"), compartida por los formularios.
 *
 * - Un campo muestra su error recién cuando la persona SALE de él habiendo escrito algo
 *   (onBlur), o cuando intenta enviar el formulario. Así no se marca "email inválido"
 *   mientras todavía está escribiendo la primera letra, ni un campo vacío por el solo
 *   hecho de pasar por él con Tab.
 * - Una vez visible, el error se recalcula en cada render: se actualiza con cada tecla y
 *   desaparece apenas el valor queda bien, sin volver a enviar.
 *
 * Las reglas no viven acá: cada formulario calcula sus errores y le pregunta a este hook
 * si ya corresponde mostrarlos.
 */
export function useLiveValidation<Field extends string>() {
  const [touched, setTouched] = useState<ReadonlySet<Field>>(() => new Set());
  const [submitAttempted, setSubmitAttempted] = useState(false);

  /** Llamar en onBlur. Un campo vacío no se marca: el "obligatorio" se avisa al enviar. */
  const touch = useCallback((field: Field, value: string) => {
    if (!value.trim()) return;
    setTouched((previous) => (previous.has(field) ? previous : new Set(previous).add(field)));
  }, []);

  /** ¿Ya corresponde mostrar el error de este campo? */
  const isVisible = useCallback(
    (field: Field) => submitAttempted || touched.has(field),
    [submitAttempted, touched],
  );

  /** Llamar al enviar: desde ahí todos los errores se muestran (y se siguen actualizando en vivo). */
  const markSubmitAttempted = useCallback(() => setSubmitAttempted(true), []);

  return { touch, isVisible, markSubmitAttempted, submitAttempted };
}

/** Lleva el foco al primer campo con error, en el orden visual del formulario. */
export function focusFirstInvalid(
  fieldIds: ReadonlyArray<[id: string, error: string | undefined]>,
) {
  const first = fieldIds.find(([, error]) => Boolean(error));
  if (first) document.getElementById(first[0])?.focus();
}
