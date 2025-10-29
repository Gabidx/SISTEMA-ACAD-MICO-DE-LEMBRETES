# Sistema de Lembretes Acadêmico com login

Projeto demo com autenticação (JWT) e lembretes separados por usuário usando **SQLite**.

## Estrutura
- `frontend/` - páginas estáticas: `register.html`, `login.html`, `lembretes.html`, `style.css`, `script.js`
- `backend/` - servidor Node.js (Express) e banco SQLite (`database.sqlite`)

## Como instalar e executar

1. Abra um terminal na pasta `backend`:
```bash
cd backend
npm install
```

Dependências principais: `express`, `sqlite3`, `bcrypt`, `jsonwebtoken`, `cors`.

2. Inicie o servidor:

 node server.js

3. Abra os arquivos estáticos em um navegador (ou sirva `frontend/` com um servidor estático):
- `frontend/register.html` — criar conta
- `frontend/login.html` — login
- `frontend/lembretes.html` — painel (requer login)

