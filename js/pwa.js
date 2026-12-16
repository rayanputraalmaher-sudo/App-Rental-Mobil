export function initPwa(showToast) {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  async function install() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    } else {
      showToast("Di Chrome HP: ketuk menu ⋮ pojok kanan atas lalu pilih 'Tambahkan ke layar utama' / 'Install app'");
    }
  }

  document.getElementById("btn-install-login").addEventListener("click", install);
  document.getElementById("btn-install-app").addEventListener("click", install);
}
