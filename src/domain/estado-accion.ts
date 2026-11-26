export interface EstadoAccion {
  ok: boolean;
  mensaje: string;
  errores: Record<string, string>;
}

export const estadoAccionInicial: EstadoAccion = { ok: false, mensaje: '', errores: {} };
