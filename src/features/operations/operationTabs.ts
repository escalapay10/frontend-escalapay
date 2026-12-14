/** Pestañas de Operaciones, en el orden en que se muestran (cada una con su ?tab=). */
export const OPERATION_TABS = [
  { id: 'depositar', label: 'Depositar' },
  { id: 'comprar', label: 'Comprar' },
  { id: 'retirar', label: 'Retirar' },
] as const;

export type OperationTab = (typeof OPERATION_TABS)[number]['id'];

/** La pestaña de la dirección; si falta o no existe, la primera. */
export function tabFromParam(value: string | null): OperationTab {
  return OPERATION_TABS.find((tab) => tab.id === value)?.id ?? OPERATION_TABS[0].id;
}
