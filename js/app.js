import { initAuth } from "./auth.js";
import { initPwa } from "./pwa.js";
import { DEFAULT_CATALOG, formatRp, renderCatalog } from "./catalog.js";
import { syncFromGoogleSheet, submitToGoogleSheet } from "./sheets.js";
import {
  initMapPicker, invalidateMap, updateMapLinks, setActivePinMode,
  calculateRouteMetrics, searchMapLocations, snapGps
} from "./map.js";
import {
  generateOrderImage, downloadOrderJpg, saveJpgToGallery, sendJpgToWhatsApp
} from "./receipt.js";

const state = {
  catalog: JSON.parse(JSON.stringify(DEFAULT_CATALOG)),
  selectedKategori: "Paket Durasi",
  selectedDetail: "8 jam (Maks. 70 km)",
  selectedHarga: 475000,
  overtimeJam: 0,
  extraKm: 0,
  isMalam: false,
  isMenginap: false,
  tolRp: 0,
  includeTol: false,
  distAwalJemputKm: null,
  distJemputTujuanKm: null,
  durJemputTujuanMin: null,
  activePinMode: "awal",
  coords: { awal: null, jemput: null, tujuan: null },
  lastImageBlob: null,
  lastJpgBlob: null,
  lastJpgDataUrl: "",
  lastOrderText: ""
};

let searchTimer = null;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("opacity-0");
  setTimeout(() => el.classList.add("opacity-0"), 2800);
}

function switchTab(tabKey) {
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const active = btn.dataset.tab === tabKey;
    btn.classList.toggle("tab-active", active);
    btn.classList.toggle("tab-inactive", !active);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `panel-${tabKey}`);
  });
  if (tabKey === "pesan") invalidateMap();
}

function updateSummary() {
  document.getElementById("selected-paket-label").textContent = `${state.selectedKategori} • ${state.selectedDetail}`;
  document.getElementById("selected-paket-price").textContent = `Harga Dasar: ${formatRp(state.selectedHarga)}`;

  const extraCost =
    (state.overtimeJam * 60000) +
    (state.extraKm * 3500) +
    (state.isMalam ? 50000 : 0) +
    (state.isMenginap ? 200000 : 0) +
    (state.includeTol ? state.tolRp : 0);

  document.getElementById("total-estimasi").textContent = formatRp(state.selectedHarga + extraCost);
  document.getElementById("val-ot").textContent = String(state.overtimeJam);
}

function selectPackage(kategori, detail, harga) {
  state.selectedKategori = kategori;
  state.selectedDetail = detail;
  state.selectedHarga = harga;
  updateSummary();
  switchTab("pesan");
}

async function handleOrderSubmit(e) {
  e.preventDefault();
  const nama = document.getElementById("input-nama").value.trim();
  const jemput = document.getElementById("input-jemput").value.trim();
  if (!nama || !jemput) {
    showToast("Mohon isi Nama dan Lokasi Penjemputan");
    return;
  }

  const biayaTambahan =
    (state.overtimeJam * 60000) +
    (state.extraKm * 3500) +
    (state.isMalam ? 50000 : 0) +
    (state.isMenginap ? 200000 : 0) +
    (state.includeTol ? state.tolRp : 0);

  await submitToGoogleSheet({
    nama_pelanggan: nama,
    no_whatsapp: document.getElementById("input-wa").value.trim(),
    kategori_paket: state.selectedKategori,
    detail_paket: state.selectedDetail,
    tanggal_pakai: document.getElementById("input-tanggal").value,
    jam_jemput: document.getElementById("input-jam").value,
    titik_awal: document.getElementById("input-awal").value.trim(),
    lokasi_jemput: jemput,
    tujuan: document.getElementById("input-tujuan").value.trim(),
    harga_paket: state.selectedHarga,
    biaya_tambahan: biayaTambahan,
    catatan: document.getElementById("input-catatan").value.trim()
  });

  generateOrderImage(state);
  setTimeout(() => sendJpgToWhatsApp(state, "admin", showToast), 180);
}

function initApp() {
  initAuth(invalidateMap, showToast);
  initPwa(showToast);
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });
  document.getElementById("btn-sync").addEventListener("click", () => {
    syncFromGoogleSheet(state, () => renderCatalog(state, selectPackage), showToast);
  });
  document.getElementById("btn-ot-minus").addEventListener("click", () => {
    if (state.overtimeJam > 0) { state.overtimeJam--; updateSummary(); }
  });
  document.getElementById("btn-ot-plus").addEventListener("click", () => {
    state.overtimeJam++; updateSummary();
  });
  document.getElementById("input-extra-km").addEventListener("input", (e) => {
    state.extraKm = Math.max(0, parseInt(e.target.value, 10) || 0);
    updateSummary();
  });
  document.getElementById("chk-malam").addEventListener("change", (e) => {
    state.isMalam = e.target.checked; updateSummary();
  });
  document.getElementById("chk-menginap").addEventListener("change", (e) => {
    state.isMenginap = e.target.checked; updateSummary();
  });
  document.getElementById("input-tol").addEventListener("input", (e) => {
    state.tolRp = Math.max(0, parseInt(e.target.value, 10) || 0);
    updateSummary();
  });
  document.getElementById("chk-include-tol").addEventListener("change", (e) => {
    state.includeTol = e.target.checked; updateSummary();
  });
  ["input-awal", "input-jemput", "input-tujuan"].forEach((id) => {
    document.getElementById(id).addEventListener("input", () => updateMapLinks(state));
  });
  document.querySelectorAll(".pin-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => setActivePinMode(state, btn.dataset.pin));
  });
  document.getElementById("btn-gps").addEventListener("click", () => snapGps(state, updateSummary, showToast));
  document.getElementById("btn-calc-route").addEventListener("click", () => calculateRouteMetrics(state, updateSummary, showToast));

  const mapSearchInput = document.getElementById("map-search-input");
  mapSearchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => searchMapLocations(state, mapSearchInput.value.trim(), updateSummary, showToast), 450);
  });
  mapSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      clearTimeout(searchTimer);
      searchMapLocations(state, mapSearchInput.value.trim(), updateSummary, showToast);
    }
  });
  document.getElementById("btn-map-search").addEventListener("click", () => {
    clearTimeout(searchTimer);
    searchMapLocations(state, mapSearchInput.value.trim(), updateSummary, showToast);
  });

  document.getElementById("btn-preview-img").addEventListener("click", () => {
    generateOrderImage(state);
    showToast("Gambar ringkasan pesanan berhasil dibuat");
  });
  document.getElementById("btn-save-gallery").addEventListener("click", () => saveJpgToGallery(state, showToast));
  document.getElementById("btn-download-img").addEventListener("click", () => downloadOrderJpg(state, showToast));
  document.getElementById("btn-wa-customer").addEventListener("click", () => sendJpgToWhatsApp(state, "customer", showToast));
  document.getElementById("btn-wa-admin").addEventListener("click", () => sendJpgToWhatsApp(state, "admin", showToast));
  document.getElementById("booking-form").addEventListener("submit", handleOrderSubmit);

  try { initMapPicker(state, updateSummary, showToast); } catch (_e) {}
  renderCatalog(state, selectPackage);
  updateSummary();
  updateMapLinks(state);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
