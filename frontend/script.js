const API = "http://localhost:3000";

function authFetch(url, options = {}){
  const token = localStorage.getItem("token");
  options.headers = options.headers || {};
  if (token) options.headers["Authorization"] = "Bearer " + token;
  options.headers["Content-Type"] = options.headers["Content-Type"] || "application/json";
  return fetch(API + url, options);
}

// Register page
document.addEventListener("DOMContentLoaded", ()=>{
  const formReg = document.getElementById("formRegisterPage");
  if (formReg){
    formReg.addEventListener("submit", async (e)=>{
      e.preventDefault();
      const nome = document.getElementById("regNome").value;
      const email = document.getElementById("regEmail").value;
      const password = document.getElementById("regPass").value;
      const res = await fetch(API + "/register", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ nome, email, password })
      });
      const msg = document.getElementById("regMsg");
      if (res.ok){
        msg.innerHTML = '<div class="alert alert-success">Conta criada. Redirecionando para login...</div>';
        setTimeout(()=> location.href = "login.html", 1200);
      } else {
        const e = await res.json();
        msg.innerHTML = '<div class="alert alert-danger">Erro: '+(e.error || 'não foi possível')+'</div>';
      }
    });
  }

  const formLogin = document.getElementById("formLoginPage");
  if (formLogin){
    formLogin.addEventListener("submit", async (e)=>{
      e.preventDefault();
      const email = document.getElementById("loginEmail").value;
      const password = document.getElementById("loginPass").value;
      const res = await fetch(API + "/login", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({ email, password })
      });
      const msg = document.getElementById("loginMsg");
      if (res.ok){
        const data = await res.json();
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        location.href = "lembretes.html";
      } else {
        const e = await res.json();
        msg.innerHTML = '<div class="alert alert-danger">Erro: '+(e.error || 'credenciais inválidas')+'</div>';
      }
    });
  }

  // Lembretes page logic
  const formL = document.getElementById("formLembretePage");
  if (formL){
    const user = JSON.parse(localStorage.getItem("user") || "null");
    if (!user) { location.href = "login.html"; return; }
    document.getElementById("userInfo").textContent = user.nome + " ("+user.email+")";
    document.getElementById("btnLogout").addEventListener("click", ()=>{
      localStorage.removeItem("token"); localStorage.removeItem("user"); location.href = "login.html";
    });

    listarLembretes();
    formL.addEventListener("submit", async (e)=>{
      e.preventDefault();
      const id = document.getElementById("lembreteId").value;
      const titulo = document.getElementById("titulo").value;
      const descricao = document.getElementById("descricao").value;
      const dataVal = document.getElementById("data").value || null;
      if (id){
        await authFetch("/lembretes/" + id, { method: "PUT", body: JSON.stringify({ titulo, descricao, data: dataVal }) });
      } else {
        await authFetch("/lembretes", { method: "POST", body: JSON.stringify({ titulo, descricao, data: dataVal }) });
      }
      limparForm();
      listarLembretes();
    });
    document.getElementById("btnLimpar").addEventListener("click", limparForm);
  }
});

async function listarLembretes(){
  const res = await authFetch("/lembretes");
  if (res.status === 401) { localStorage.removeItem("token"); localStorage.removeItem("user"); location.href = "login.html"; return; }
  const data = await res.json();
  const lista = document.getElementById("lista");
  if (!lista) return;
  lista.innerHTML = "";
  data.forEach(l => {
    const col = document.createElement("div");
    col.className = "col-12";
    col.innerHTML = `
      <div class="card p-3 d-flex flex-row align-items-center justify-content-between">
        <div>
          <div class="fw-bold">${escapeHtml(l.titulo)}</div>
          <div class="small-muted">${escapeHtml(l.descricao || "")}</div>
          <div class="lembrete-data">${l.data || ""}</div>
        </div>
        <div class="ms-3">
          <button class="btn btn-sm btn-outline-primary" onclick="editar(${l.id})">Editar</button>
          <button class="btn btn-sm btn-outline-danger" onclick="remover(${l.id})">Excluir</button>
        </div>
      </div>`;
    lista.appendChild(col);
  });
}

function escapeHtml(str){ return String(str).replace(/[&<>"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' })[c]); }

async function editar(id){
  const res = await authFetch("/lembretes");
  const data = await res.json();
  const l = data.find(x=>x.id===id);
  if(!l) return alert("Lembrete não encontrado");
  document.getElementById("lembreteId").value = l.id;
  document.getElementById("titulo").value = l.titulo;
  document.getElementById("descricao").value = l.descricao;
  document.getElementById("data").value = l.data || "";
  window.scrollTo({top:0, behavior:"smooth"});
}

async function remover(id){
  if(!confirm("Excluir lembrete?")) return;
  await authFetch("/lembretes/" + id, { method: "DELETE" });
  listarLembretes();
}

function limparForm(){
  document.getElementById("lembreteId").value = "";
  document.getElementById("titulo").value = "";
  document.getElementById("descricao").value = "";
  document.getElementById("data").value = "";
}

// quote loader used by pages
async function carregarCitacao(){
  const el = document.getElementById("citacao");
  if (!el) return;
  el.textContent = "Organize suas atividades e vença o semestre!";
}