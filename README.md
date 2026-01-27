# APP-REGISTRO (Registro de Personal)

App web (empresa) para registrar jornadas del personal:
- Campos: **Nombre**, **Fecha**, **Entrada**, **Salida**, **Almuerzo** (30/60/90/120), **Centro de costo**, **Descripción**
- 3 filtros: por **nombre**, **fecha**, **centro de costo**
- CRUD completo (crear/editar/eliminar)
- Importar Excel (mapea columnas a los campos)
- Exportar a **Excel** y **PDF**
- Colores personalizables (tema guardado en el navegador)

## 1) Estructura
- `backend/` FastAPI + SQLModel (PostgreSQL recomendado para compartir)
- `frontend/` React + Vite

## 2) Requisitos
- Python 3.10+
- Node 18+
- (Recomendado) PostgreSQL en la nube: Supabase/Neon/Railway/Render

## 3) Backend (API)
### 3.1 Configurar variables
Copia `backend/.env.example` a `backend/.env` y ajusta:

- `DATABASE_URL=postgresql+psycopg://...`
- `CORS_ORIGINS=http://localhost:5173`

> Si NO pones PostgreSQL, el backend cae a sqlite local `dev.db` (solo para pruebas).

### 3.2 Instalar y correr
En una terminal:
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API: `http://localhost:8000`  
Swagger: `http://localhost:8000/docs`

## 4) Frontend (React)
En otra terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

App: `http://localhost:5173`

## 5) Plantilla Excel (IMPORTAR)
Tu Excel debe tener estas columnas EXACTAS:

- `worker_name`
- `work_date`
- `entry_time`
- `exit_time`
- `lunch_minutes`
- `cost_center`
- `description`

Formato recomendado:
- `work_date`: `YYYY-MM-DD`
- horas: `HH:MM`
- `lunch_minutes`: 30, 60, 90 o 120

## 6) Exportar (PDF y Excel)
Usa los botones. Exporta con los filtros aplicados (si filtras por nombre/fecha/centro de costo, se exporta solo esa vista).

## 7) Subir al GitHub que me pasaste
Tu repo: https://github.com/avileslucasluis-coder/APP-REGISTRO

Pasos (desde tu PC):
```bash
git clone https://github.com/avileslucasluis-coder/APP-REGISTRO.git
cd APP-REGISTRO

# copia aquí las carpetas backend/ y frontend/ (y este README)
git add .
git commit -m "Init: FastAPI + React registro personal (CRUD + filtros + import/export)"
git push
```

## 8) BD NO LOCAL (compartida)
Lo más práctico:
- Crea una DB Postgres (Supabase/Neon/Railway/Render)
- Copia la cadena de conexión y ponla en `backend/.env` como `DATABASE_URL`

Así, dos personas pueden usar la misma base sin estar en la misma PC.
