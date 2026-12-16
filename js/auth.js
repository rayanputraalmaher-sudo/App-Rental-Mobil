export function initAuth(onEnterApp, showToast) {
  const loginScreen = document.getElementById("login-screen");
  const appShell = document.getElementById("app-shell");

  function enter(nama, wa) {
    if (nama) document.getElementById("input-nama").value = nama;
    if (wa) document.getElementById("input-wa").value = wa;
    try { localStorage.setItem("rtr_user", JSON.stringify({ nama: nama || "", wa: wa || "" })); } catch (_e) {}
    loginScreen.classList.add("hidden");
    appShell.classList.remove("hidden");
    if (onEnterApp) onEnterApp();
  }

  function logout() {
    try { localStorage.removeItem("rtr_user"); } catch (_e) {}
    appShell.classList.add("hidden");
    loginScreen.classList.remove("hidden");
  }

  function submitLogin() {
    const n = document.getElementById("login-nama").value.trim();
    const w = document.getElementById("login-wa").value.trim();
    if (!n) { if (showToast) showToast("Isi Nama Lengkap terlebih dahulu"); return; }
    if (!w) { if (showToast) showToast("Isi No. WhatsApp terlebih dahulu"); return; }
    enter(n, w);
  }

  const btnSubmit = document.getElementById("btn-login-submit");
  if (btnSubmit) btnSubmit.addEventListener("click", submitLogin);
  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    submitLogin();
  });
  document.getElementById("btn-guest-login").addEventListener("click", () => enter("", ""));
  document.getElementById("btn-logout").addEventListener("click", logout);

  try {
    const saved = JSON.parse(localStorage.getItem("rtr_user") || "null");
    if (saved && saved.nama) enter(saved.nama, saved.wa);
  } catch (_e) {}
}
