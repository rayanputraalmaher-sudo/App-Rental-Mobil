export const DEFAULT_CATALOG = {
  durasi: [
    { id: "D1", durasi: "3 jam", maksJarak: 25, harga: 275000 },
    { id: "D2", durasi: "4 jam", maksJarak: 35, harga: 325000 },
    { id: "D3", durasi: "6 jam", maksJarak: 50, harga: 400000 },
    { id: "D4", durasi: "8 jam", maksJarak: 70, harga: 475000 },
    { id: "D5", durasi: "10 jam", maksJarak: 85, harga: 550000 },
    { id: "D6", durasi: "12 jam", maksJarak: 100, harga: 600000 },
    { id: "D7", durasi: "14 jam", maksJarak: 120, harga: 700000 },
    { id: "D8", durasi: "18 jam", maksJarak: 150, harga: 800000 }
  ],
  dropOff: [
    { id: "DO1", jarak: "0–15 km", harga: 250000 },
    { id: "DO2", jarak: "16–30 km", harga: 350000 },
    { id: "DO3", jarak: "31–50 km", harga: 500000 },
    { id: "DO4", jarak: "51–75 km", harga: 700000 },
    { id: "DO5", jarak: "76–100 km", harga: 900000 },
    { id: "DO6", jarak: "101–150 km", harga: 1200000 }
  ],
  pulangPergi: [
    { id: "PP1", jarak: "0–15 km", harga: 400000 },
    { id: "PP2", jarak: "16–30 km", harga: 500000 },
    { id: "PP3", jarak: "31–50 km", harga: 650000 },
    { id: "PP4", jarak: "51–75 km", harga: 800000 },
    { id: "PP5", jarak: "76–100 km", harga: 1000000 },
    { id: "PP6", jarak: "101–150 km", harga: 1300000 }
  ],
  biayaTambahan: [
    { ket: "Overtime per jam", tarif: "Rp60.000" },
    { ket: "Tambahan jarak (per km)", tarif: "Rp3.500/km" },
    { ket: "Penggunaan malam (22.00–05.00)", tarif: "Rp50.000" },
    { ket: "Sopir menginap", tarif: "Rp200.000/malam" },
    { ket: "Penjemputan di luar radius 10 km", tarif: "Menyesuaikan jarak" }
  ]
};

export const formatRp = (num) => "Rp" + Number(num || 0).toLocaleString("id-ID");

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined) return "-";
  const m = Math.round(minutes);
  if (m < 60) return `${m} mnt`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h} jam ${rem} mnt` : `${h} jam`;
}

export function renderCatalog(state, onSelectPackage) {
  const durasiEl = document.getElementById("list-durasi");
  durasiEl.innerHTML = "";
  state.catalog.durasi.forEach((p) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "w-full text-left bg-[#151e32] hover:bg-slate-800/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between transition";
    card.innerHTML = `
      <div>
        <p class="text-base font-bold text-white">${p.durasi}</p>
        <p class="text-xs text-slate-400">Maks. ${p.maksJarak} km</p>
      </div>
      <span class="text-base font-extrabold text-[#ffd166]">${formatRp(p.harga)}</span>
    `;
    card.addEventListener("click", () => onSelectPackage("Paket Durasi", `${p.durasi} (Maks. ${p.maksJarak} km)`, p.harga));
    durasiEl.appendChild(card);
  });

  document.getElementById("list-biaya").innerHTML = state.catalog.biayaTambahan.map((b) => `
    <div class="px-4 py-3 flex items-center justify-between gap-2 text-xs">
      <span class="text-slate-200">${b.ket}</span>
      <span class="font-bold text-[#ffd166] shrink-0">${b.tarif}</span>
    </div>
  `).join("");

  renderDistanceList("list-dropoff", state.catalog.dropOff, "Drop Off", onSelectPackage);
  renderDistanceList("list-pp", state.catalog.pulangPergi, "Pulang-Pergi", onSelectPackage);
}

function renderDistanceList(containerId, items, kategoriLabel, onSelectPackage) {
  const el = document.getElementById(containerId);
  el.innerHTML = "";
  items.forEach((p) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "w-full text-left bg-[#151e32] hover:bg-slate-800/90 border border-slate-800 rounded-xl p-4 flex items-center justify-between transition";
    card.innerHTML = `
      <span class="text-base font-bold text-white">${p.jarak}</span>
      <span class="text-base font-extrabold text-[#ffd166]">${formatRp(p.harga)}</span>
    `;
    card.addEventListener("click", () => onSelectPackage(kategoriLabel, p.jarak, p.harga));
    el.appendChild(card);
  });
}
