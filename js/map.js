import { formatDuration } from "./catalog.js";

let mapInstance = null;
const markers = { awal: null, jemput: null, tujuan: null };
let routeLine = null;

export function invalidateMap() {
  if (mapInstance) setTimeout(() => mapInstance.invalidateSize(), 120);
}

export function pointParam(state, key, textFallback) {
  const c = state.coords[key];
  if (c) return `${c.lat.toFixed(6)},${c.lon.toFixed(6)}`;
  return textFallback || "";
}

export function buildSearchUrl(state, query, key) {
  const p = key ? pointParam(state, key, query) : query;
  if (!p) return "https://www.google.com/maps";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p)}`;
}

export function buildRouteUrl(state, awal, jemput, tujuan) {
  const points = [
    pointParam(state, "awal", awal),
    pointParam(state, "jemput", jemput),
    pointParam(state, "tujuan", tujuan)
  ].filter(Boolean);
  if (points.length < 2) return buildSearchUrl(state, points[0] || "");
  const origin = encodeURIComponent(points[0]);
  const destination = encodeURIComponent(points[points.length - 1]);
  if (points.length === 3) {
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&waypoints=${encodeURIComponent(points[1])}&destination=${destination}`;
  }
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
}

export function updateMapLinks(state) {
  const awal = document.getElementById("input-awal").value.trim();
  const jemput = document.getElementById("input-jemput").value.trim();
  const tujuan = document.getElementById("input-tujuan").value.trim();
  document.getElementById("link-map-awal").href = buildSearchUrl(state, awal, "awal");
  document.getElementById("link-map-jemput").href = buildSearchUrl(state, jemput, "jemput");
  document.getElementById("link-map-tujuan").href = buildSearchUrl(state, tujuan, "tujuan");
  document.getElementById("link-map-rute").href = buildRouteUrl(state, awal, jemput, tujuan);
}

export function setActivePinMode(state, mode) {
  state.activePinMode = mode;
  const colors = { awal: "bg-blue-600", jemput: "bg-emerald-600", tujuan: "bg-[#e6213a]" };
  document.querySelectorAll(".pin-mode-btn").forEach((btn) => {
    const isSel = btn.dataset.pin === mode;
    btn.className = `pin-mode-btn text-[11px] font-bold py-1.5 px-2 rounded-lg transition ${isSel ? colors[mode] + " text-white" : "bg-slate-800 text-slate-300"}`;
  });
}

async function geocodeAddress(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=id&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "Accept": "application/json" } });
  if (!res.ok) throw new Error("Geocode gagal");
  const data = await res.json();
  return data.length ? { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) } : null;
}

async function reverseGeocode(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    const res = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!res.ok) throw new Error("Reverse failed");
    const data = await res.json();
    return data.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  } catch (_err) {
    return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  }
}

async function getOsrmRoute(p1, p2) {
  const url = `https://router.project-osrm.org/route/v1/driving/${p1.lon},${p1.lat};${p2.lon},${p2.lat}?overview=false`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Routing gagal");
  const data = await res.json();
  if (!data.routes || !data.routes.length) return null;
  return {
    km: Math.round((data.routes[0].distance / 1000) * 10) / 10,
    minutes: Math.round(data.routes[0].duration / 60)
  };
}

function estimateJabodetabekToll(awal, jemput, tujuan, kmTotal) {
  const text = `${awal} ${jemput} ${tujuan}`.toLowerCase();
  let tol = 0;
  const ruas = [];
  if (/(bandara|soetta|soekarno|cengkareng)/.test(text)) { tol += 8500; ruas.push("Sedyatmo"); }
  if (/(tangerang|bsd|serpong|alam sutera|karawaci|cikupa)/.test(text)) {
    const isSerpong = /(serpong|bsd)/.test(text);
    tol += isSerpong ? 21500 : 8500;
    ruas.push(isSerpong ? "Kunciran-Serpong" : "Jkt-Tangerang");
  }
  if (/(bogor|sentul|cibubur|depok|cibinong)/.test(text)) { tol += 15000; ruas.push("Jagorawi"); }
  if (/(bekasi|cikarang|karawang|tambun|cibitung)/.test(text)) { tol += 27000; ruas.push("Jkt-Cikampek"); }
  if (tol === 0 && kmTotal > 10) {
    tol = kmTotal <= 25 ? 11000 : 17000;
    ruas.push(kmTotal <= 25 ? "Dalam Kota" : "JORR");
  }
  return { tol, ruas };
}

export async function calculateRouteMetrics(state, updateSummary, showToast) {
  const awal = document.getElementById("input-awal").value.trim();
  const jemput = document.getElementById("input-jemput").value.trim();
  const tujuan = document.getElementById("input-tujuan").value.trim();
  const statusEl = document.getElementById("route-status");

  if (!jemput) {
    showToast("Isi Lokasi Penjemputan terlebih dahulu");
    return;
  }

  statusEl.textContent = "Menghitung...";
  try {
    const [geoAwal, geoJemput, geoTujuan] = await Promise.all([
      state.coords.awal ? Promise.resolve(state.coords.awal) : (awal ? geocodeAddress(awal) : Promise.resolve(null)),
      state.coords.jemput ? Promise.resolve(state.coords.jemput) : geocodeAddress(jemput),
      state.coords.tujuan ? Promise.resolve(state.coords.tujuan) : (tujuan ? geocodeAddress(tujuan) : Promise.resolve(null))
    ]);

    if (!geoJemput) {
      statusEl.textContent = "Alamat jemput tidak ditemukan";
      showToast("Alamat penjemputan kurang spesifik, coba tambahkan nama kota");
      return;
    }

    if (geoAwal) {
      const r1 = await getOsrmRoute(geoAwal, geoJemput);
      if (r1) {
        state.distAwalJemputKm = r1.km;
        document.getElementById("metric-awal-jemput").textContent = `${r1.km} km (${formatDuration(r1.minutes)})${r1.km > 10 ? " (>10 km)" : ""}`;
      }
    } else {
      state.distAwalJemputKm = null;
      document.getElementById("metric-awal-jemput").textContent = "Titik awal kosong";
    }

    if (geoTujuan) {
      const r2 = await getOsrmRoute(geoJemput, geoTujuan);
      if (r2) {
        state.distJemputTujuanKm = r2.km;
        state.durJemputTujuanMin = r2.minutes;
        document.getElementById("metric-jemput-tujuan").textContent = `${r2.km} km (${formatDuration(r2.minutes)})`;
      }
    } else {
      state.distJemputTujuanKm = null;
      state.durJemputTujuanMin = null;
      document.getElementById("metric-jemput-tujuan").textContent = "Tujuan kosong";
    }

    const kmTotal = (state.distAwalJemputKm || 0) + (state.distJemputTujuanKm || 0);
    const est = estimateJabodetabekToll(awal, jemput, tujuan, kmTotal);
    state.tolRp = est.tol;
    document.getElementById("input-tol").value = est.tol;
    document.getElementById("toll-note").textContent = est.ruas.length
      ? `Perkiraan ruas: ${est.ruas.join(" + ")} (dapat diedit)`
      : "Tol & parkir terpisah (dapat diedit)";

    statusEl.textContent = "Selesai";
    updateSummary();
  } catch (_err) {
    statusEl.textContent = "Gagal menghitung otomatis";
    showToast("Gagal menghitung rute otomatis, silakan isi tol secara manual");
  }
}

function createColoredIcon(hexColor, label) {
  return window.L.divIcon({
    className: "custom-pin",
    html: `<div style="background:${hexColor};color:#fff;font-weight:800;font-size:11px;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.5);">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
}

function drawRoutePreview(state) {
  const pts = ["awal", "jemput", "tujuan"]
    .map((k) => state.coords[k])
    .filter(Boolean)
    .map((c) => [c.lat, c.lon]);
  if (routeLine) { mapInstance.removeLayer(routeLine); routeLine = null; }
  if (pts.length >= 2) {
    routeLine = window.L.polyline(pts, { color: "#ffd166", weight: 4, dashArray: "6, 6" }).addTo(mapInstance);
  }
}

export async function setPinLocation(state, mode, lat, lon, updateSummary, showToast) {
  state.coords[mode] = { lat, lon };
  const meta = {
    awal: { color: "#2563eb", badge: "1", inputId: "input-awal", next: "jemput" },
    jemput: { color: "#16a34a", badge: "2", inputId: "input-jemput", next: "tujuan" },
    tujuan: { color: "#e6213a", badge: "3", inputId: "input-tujuan", next: null }
  }[mode];

  if (markers[mode]) {
    markers[mode].setLatLng([lat, lon]);
  } else {
    markers[mode] = window.L.marker([lat, lon], {
      draggable: true,
      icon: createColoredIcon(meta.color, meta.badge)
    }).addTo(mapInstance);
    markers[mode].on("dragend", async (ev) => {
      const pos = ev.target.getLatLng();
      await setPinLocation(state, mode, pos.lat, pos.lng, updateSummary, showToast);
    });
  }

  const inputEl = document.getElementById(meta.inputId);
  inputEl.value = `${lat.toFixed(5)}, ${lon.toFixed(5)} (memuat alamat...)`;
  updateMapLinks(state);

  inputEl.value = await reverseGeocode(lat, lon);
  updateMapLinks(state);
  drawRoutePreview(state);

  if (state.coords.jemput) calculateRouteMetrics(state, updateSummary, showToast);
  if (meta.next && !state.coords[meta.next]) setActivePinMode(state, meta.next);
}

export async function searchMapLocations(state, query, updateSummary, showToast) {
  const box = document.getElementById("map-search-results");
  if (!query || query.length < 3) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  box.innerHTML = `<div class="px-3 py-2 text-xs text-slate-400">Mencari lokasi...</div>`;
  box.classList.remove("hidden");
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { "Accept": "application/json" } });
    if (!res.ok) throw new Error("Search failed");
    const items = await res.json();
    if (!items.length) {
      box.innerHTML = `<div class="px-3 py-2 text-xs text-slate-400">Lokasi tidak ditemukan. Coba kata kunci lain.</div>`;
      return;
    }
    box.innerHTML = "";
    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800 transition";
      btn.textContent = item.display_name;
      btn.addEventListener("click", () => {
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        box.classList.add("hidden");
        document.getElementById("map-search-input").value = "";
        if (mapInstance) mapInstance.setView([lat, lon], 15);
        setPinLocation(state, state.activePinMode, lat, lon, updateSummary, showToast);
      });
      box.appendChild(btn);
    });
  } catch (_err) {
    box.innerHTML = `<div class="px-3 py-2 text-xs text-rose-400">Gagal mencari lokasi.</div>`;
  }
}

export function initMapPicker(state, updateSummary, showToast) {
  if (typeof window.L === "undefined") return;
  mapInstance = window.L.map("map-picker").setView([-6.2088, 106.8456], 11);
  window.L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    attribution: "Tiles &copy; Esri"
  }).addTo(mapInstance);

  mapInstance.on("click", (e) => {
    setPinLocation(state, state.activePinMode, e.latlng.lat, e.latlng.lng, updateSummary, showToast);
  });
}

export function snapGps(state, updateSummary, showToast) {
  if (!navigator.geolocation) {
    showToast("GPS tidak didukung di browser ini");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      if (mapInstance) mapInstance.setView([latitude, longitude], 14);
      setPinLocation(state, state.activePinMode, latitude, longitude, updateSummary, showToast);
    },
    () => showToast("Izin lokasi GPS ditolak atau tidak tersedia")
  );
}
