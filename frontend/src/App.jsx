import React, { useEffect, useMemo, useState } from "react";
import { apiDelete, apiGet, apiPost, apiPut, apiUploadExcel, downloadUrl } from "./api";
import { applyTheme, loadTheme, saveTheme } from "./theme";

const lunchOptions = [
  { label: "30 min", value: 30 },
  { label: "1 hora", value: 60 },
  { label: "1h 30m", value: 90 },
  { label: "2 horas", value: 120 },
];

function wordsCount(s) {
  return String(s || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function AutoGrowTextarea({ value, onChange, placeholder }) {
  const [ref, setRef] = useState(null);
  const wc = useMemo(() => wordsCount(value), [value]);

  useEffect(() => {
    if (!ref) return;
    if (wc <= 25) {
      ref.style.height = "42px";
      ref.style.overflowY = "hidden";
      return;
    }
    ref.style.height = "auto";
    ref.style.height = ref.scrollHeight + "px";
    ref.style.overflowY = "auto";
  }, [ref, wc, value]);

  return (
    <textarea
      ref={setRef}
      className="input textarea"
      value={value}
      placeholder={placeholder}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function fmtTime(t) {
  if (!t) return "";
  return String(t).slice(0, 5);
}

function toHHMM(v) {
  return String(v || "").slice(0, 5);
}

export default function App() {
  const [theme, setTheme] = useState(loadTheme());

  const [filters, setFilters] = useState({ worker_name: "", work_date: "", cost_center: "" });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const emptyForm = {
    worker_name: "",
    work_date: "",
    entry_time: "",
    exit_time: "",
    lunch_minutes: 60,
    cost_center: "",
    description: "",
  };

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    applyTheme(theme);
    saveTheme(theme);
  }, [theme]);

  // ✅ load() ahora puede recargar SIN borrar el mensaje
  async function load({ silentMsg = false } = {}) {
    setLoading(true);
    if (!silentMsg) setMsg("");
    try {
      const data = await apiGet("/records", filters);
      setRows(data);
    } catch (e) {
      setMsg(String(e.message || e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEdit(r) {
    setEditingId(r.id);
    setForm({
      worker_name: r.worker_name || "",
      work_date: r.work_date || "",
      entry_time: fmtTime(r.entry_time),
      exit_time: fmtTime(r.exit_time),
      lunch_minutes: r.lunch_minutes || 60,
      cost_center: r.cost_center || "",
      description: r.description || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    const payload = {
      ...form,
      entry_time: toHHMM(form.entry_time),
      exit_time: toHHMM(form.exit_time),
    };
    try {
      if (editingId) {
        await apiPut(`/records/${editingId}`, payload);
        setMsg("Registro actualizado.");
      } else {
        await apiPost("/records", payload);
        setMsg("Registro creado.");
      }
      resetForm();
      await load({ silentMsg: true });
    } catch (e2) {
      setMsg(String(e2.message || e2));
    }
  }

  async function remove(id) {
    if (!confirm("¿Eliminar este registro?")) return;
    setMsg("");
    try {
      await apiDelete(`/records/${id}`);
      setMsg("Registro eliminado.");
      await load({ silentMsg: true });
    } catch (e) {
      setMsg(String(e.message || e));
    }
  }

  // ✅ IMPORT: mantiene el mensaje, recarga sin borrarlo y permite reimportar el mismo archivo
  async function onImportExcel(file, inputEl) {
    if (!file) return;
    setMsg("");
    try {
      const res = await apiUploadExcel(file);

      const inserted = res.inserted ?? 0;
      const updated = res.updated ?? 0;
      const errors = res.errors ?? [];
      const firstErrors = errors.slice(0, 8).join(" | ");

      setMsg(
        `Importación OK ✅ Insertados: ${inserted} | Actualizados: ${updated} | Errores: ${errors.length}` +
          (firstErrors ? `\nPrimeros errores: ${firstErrors}` : "")
      );

      // recarga la tabla SIN borrar el mensaje
      await load({ silentMsg: true });

      // permitir seleccionar el mismo archivo otra vez
      if (inputEl) inputEl.value = "";
    } catch (e) {
      setMsg(String(e.message || e));
      if (inputEl) inputEl.value = "";
    }
  }

  const exportParams = useMemo(
    () => ({
      worker_name: filters.worker_name,
      work_date: filters.work_date,
      cost_center: filters.cost_center,
    }),
    [filters]
  );

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <div className="logo">AR</div>
          <div>
            <div className="title">APP REGISTRO</div>
            <div className="subtitle">Registro de jornadas por trabajador (con centro de costo)</div>
          </div>
        </div>

        <div className="themeBox">
          <span className="badge">Colores</span>
          <label className="colorField">
            Primario
            <input
              type="color"
              value={theme.primary}
              onChange={(e) => setTheme({ ...theme, primary: e.target.value })}
            />
          </label>
          <label className="colorField">
            Fondo
            <input
              type="color"
              value={theme.surface}
              onChange={(e) => setTheme({ ...theme, surface: e.target.value })}
            />
          </label>
          <label className="colorField">
            Texto
            <input type="color" value={theme.text} onChange={(e) => setTheme({ ...theme, text: e.target.value })} />
          </label>
          <label className="colorField">
            Acento
            <input
              type="color"
              value={theme.accent}
              onChange={(e) => setTheme({ ...theme, accent: e.target.value })}
            />
          </label>
        </div>
      </header>

      <main className="container">
        <section className="card">
          <div className="cardHead">
            <h2>{editingId ? "Editar registro" : "Nuevo registro"}</h2>
            {editingId && (
              <button className="btn ghost" onClick={resetForm}>
                Cancelar edición
              </button>
            )}
          </div>

          <form className="grid" onSubmit={submit}>
            <label className="field">
              Nombre del trabajador
              <input
                className="input"
                value={form.worker_name}
                onChange={(e) => setForm({ ...form, worker_name: e.target.value })}
                required
              />
            </label>

            <label className="field">
              Fecha de trabajo
              <input
                type="date"
                className="input"
                value={form.work_date}
                onChange={(e) => setForm({ ...form, work_date: e.target.value })}
                required
              />
            </label>

            <label className="field">
              Hora de entrada
              <input
                type="time"
                className="input"
                value={form.entry_time}
                onChange={(e) => setForm({ ...form, entry_time: e.target.value })}
                required
              />
            </label>

            <label className="field">
              Hora de salida
              <input
                type="time"
                className="input"
                value={form.exit_time}
                onChange={(e) => setForm({ ...form, exit_time: e.target.value })}
                required
              />
            </label>

            <label className="field">
              Almuerzo
              <select
                className="input"
                value={form.lunch_minutes}
                onChange={(e) => setForm({ ...form, lunch_minutes: Number(e.target.value) })}
              >
                {lunchOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field span2">
              Centro de costo
              <AutoGrowTextarea
                value={form.cost_center}
                onChange={(v) => setForm({ ...form, cost_center: v })}
                placeholder="Ej: Operaciones - Red, Comercial, Soporte, etc."
              />
              <div className="hint">Se agranda solo si pasa de 25 palabras.</div>
            </label>

            <label className="field span2">
              Descripción
              <AutoGrowTextarea
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
                placeholder="Detalle del trabajo realizado, novedades, soporte, instalación..."
              />
              <div className="hint">Se agranda solo si pasa de 25 palabras.</div>
            </label>

            <div className="actions span2">
              <button className="btn" type="submit">
                {editingId ? "Guardar cambios" : "Guardar registro"}
              </button>
              <button className="btn ghost" type="button" onClick={resetForm}>
                Limpiar
              </button>
            </div>
          </form>

          {msg && <div className="message" style={{ whiteSpace: "pre-wrap" }}>{msg}</div>}
        </section>

        <section className="card">
          <div className="cardHead">
            <h2>Registros</h2>
            <div className="row">
              <label className="fileBtn">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={(e) => onImportExcel(e.target.files?.[0], e.target)}
                />
                Importar Excel
              </label>

              <a
                className="btn small"
                href={downloadUrl("/records/export-excel", exportParams)}
                target="_blank"
                rel="noreferrer"
              >
                Exportar Excel
              </a>
              <a className="btn small" href={downloadUrl("/records/export-pdf", exportParams)} target="_blank" rel="noreferrer">
                Exportar PDF
              </a>
            </div>
          </div>

          <div className="filters">
            <label className="field">
              Filtro por nombre
              <input
                className="input"
                value={filters.worker_name}
                onChange={(e) => setFilters({ ...filters, worker_name: e.target.value })}
              />
            </label>

            <label className="field">
              Filtro por fecha
              <input
                type="date"
                className="input"
                value={filters.work_date}
                onChange={(e) => setFilters({ ...filters, work_date: e.target.value })}
              />
            </label>

            <label className="field">
              Filtro por centro de costo
              <input
                className="input"
                value={filters.cost_center}
                onChange={(e) => setFilters({ ...filters, cost_center: e.target.value })}
              />
            </label>

            <div className="filterActions">
              <button className="btn small" onClick={() => load()} disabled={loading}>
                {loading ? "Cargando..." : "Aplicar filtros"}
              </button>
              <button
                className="btn ghost small"
                onClick={() => {
                  setFilters({ worker_name: "", work_date: "", cost_center: "" });
                  setTimeout(() => load(), 0);
                }}
              >
                Quitar filtros
              </button>
            </div>
          </div>

          <div className="tableWrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Fecha</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Almuerzo</th>
                  <th>Centro de costo</th>
                  <th>Descripción</th>
                  <th>Horas</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const totalHours = (r.total_minutes / 60).toFixed(2);
                  return (
                    <tr key={r.id}>
                      <td>{r.worker_name}</td>
                      <td>{r.work_date}</td>
                      <td>{fmtTime(r.entry_time)}</td>
                      <td>{fmtTime(r.exit_time)}</td>
                      <td>{r.lunch_minutes} min</td>
                      <td className="cellLong">{r.cost_center}</td>
                      <td className="cellLong">{r.description}</td>
                      <td>
                        <span className="pill">{totalHours}</span>
                      </td>
                      <td>
                        <div className="row">
                          <button className="btn ghost small" onClick={() => startEdit(r)}>
                            Editar
                          </button>
                          <button className="btn danger small" onClick={() => remove(r.id)}>
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!rows.length && (
                  <tr>
                    <td colSpan="9" className="empty">
                      No hay registros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="footNote">
            Nota contable básica: la app calcula <b>horas trabajadas</b> = (salida - entrada) - almuerzo, útil para costeo por centro de costo.
          </div>
        </section>
      </main>

      <footer className="footer">Hecho para empresa • CRUD + filtros + import/export • Base de datos compartida con PostgreSQL</footer>
    </div>
  );
}
