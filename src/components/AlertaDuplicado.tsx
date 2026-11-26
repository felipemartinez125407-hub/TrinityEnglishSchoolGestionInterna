export function AlertaDuplicado({ onConfirmar }: { onConfirmar: (confirmado: boolean) => void }) {
  return (
    <div className="mensaje" role="alert">
      <p>Ya existe un pago similar para este alumno, año, mes y concepto.</p>
      <label>
        <input type="checkbox" onChange={(evento) => onConfirmar(evento.target.checked)} />
        Guardar de todos modos
      </label>
    </div>
  );
}
