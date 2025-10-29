const express = require("express");
const cors = require("cors");
const db = require("./database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "troquesecreta_exemplo";
const SALT_ROUNDS = 10;

app.use(cors());
app.use(express.json());

function authMiddleware(req, res, next){
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: "Authorization header missing" });
  const parts = auth.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer") return res.status(401).json({ error: "Invalid Authorization format" });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { id, email }
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// Register
app.post("/register", async (req, res) => {
  const { nome, email, password } = req.body;
  if (!email || !password || !nome) return res.status(400).json({ error: "nome, email e password são obrigatórios" });
  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const sql = "INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)";
    db.run(sql, [nome, email, hash], function(err){
      if (err) {
        if (err.message && err.message.includes("UNIQUE")) return res.status(400).json({ error: "Email já cadastrado" });
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID });
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "email e password necessários" });
  db.get("SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?", [email], async (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(401).json({ error: "Usuário não encontrado" });
    const ok = await bcrypt.compare(password, row.senha_hash);
    if (!ok) return res.status(401).json({ error: "Senha inválida" });
    const token = jwt.sign({ id: row.id, email: row.email, nome: row.nome }, JWT_SECRET, { expiresIn: "8h" });
    res.json({ token, user: { id: row.id, nome: row.nome, email: row.email } });
  });
});

// Lembretes routes (protected)
app.get("/lembretes", authMiddleware, (req, res) => {
  const uid = req.user.id;
  const sql = "SELECT id, titulo, descricao, data FROM lembretes WHERE usuario_id = ? ORDER BY date(data) ASC, id DESC";
  db.all(sql, [uid], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post("/lembretes", authMiddleware, (req, res) => {
  const uid = req.user.id;
  const { titulo, descricao, data } = req.body;
  const sql = "INSERT INTO lembretes (usuario_id, titulo, descricao, data) VALUES (?, ?, ?, ?)";
  db.run(sql, [uid, titulo, descricao, data], function(err){
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: this.lastID });
  });
});

app.put("/lembretes/:id", authMiddleware, (req, res) => {
  const uid = req.user.id;
  const { id } = req.params;
  const { titulo, descricao, data } = req.body;
  // ensure the lembrete belongs to user
  db.get("SELECT usuario_id FROM lembretes WHERE id = ?", [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Lembrete não encontrado" });
    if (row.usuario_id !== uid) return res.status(403).json({ error: "Não autorizado" });
    db.run("UPDATE lembretes SET titulo=?, descricao=?, data=? WHERE id=?", [titulo, descricao, data, id], function(err){
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    });
  });
});

app.delete("/lembretes/:id", authMiddleware, (req, res) => {
  const uid = req.user.id;
  const { id } = req.params;
  db.get("SELECT usuario_id FROM lembretes WHERE id = ?", [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Lembrete não encontrado" });
    if (row.usuario_id !== uid) return res.status(403).json({ error: "Não autorizado" });
    db.run("DELETE FROM lembretes WHERE id = ?", [id], function(err){
      if (err) return res.status(500).json({ error: err.message });
      res.json({ deleted: this.changes });
    });
  });
});

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));