// src/componentes/ModalSolicitudes.jsx
import { useState, useEffect, useRef } from "react";
import { X, Info, Upload } from "lucide-react";
import {
  listar_tipos_solicitud,
  crear_solicitud,
  cambiar_contrasena,
  exportar_csv,
  obtener_perdidas_gps,
} from "../api/api";

const MAX_CARACTERES = 2000;
const MAX_ARCHIVOS = 5;

// Tipos autogestionables con flujo propio
const TIPO_RESET = "Restablecimiento de contraseña";
const TIPO_EXPORTAR = "Exportación de reporte de viajes";
const TIPO_GPS = "Consulta de pérdidas de señal GPS";

export default function ModalSolicitudes({ abierto, alCerrar, usuario, unidad }) {
  const [tipos, setTipos] = useState([]);
  const [tipoSeleccionado, setTipoSeleccionado] = useState("");
  const [detalle, setDetalle] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [archivos, setArchivos] = useState([]);
  const [contrasenaActual, setContrasenaActual] = useState("");
  const [contrasenaNueva, setContrasenaNueva] = useState("");
  const [resultadosGps, setResultadosGps] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const inputArchivoRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    let activo = true;
    listar_tipos_solicitud()
      .then((data) => {
        if (activo) setTipos(data || []);
      })
      .catch(() => {
        if (activo) setTipos([]);
      });
    return () => {
      activo = false;
    };
  }, [abierto]);

  if (!abierto) return null;

  const tipoActual = tipos.find((t) => t.nombre === tipoSeleccionado);
  const email = usuario?.email || "No registrado";

  const esJira = tipoActual?.canal === "jira";
  const esReset = tipoActual?.nombre === TIPO_RESET;
  const esExportar = tipoActual?.nombre === TIPO_EXPORTAR;
  const esGps = tipoActual?.nombre === TIPO_GPS;
  const esAutogestionableOtro =
    tipoActual?.canal === "autogestionable" && !esReset && !esExportar && !esGps;

  const reiniciar = () => {
    setTipoSeleccionado("");
    setDetalle("");
    setAcepta(false);
    setArchivos([]);
    setContrasenaActual("");
    setContrasenaNueva("");
    setResultadosGps(null);
    setMensaje("");
    setError("");
  };

  const cerrar = () => {
    reiniciar();
    alCerrar();
  };

  const cambiarTipo = (nombre) => {
    setTipoSeleccionado(nombre);
    setResultadosGps(null);
    setMensaje("");
    setError("");
  };

  const handleSeleccionarArchivos = (e) => {
    const seleccionados = Array.from(e.target.files || []);
    const disponibles = MAX_ARCHIVOS - archivos.length;
    setArchivos((previos) => [
      ...previos,
      ...seleccionados.slice(0, disponibles),
    ]);
    e.target.value = "";
  };

  const handleEnviarSolicitud = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      const resultado = await crear_solicitud({
        tipo: tipoSeleccionado,
        detalle,
      });
      setMensaje(`Solicitud enviada. Ticket Jira: ${resultado.clave_jira}`);
      setTipoSeleccionado("");
      setDetalle("");
      setAcepta(false);
      setArchivos([]);
    } catch (err) {
      setError(err.message || "No se pudo enviar la solicitud");
    } finally {
      setEnviando(false);
    }
  };

  const handleCambiarContrasena = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await cambiar_contrasena({
        contrasena_actual: contrasenaActual,
        contrasena_nueva: contrasenaNueva,
      });
      setMensaje("Contraseña actualizada correctamente");
      setContrasenaActual("");
      setContrasenaNueva("");
    } catch (err) {
      setError(err.message || "No se pudo cambiar la contraseña");
    } finally {
      setEnviando(false);
    }
  };

  const handleExportar = async () => {
    if (!unidad?.id_dispositivo) return;
    setEnviando(true);
    setError("");
    try {
      const blob = await exportar_csv(unidad.id_dispositivo);
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `telemetria_${unidad.id_dispositivo}.csv`;
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      URL.revokeObjectURL(url);
      setMensaje("Reporte exportado correctamente");
    } catch (err) {
      setError(err.message || "No se pudo exportar el reporte");
    } finally {
      setEnviando(false);
    }
  };

  const handleConsultarGps = async () => {
    if (!unidad?.id_dispositivo) return;
    setEnviando(true);
    setError("");
    try {
      const data = await obtener_perdidas_gps(unidad.id_dispositivo);
      setResultadosGps(data || []);
    } catch (err) {
      setError(err.message || "No se pudo consultar las pérdidas de señal GPS");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Cabecera */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 leading-tight">
              Nueva Solicitud
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Seleccione el trámite a realizar.
            </p>
          </div>
          <button
            type="button"
            onClick={cerrar}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mensajes */}
        {mensaje && (
          <div className="p-3 mb-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <span>✓</span> {mensaje}
          </div>
        )}
        {error && (
          <div className="p-3 mb-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <span>✕</span> {error}
          </div>
        )}

        {/* Selector de tipo */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Tipo
          </label>
          <select
            value={tipoSeleccionado}
            onChange={(e) => cambiarTipo(e.target.value)}
            className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:outline-none transition ${
              tipoSeleccionado === ""
                ? "border-slate-300 text-slate-400"
                : "border-slate-300 text-slate-800 focus:border-slate-800"
            }`}
          >
            <option value="" disabled>
              Seleccione un tipo
            </option>
            {tipos.map((tipo) => (
              <option key={tipo.id_tipo_solicitud} value={tipo.nombre}>
                {tipo.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Flujo: solicitud a Jira */}
        {esJira && (
          <form onSubmit={handleEnviarSolicitud} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Correo electrónico
              </label>
              <p className="text-sm text-slate-700">{email}</p>
              <div className="mt-2 flex items-start gap-2 p-3 rounded-lg bg-sky-50 border border-sky-200">
                <Info className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700 leading-relaxed">
                  Si necesitas editarlo, hazlo desde tu{" "}
                  <span className="text-sky-700 font-medium underline cursor-pointer">
                    perfil.
                  </span>
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Detalle de solicitud
              </label>
              <textarea
                value={detalle}
                onChange={(e) => setDetalle(e.target.value)}
                maxLength={MAX_CARACTERES}
                rows="4"
                placeholder="Escribe aquí el detalle"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-slate-800 focus:outline-none resize-none transition"
              />
              <p className="text-xs text-slate-400 text-right mt-1">
                {detalle.length} / {MAX_CARACTERES}
              </p>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={acepta}
                onChange={(e) => setAcepta(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-500"
              />
              <span className="text-xs text-slate-500 leading-relaxed">
                Acepto recibir comunicaciones de carácter administrativo y/o
                relacionadas a los servicios del sistema de monitoreo al correo
                registrado.
              </span>
            </label>

            <div>
              <p className="text-sm font-medium text-slate-700 mb-1">
                Adjuntar evidencia:{" "}
                <span className="font-bold">(Opcional)</span>
              </p>
              <p className="text-xs text-slate-500 mb-2">
                Sólo puedes subir {MAX_ARCHIVOS} archivos en formato JPG, PNG,
                PDF.{" "}
                <span className="font-bold">(Carga máxima: 5 MB)</span>
              </p>
              <button
                type="button"
                onClick={() => inputArchivoRef.current?.click()}
                className="w-full flex flex-col items-center gap-1.5 py-6 rounded-lg border-2 border-dashed border-slate-300 bg-white hover:border-slate-400 transition"
              >
                <Upload className="w-6 h-6 text-slate-400" />
                <span className="text-sm text-slate-500">Subir archivo(s)</span>
              </button>
              <input
                ref={inputArchivoRef}
                type="file"
                multiple
                hidden
                onChange={handleSeleccionarArchivos}
              />
              {archivos.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {archivos.map((archivo, indice) => (
                    <li
                      key={`${archivo.name}-${indice}`}
                      className="text-xs text-slate-600 truncate"
                    >
                      {archivo.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={cerrar}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!tipoSeleccionado || enviando}
                className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {enviando ? "Enviando..." : "Solicitar"}
              </button>
            </div>
          </form>
        )}

        {/* Flujo: restablecer contraseña */}
        {esReset && (
          <form
            onSubmit={handleCambiarContrasena}
            className="flex flex-col gap-4"
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contraseña actual
              </label>
              <input
                type="password"
                value={contrasenaActual}
                onChange={(e) => setContrasenaActual(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-800 focus:outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nueva contraseña
              </label>
              <input
                type="password"
                value={contrasenaNueva}
                onChange={(e) => setContrasenaNueva(e.target.value)}
                required
                minLength={8}
                maxLength={30}
                placeholder="Mínimo 8 caracteres con letras y números"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-slate-800 focus:outline-none transition"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={cerrar}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando}
                className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {enviando ? "Guardando..." : "Cambiar contraseña"}
              </button>
            </div>
          </form>
        )}

        {/* Flujo: exportar reporte CSV */}
        {esExportar && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              Se exportará el historial de viaje de la unidad{" "}
              <span className="font-medium text-slate-800">
                {unidad?.placa || unidad?.nombre_chofer || "seleccionada"}
              </span>{" "}
              a un archivo CSV.
            </p>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={cerrar}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExportar}
                disabled={!unidad?.id_dispositivo || enviando}
                className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {enviando ? "Exportando..." : "Descargar CSV"}
              </button>
            </div>
          </div>
        )}

        {/* Flujo: pérdidas de GPS */}
        {esGps && (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-600">
              Se consultarán las lecturas sin señal GPS de la unidad{" "}
              <span className="font-medium text-slate-800">
                {unidad?.placa || unidad?.nombre_chofer || "seleccionada"}
              </span>
              .
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleConsultarGps}
                disabled={!unidad?.id_dispositivo || enviando}
                className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {enviando ? "Consultando..." : "Consultar"}
              </button>
            </div>

            {resultadosGps !== null && (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  {resultadosGps.length}{" "}
                  {resultadosGps.length === 1 ? "lectura" : "lecturas"} sin
                  señal GPS
                </div>
                {resultadosGps.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-slate-400">
                    Sin pérdidas de señal registradas.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {resultadosGps.map((lectura) => (
                      <li
                        key={lectura.id_lectura}
                        className="px-3 py-2 text-xs text-slate-600"
                      >
                        {new Date(lectura.fecha_hora).toLocaleString()}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={cerrar}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Flujo: autogestionable sin implementar */}
        {esAutogestionableOtro && (
          <p className="text-sm text-slate-500 py-4">
            Este trámite estará disponible próximamente.
          </p>
        )}
      </div>
    </div>
  );
}
