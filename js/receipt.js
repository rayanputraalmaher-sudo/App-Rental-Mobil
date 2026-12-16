import { APP_CONFIG } from "./config.js";
import { formatRp, formatDuration } from "./catalog.js";
import { buildRouteUrl } from "./map.js";

function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || "-").split(/\s+/);
  let line = "";
  let linesDrawn = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
      linesDrawn++;
      line = words[i];
      if (maxLines && linesDrawn >= maxLines - 1) {
        let trimmed = words.slice(i).join(" ");
        while (ctx.measureText(trimmed + "...").width > maxWidth && trimmed.length > 3) {
          trimmed = trimmed.slice(0, -1);
        }
        ctx.fillText(trimmed + "...", x, y + linesDrawn * lineHeight);
        return linesDrawn + 1;
      }
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, y + linesDrawn * lineHeight); linesDrawn++; }
  return linesDrawn;
}

export function buildOrderText(state) {
  const nama = document.getElementById("input-nama").value.trim() || "-";
  const tanggal = document.getElementById("input-tanggal").value || "-";
  const jam = document.getElementById("input-jam").value || "-";
  const awal = document.getElementById("input-awal").value.trim();
  const jemput = document.getElementById("input-jemput").value.trim() || "-";
  const tujuan = document.getElementById("input-tujuan").value.trim();
  const catatan = document.getElementById("input-catatan").value.trim();
  const ruteUrl = buildRouteUrl(state, awal, jemput, tujuan);
  const biayaTambahan =
    (state.overtimeJam * 60000) +
    (state.extraKm * 3500) +
    (state.isMalam ? 50000 : 0) +
    (state.isMenginap ? 200000 : 0) +
    (state.includeTol ? state.tolRp : 0);
  const total = state.selectedHarga + biayaTambahan;

  return [
    `Halo, berikut ringkasan pesanan ${APP_CONFIG.businessName}:`,
    `• Nama: ${nama}`,
    `• Paket: ${state.selectedKategori} - ${state.selectedDetail}`,
    `• Tanggal/Jam: ${tanggal} (${jam})`,
    awal ? `• Titik Awal: ${awal}` : "",
    `• Jemput: ${jemput}`,
    tujuan ? `• Tujuan: ${tujuan}` : "",
    state.distAwalJemputKm !== null ? `• Jarak Awal→Jemput: ${state.distAwalJemputKm} km` : "",
    state.distJemputTujuanKm !== null ? `• Jarak & Waktu Jemput→Tujuan: ${state.distJemputTujuanKm} km (~${formatDuration(state.durJemputTujuanMin)})` : "",
    state.tolRp > 0 ? `• Estimasi Tol (Gol. I): ${formatRp(state.tolRp)} (${state.includeTol ? "termasuk" : "terpisah"})` : "",
    ruteUrl ? `• Rute Maps: ${ruteUrl}` : "",
    `• Estimasi Total: ${formatRp(total)}`,
    catatan ? `• Catatan: ${catatan}` : ""
  ].filter(Boolean).join("\n");
}

export function generateOrderImage(state) {
  const nama = document.getElementById("input-nama").value.trim() || "-";
  const noWa = document.getElementById("input-wa").value.trim() || "-";
  const tanggal = document.getElementById("input-tanggal").value || "-";
  const jam = document.getElementById("input-jam").value || "-";
  const awal = document.getElementById("input-awal").value.trim() || "-";
  const jemput = document.getElementById("input-jemput").value.trim() || "-";
  const tujuan = document.getElementById("input-tujuan").value.trim() || "-";
  const catatan = document.getElementById("input-catatan").value.trim();

  const biayaTambahan =
    (state.overtimeJam * 60000) +
    (state.extraKm * 3500) +
    (state.isMalam ? 50000 : 0) +
    (state.isMenginap ? 200000 : 0) +
    (state.includeTol ? state.tolRp : 0);
  const total = state.selectedHarga + biayaTambahan;

  const W = 900, H = 1280;
  const canvas = document.getElementById("order-canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#151e32";
  ctx.fillRect(0, 0, W, 190);
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 190); ctx.lineTo(W, 190); ctx.stroke();

  drawRoundedRect(ctx, 44, 34, 168, 34, 8, "#e6213a", null);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px Inter, sans-serif";
  ctx.fillText("RENTAL MOBIL", 60, 57);

  drawRoundedRect(ctx, 224, 34, 152, 34, 8, "rgba(37,99,235,0.22)", "#3b82f6");
  ctx.fillStyle = "#93c5fd";
  ctx.font = "700 17px Inter, sans-serif";
  ctx.fillText("Jabodetabek", 244, 57);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 40px Inter, sans-serif";
  ctx.fillText(APP_CONFIG.businessName, 44, 122);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 20px Inter, sans-serif";
  ctx.fillText("Dengan Sopir • Termasuk BBM • Ringkasan Pemesanan", 44, 158);

  drawRoundedRect(ctx, 44, 224, W - 88, 140, 18, "#151e32", "#1e293b");
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 18px Inter, sans-serif";
  ctx.fillText("PAKET DIPILIH", 72, 264);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 28px Inter, sans-serif";
  ctx.fillText(`${state.selectedKategori} • ${state.selectedDetail}`, 72, 304);
  ctx.fillStyle = "#ffd166";
  ctx.font = "700 24px Inter, sans-serif";
  ctx.fillText(`Harga Dasar: ${formatRp(state.selectedHarga)}`, 72, 342);

  drawRoundedRect(ctx, 44, 386, W - 88, 175, 18, "#151e32", "#1e293b");
  ctx.fillStyle = "#e6213a";
  ctx.font = "800 18px Inter, sans-serif";
  ctx.fillText("DATA PELANGGAN & JADWAL", 72, 424);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "600 22px Inter, sans-serif";
  ctx.fillText(`Nama: ${nama}`, 72, 464);
  ctx.fillText(`No. WhatsApp: ${noWa}`, 72, 498);
  ctx.fillText(`Jadwal Jemput: ${tanggal} • Pukul ${jam}`, 72, 532);

  drawRoundedRect(ctx, 44, 584, W - 88, 356, 18, "#151e32", "#1e293b");
  ctx.fillStyle = "#e6213a";
  ctx.font = "800 18px Inter, sans-serif";
  ctx.fillText("RUTE & ESTIMASI PERJALANAN", 72, 622);

  let ry = 660;
  ctx.fillStyle = "#93c5fd"; ctx.font = "700 19px Inter, sans-serif"; ctx.fillText("1. Titik Awal:", 72, ry);
  ctx.fillStyle = "#f8fafc"; ctx.font = "500 19px Inter, sans-serif";
  ry += wrapText(ctx, awal, 215, ry, W - 285, 25, 2) * 25 + 14;

  ctx.fillStyle = "#6ee7b7"; ctx.font = "700 19px Inter, sans-serif"; ctx.fillText("2. Jemput:", 72, ry);
  ctx.fillStyle = "#f8fafc"; ctx.font = "500 19px Inter, sans-serif";
  ry += wrapText(ctx, jemput, 215, ry, W - 285, 25, 2) * 25 + 14;

  ctx.fillStyle = "#fda4af"; ctx.font = "700 19px Inter, sans-serif"; ctx.fillText("3. Tujuan:", 72, ry);
  ctx.fillStyle = "#f8fafc"; ctx.font = "500 19px Inter, sans-serif";
  wrapText(ctx, tujuan, 215, ry, W - 285, 25, 2);

  const jarakAwalText = state.distAwalJemputKm !== null ? `${state.distAwalJemputKm} km` : "-";
  const jarakTujuanText = state.distJemputTujuanKm !== null ? `${state.distJemputTujuanKm} km (~${formatDuration(state.durJemputTujuanMin)})` : "-";
  ctx.fillStyle = "#cbd5e1"; ctx.font = "600 19px Inter, sans-serif";
  ctx.fillText(`Jarak Awal→Jemput: ${jarakAwalText}   |   Jemput→Tujuan: ${jarakTujuanText}`, 72, 875);
  ctx.fillStyle = "#ffd166";
  ctx.fillText(`Estimasi Tol (Gol. I): ${formatRp(state.tolRp)} (${state.includeTol ? "termasuk" : "terpisah"})`, 72, 912);

  drawRoundedRect(ctx, 44, 964, W - 88, 165, 18, "#151e32", "#334155");
  ctx.fillStyle = "#94a3b8"; ctx.font = "600 20px Inter, sans-serif";
  ctx.fillText(`Biaya Tambahan: ${formatRp(biayaTambahan)}${catatan ? " • " + catatan.slice(0, 32) : ""}`, 72, 1006);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 24px Inter, sans-serif";
  ctx.fillText("TOTAL ESTIMASI", 72, 1066);
  ctx.fillStyle = "#ffd166"; ctx.font = "800 46px Inter, sans-serif";
  const totalStr = formatRp(total);
  ctx.fillText(totalStr, W - 72 - ctx.measureText(totalStr).width, 1072);
  ctx.fillStyle = "#64748b"; ctx.font = "500 17px Inter, sans-serif";
  ctx.fillText("Belum termasuk parkir • Konfirmasi ketersediaan & rute saat pemesanan", 72, 1106);

  drawRoundedRect(ctx, 44, 1154, W - 88, 86, 16, "#22c55e", null);
  ctx.fillStyle = "#ffffff"; ctx.font = "800 24px Inter, sans-serif";
  ctx.fillText("WhatsApp Admin: 0812-9835-2951", 72, 1206);
  drawRoundedRect(ctx, W - 290, 1170, 220, 54, 12, "#ffffff", null);
  ctx.fillStyle = "#15803d"; ctx.font = "800 20px Inter, sans-serif";
  ctx.fillText("SIAP DIPESAN", W - 252, 1204);

  const cardEl = document.getElementById("order-image-card");
  cardEl.classList.remove("hidden");
  state.lastOrderText = buildOrderText(state);
  state.lastJpgDataUrl = canvas.toDataURL("image/jpeg", 0.95);
  document.getElementById("order-jpg-preview").src = state.lastJpgDataUrl;
  if (canvas.toBlob) {
    canvas.toBlob((blob) => { if (blob) state.lastJpgBlob = blob; }, "image/jpeg", 0.95);
    canvas.toBlob((blob) => { if (blob) state.lastImageBlob = blob; }, "image/png");
  }
  cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

export function downloadOrderJpg(state, showToast) {
  generateOrderImage(state);
  const canvas = document.getElementById("order-canvas");
  const dataUrl = state.lastJpgDataUrl || canvas.toDataURL("image/jpeg", 0.95);
  const triggerDownload = (hrefUrl) => {
    const a = document.createElement("a");
    a.href = hrefUrl;
    a.download = "pesanan-toyota-rush.jpg";
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };
  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (blob) {
        try {
          const url = URL.createObjectURL(blob);
          triggerDownload(url);
          showToast("Mengunduh pesanan-toyota-rush.jpg...");
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          return;
        } catch (_e) {}
      }
      triggerDownload(dataUrl);
      showToast("Mengunduh pesanan-toyota-rush.jpg...");
    }, "image/jpeg", 0.95);
  } else {
    triggerDownload(dataUrl);
    showToast("Mengunduh pesanan-toyota-rush.jpg...");
  }
}

export async function saveJpgToGallery(state, showToast) {
  generateOrderImage(state);
  const canvas = document.getElementById("order-canvas");
  const blob = state.lastJpgBlob || await new Promise((r) => canvas.toBlob ? canvas.toBlob(r, "image/jpeg", 0.95) : r(null));
  if (blob && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], "pesanan-toyota-rush.jpg", { type: "image/jpeg" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Simpan Pesanan Toyota Rush ke Galeri" });
        showToast("Pilih 'Simpan Gambar' / 'Galeri' pada menu HP Anda");
        return;
      }
    } catch (_err) {}
  }
  downloadOrderJpg(state, showToast);
}

function normalizeWaNumber(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

export async function sendJpgToWhatsApp(state, target, showToast) {
  if (!state.lastJpgBlob && !state.lastImageBlob) generateOrderImage(state);
  const text = state.lastOrderText || buildOrderText(state);
  const customerWa = normalizeWaNumber(document.getElementById("input-wa").value);
  const targetWa = target === "customer" ? customerWa : APP_CONFIG.whatsappNumber;

  if (target === "customer" && !targetWa) {
    showToast("Isi No. WhatsApp pemesan terlebih dahulu");
    return;
  }

  const shareBlob = state.lastJpgBlob || state.lastImageBlob;
  if (shareBlob && navigator.share && navigator.canShare) {
    try {
      const file = new File([shareBlob], "pesanan-toyota-rush.jpg", { type: "image/jpeg" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Ringkasan Pesanan Toyota Rush", text });
        showToast("Gambar JPG pesanan dibagikan ke WhatsApp");
        return;
      }
    } catch (_err) {}
  }

  if (state.lastImageBlob && navigator.clipboard && window.ClipboardItem) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": state.lastImageBlob })]);
      showToast("Gambar disalin! Tekan Ctrl+V di chat WhatsApp");
    } catch (_err) {
      showToast("Membuka WhatsApp (klik Unduh JPG untuk melampirkan gambar)");
    }
  }

  window.open(`https://wa.me/${targetWa}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
}
