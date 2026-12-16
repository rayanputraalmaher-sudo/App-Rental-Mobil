import { APP_CONFIG } from "./config.js";

export async function syncFromGoogleSheet(state, onSuccess, showToast) {
  if (!APP_CONFIG.appsScriptUrl) {
    showToast("Menggunakan tarif lokal (URL Apps Script belum diisi)");
    return;
  }
  try {
    const res = await fetch(APP_CONFIG.appsScriptUrl);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data.paket_durasi) && data.paket_durasi.length) {
      state.catalog.durasi = data.paket_durasi.map((r) => ({
        id: r.ID_Paket, durasi: r.Durasi, maksJarak: Number(r.Maks_Jarak_Km), harga: Number(r.Harga_Rp)
      }));
    }
    if (Array.isArray(data.paket_dropoff) && data.paket_dropoff.length) {
      state.catalog.dropOff = data.paket_dropoff.map((r) => ({
        id: r.ID_Paket, jarak: r.Jarak_Satu_Arah, harga: Number(r.Harga_Rp)
      }));
    }
    if (Array.isArray(data.paket_pulang_pergi) && data.paket_pulang_pergi.length) {
      state.catalog.pulangPergi = data.paket_pulang_pergi.map((r) => ({
        id: r.ID_Paket, jarak: r.Jarak_Satu_Arah, harga: Number(r.Harga_Rp)
      }));
    }
    onSuccess();
    showToast("Tarif berhasil disinkronkan dari Google Sheet");
  } catch (_err) {
    showToast("Gagal sinkronisasi, menggunakan tarif lokal");
  }
}

export async function submitToGoogleSheet(payload) {
  if (!APP_CONFIG.appsScriptUrl) return;
  try {
    await fetch(APP_CONFIG.appsScriptUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (_err) {
    // Tetap lanjut ke WhatsApp meskipun offline
  }
}
