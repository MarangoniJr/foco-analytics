# FOCO Analytics

SaaS para embedar paineis Power BI para clientes externos, com acesso controlado por
perfis (roles) e grupos. Esta e a fundacao do projeto: login, cadastro de usuarios pelo
admin e gestao de papeis/grupos.

- `backend/` — Python + FastAPI (controla toda a logica/auth). Postgres (hospedado no
  Supabase) usado apenas como storage, via SQLAlchemy + Alembic.
- `frontend/` — React + Vite + TypeScript + Tailwind + shadcn/ui, tema vermelho.

## Backend

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate   # Windows (Git Bash); no PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt

cp .env.example .env
# edite .env com a connection string do Postgres do Supabase e um JWT_SECRET_KEY forte
# gerar secret: python -c "import secrets; print(secrets.token_urlsafe(64))"

alembic upgrade head      # cria as tabelas no Postgres do Supabase
python -m app.seed         # cria permissions, role "admin" e o primeiro superadmin

uvicorn app.main:app --reload   # http://localhost:8000/docs
```

## Frontend

Requer Node.js 18+ (nao verificado automaticamente neste ambiente — instale antes de rodar).

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:8000
npm run dev              # http://localhost:5173
npm run build             # build de producao
```

## Fluxo de teste

1. Suba o backend com `.env` apontando para o Postgres do Supabase e rode as migrations + seed.
2. Suba o frontend.
3. Faca login em `/login` com o email/senha definidos em `SUPERADMIN_EMAIL`/`SUPERADMIN_PASSWORD`.
4. Acesse `/admin` para cadastrar usuarios, papeis e grupos de acesso.
