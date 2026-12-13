/* WebGIS Fasilitas Kesehatan Kota Surabaya — Leaflet 1.9.4
   Hilmi Syahputra Wahyudi (3125600029) — Tugas UAS SIG */
(function () {
  "use strict";
  const fmt = (n, d = 0) => Number(n).toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
  const isMobile = () => window.matchMedia("(max-width: 760px)").matches;

  // ------------------------------------------------------------------ peta & basemap
  const map = L.map("map", { zoomControl: false, minZoom: 10, maxZoom: 19, zoomSnap: 0.25 }).setView([-7.275, 112.72], 12);
  window.peta = map;  // akses dari console browser (debug)
  L.control.zoom({ position: "topright" }).addTo(map);
  L.control.scale({ imperial: false, position: "bottomright" }).addTo(map);
  map.createPane("kecPane").style.zIndex = 350;
  map.createPane("analisisPane").style.zIndex = 380;
  map.createPane("kdePane").style.zIndex = 370;

  const basemaps = {
    "Esri Light Gray": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ", maxNativeZoom: 16, maxZoom: 19 }),
    "OpenStreetMap": L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19 }),
    "Citra Satelit (Esri)": L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Tiles &copy; Esri, Maxar, Earthstar Geographics", maxZoom: 19 }),
  };
  basemaps["Esri Light Gray"].addTo(map);
  L.control.layers(basemaps, null, { position: "topright", collapsed: true }).addTo(map);

  // ------------------------------------------------------------------ kecamatan (tematik)
  const DENS = { breaks: [5000, 10000, 15000, 20000, 25000], colors: ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac"],
                 labels: ["< 5.000", "5.000 – 10.000", "10.000 – 15.000", "15.000 – 20.000", "20.000 – 25.000", "> 25.000"] };
  const PRIO = { Rendah: "#cce3fd", Sedang: "#6aabf1", Tinggi: "#1757ac" };
  const densColor = (v) => { let i = 0; while (i < DENS.breaks.length && v >= DENS.breaks[i]) i++; return DENS.colors[i]; };
  let tema = "kepadatan";

  const kecStyle = (f) => {
    const p = f.properties;
    const fill = tema === "kepadatan" ? densColor(p.kepadatan_jiwa_km2) : tema === "prioritas" ? PRIO[p.kelas_prioritas] : "transparent";
    return { pane: "kecPane", color: tema === "none" ? "#555" : "#ffffff", weight: tema === "none" ? 1.2 : 1.5,
             fillColor: fill, fillOpacity: tema === "none" ? 0 : 0.7 };
  };
  const kecPopup = (p) => `
    <div class="pp"><h4>Kec. ${p.kecamatan}</h4><div class="sub">${p.wilayah} · ${p.kode_kec}</div>
    <table>
      <tr><td>Luas</td><td>${fmt(p.luas_km2, 2)} km²</td></tr>
      <tr><td>Penduduk (Jun 2026)</td><td>${fmt(p.penduduk_total)} jiwa</td></tr>
      <tr><td>Kepadatan</td><td>${fmt(p.kepadatan_jiwa_km2)} jiwa/km²</td></tr>
      <tr><td>RS / Puskesmas / Pustu / Klinik</td><td>${p.n_rumah_sakit} / ${p.n_puskesmas} / ${p.n_puskesmas_pembantu} / ${p.n_klinik}</td></tr>
      <tr><td>Faskes per 10 rb jiwa</td><td>${fmt(p.faskes_per_10rb, 2)}</td></tr>
      <tr><td>Luas terlayani puskesmas ≤1 km</td><td>${fmt(p.pct_terlayani_pkm, 1)}%</td></tr>
      <tr><td>Luas terlayani RS ≤3 km</td><td>${fmt(p.pct_terlayani_rs, 1)}%</td></tr>
      <tr><td>Skor prioritas</td><td>${fmt(p.skor_prioritas, 3)} <span class="badge" style="background:${PRIO[p.kelas_prioritas]};color:${p.kelas_prioritas === "Rendah" ? "#191919" : "#fff"}">${p.kelas_prioritas}</span></td></tr>
    </table></div>`;

  const kecLayer = L.geoJSON(window.DATA_KECAMATAN, {
    style: kecStyle,
    onEachFeature: (f, layer) => {
      layer.bindPopup(kecPopup(f.properties));
      layer.bindTooltip(f.properties.kecamatan, { sticky: true, direction: "top", offset: [0, -6] });
      layer.on({
        mouseover: (e) => e.target.setStyle({ weight: 3, color: "#191919" }),
        mouseout: (e) => kecLayer.resetStyle(e.target),
      });
    },
  }).addTo(map);

  // ------------------------------------------------------------------ layer analisis
  const bufPkm = L.geoJSON(window.DATA_BUFFER_PKM, { pane: "analisisPane", interactive: false,
    style: { color: "#c4541c", weight: 1, fillColor: "#f47230", fillOpacity: 0.28 } });
  const bufRs = L.geoJSON(window.DATA_BUFFER_RS, { pane: "analisisPane", interactive: false,
    style: { color: "#1b64be", weight: 1, fillColor: "#257de0", fillOpacity: 0.16 } });
  const gap = L.geoJSON(window.DATA_GAP_PKM, { pane: "analisisPane",
    style: { color: "#ec4647", weight: 1.2, dashArray: "4 3", fillColor: "#ec4647", fillOpacity: 0.18 },
    onEachFeature: (f, l) => l.bindPopup(`<div class="pp"><h4>Area di luar jangkauan 1 km</h4><div class="sub">Kec. ${f.properties.kecamatan}</div><table><tr><td>Luas</td><td>${fmt(f.properties.luas_km2, 2)} km²</td></tr></table></div>`) });
  const kde = L.imageOverlay("data/kde_faskes.png", window.META.kde_bounds, { pane: "kdePane", opacity: 0.85 });

  // ------------------------------------------------------------------ faskes (marker SVG, bentuk + warna)
  const JENIS = {
    "Rumah Sakit":        { key: "rs",     color: "#257de0", shape: "sq" },
    "Puskesmas":          { key: "pkm",    color: "#f47230", shape: "tri" },
    "Puskesmas Pembantu": { key: "pustu",  color: "#00b894", shape: "tri-d" },
    "Klinik":             { key: "klinik", color: "#666666", shape: "dot" },
  };
  const svgFor = (shape, c, s) => {
    const st = `fill="${c}" stroke="#fff" stroke-width="1.5"`;
    if (shape === "sq") return `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><rect x="1" y="1" width="12" height="12" rx="2.5" ${st}/></svg>`;
    if (shape === "tri") return `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><path d="M7 1 L13 12.5 L1 12.5 Z" ${st}/></svg>`;
    if (shape === "tri-d") return `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><path d="M1 1.5 L13 1.5 L7 13 Z" ${st}/></svg>`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 14 14"><circle cx="7" cy="7" r="4.5" ${st}/></svg>`;
  };
  const groups = { rs: L.layerGroup(), pkm: L.layerGroup(), pustu: L.layerGroup(), klinik: L.layerGroup() };
  const counts = { rs: 0, pkm: 0, pustu: 0, klinik: 0 };
  const searchIndex = [];

  window.DATA_FASKES.features.forEach((f) => {
    const p = f.properties, j = JENIS[p.jenis];
    const [lon, lat] = f.geometry.coordinates;
    const size = j.shape === "dot" ? 12 : 16;
    const m = L.marker([lat, lon], {
      icon: L.divIcon({ className: "fk", html: svgFor(j.shape, j.color, size), iconSize: [size, size], iconAnchor: [size / 2, size / 2] }),
      title: p.nama, riseOnHover: true,
    }).bindPopup(`<div class="pp"><h4>${p.nama}</h4><div class="sub"><span class="badge" style="background:${j.color}">${p.jenis}</span></div>
      <table><tr><td>Kecamatan</td><td>${p.kecamatan}</td></tr><tr><td>Pengelola</td><td>${p.pengelola}</td></tr>
      <tr><td>Koordinat</td><td>${lat.toFixed(5)}, ${lon.toFixed(5)}</td></tr><tr><td>ID</td><td>${p.id_faskes}</td></tr>
      <tr><td>Sumber</td><td><a href="https://www.openstreetmap.org/${{ n: "node", w: "way", r: "relation" }[p.osm_id[0]]}/${p.osm_id.slice(1)}" target="_blank" rel="noopener">OSM ${p.osm_id}</a></td></tr></table></div>`);
    m.addTo(groups[j.key]);
    counts[j.key]++;
    searchIndex.push({ label: p.nama, sub: `${p.jenis} · Kec. ${p.kecamatan}`, latlng: [lat, lon], layer: m, group: j.key });
  });
  window.DATA_KECAMATAN.features.forEach((f) => {
    const p = f.properties;
    const l = kecLayer.getLayers().find((x) => x.feature.properties.kode_kec === p.kode_kec);
    searchIndex.push({ label: `Kec. ${p.kecamatan}`, sub: `${p.wilayah} · ${fmt(p.penduduk_total)} jiwa`, bounds: l.getBounds(), layer: l });
  });
  Object.entries(counts).forEach(([k, v]) => (document.getElementById("n-" + k).textContent = v));

  // ------------------------------------------------------------------ kontrol layer di panel
  const layers = { rs: groups.rs, pkm: groups.pkm, pustu: groups.pustu, klinik: groups.klinik, bufpkm: bufPkm, bufrs: bufRs, gap: gap, kde: kde };
  document.querySelectorAll("input[data-layer]").forEach((cb) => {
    const l = layers[cb.dataset.layer];
    if (cb.checked) l.addTo(map);
    cb.addEventListener("change", () => { cb.checked ? l.addTo(map) : map.removeLayer(l); renderLegend(); });
  });
  document.querySelectorAll("input[name=tema]").forEach((r) => r.addEventListener("change", () => {
    tema = r.value; kecLayer.setStyle(kecStyle); renderLegend();
  }));

  // ------------------------------------------------------------------ legenda dinamis
  function renderLegend() {
    const on = (k) => document.querySelector(`input[data-layer=${k}]`).checked;
    let h = "";
    if (tema === "kepadatan") {
      h += `<div class="legend-block"><div class="lt">Kepadatan penduduk (jiwa/km²)</div>` +
        DENS.colors.map((c, i) => `<div class="legend-row"><i style="background:${c}"></i>${DENS.labels[i]}</div>`).join("") + `</div>`;
    } else if (tema === "prioritas") {
      h += `<div class="legend-block"><div class="lt">Kelas prioritas layanan</div>` +
        ["Tinggi", "Sedang", "Rendah"].map((k) => `<div class="legend-row"><i style="background:${PRIO[k]}"></i>${k}</div>`).join("") +
        `<div class="legend-row" style="color:#666;font-size:11px">Skor = 0,4·% luas tak terlayani puskesmas + 0,3·penduduk per puskesmas/pustu + 0,3·% luas tak terlayani RS</div></div>`;
    }
    if (on("kde")) {
      const kb = ["0,25 – 0,5", "0,5 – 1", "1 – 1,5", "1,5 – 2", "2 – 3", "> 3"], kc = ["#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];
      h += `<div class="legend-block"><div class="lt">Kernel density (faskes/km²)</div>` +
        kc.map((c, i) => `<div class="legend-row"><i style="background:${c}"></i>${kb[i]}</div>`).join("") + `</div>`;
    }
    const a = [];
    if (on("bufpkm")) a.push(`<div class="legend-row"><i style="background:rgba(244,114,48,.4);border:1.5px solid #c4541c"></i>Jangkauan puskesmas/pustu 1 km</div>`);
    if (on("bufrs")) a.push(`<div class="legend-row"><i style="background:rgba(37,125,224,.25);border:1.5px solid #1b64be"></i>Jangkauan rumah sakit 3 km</div>`);
    if (on("gap")) a.push(`<div class="legend-row"><i style="background:rgba(236,70,71,.2);border:1.5px dashed #ec4647"></i>Area &gt; 1 km dari puskesmas/pustu</div>`);
    if (a.length) h += `<div class="legend-block"><div class="lt">Analisis</div>${a.join("")}</div>`;
    const f = Object.entries(JENIS).filter(([, j]) => on(j.key));
    if (f.length) h += `<div class="legend-block"><div class="lt">Fasilitas kesehatan</div>` +
      f.map(([n, j]) => `<div class="legend-row">${svgFor(j.shape, j.color, 14)}${n}</div>`).join("") + `</div>`;
    document.getElementById("legend").innerHTML = h;
  }
  renderLegend();

  // ------------------------------------------------------------------ ringkasan
  const R = window.META.ringkasan;
  const totalPdd = window.DATA_KECAMATAN.features.reduce((s, f) => s + f.properties.penduduk_total, 0);
  document.getElementById("stats").innerHTML = [
    [fmt(window.DATA_FASKES.features.length), "faskes terpetakan"],
    [fmt(totalPdd / 1e6, 2) + " jt", "penduduk (Jun 2026)"],
    [fmt(R.pct_kota_terlayani_pkm, 1) + "%", "luas kota ≤1 km dari puskesmas/pustu"],
    [fmt(R.pct_kota_terlayani_rs, 1) + "%", "luas kota ≤3 km dari rumah sakit"],
  ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join("");

  // ------------------------------------------------------------------ pencarian
  const input = document.getElementById("search"), list = document.getElementById("search-results");
  let hits = [], active = -1;
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function showResults() {
    const q = norm(input.value.trim());
    if (q.length < 2) { list.hidden = true; return; }
    hits = searchIndex.filter((x) => norm(x.label).includes(q)).slice(0, 12);
    active = -1;
    list.innerHTML = hits.length ? hits.map((x, i) => `<li role="option" data-i="${i}">${x.label}<small>${x.sub}</small></li>`).join("")
                                 : `<li style="cursor:default;color:#666">Tidak ditemukan</li>`;
    list.hidden = false;
  }
  function go(i) {
    const x = hits[i]; if (!x) return;
    list.hidden = true; input.value = x.label; input.blur();
    if (isMobile() && !panel.classList.contains("closed")) togglePanel(false);
    map.invalidateSize();
    if (x.bounds) { map.fitBounds(x.bounds, { padding: [30, 30], animate: false }); x.layer.openPopup(x.bounds.getCenter()); }
    else {
      const cb = document.querySelector(`input[data-layer=${x.group}]`);
      if (!cb.checked) { cb.checked = true; layers[x.group].addTo(map); renderLegend(); }
      map.setView(x.latlng, 16, { animate: false }); x.layer.openPopup();
    }
  }
  input.addEventListener("input", showResults);
  input.addEventListener("keydown", (e) => {
    const items = list.querySelectorAll("li[data-i]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!items.length) return;
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((li, i) => li.classList.toggle("active", i === active));
    } else if (e.key === "Enter") { go(active >= 0 ? active : 0); }
    else if (e.key === "Escape") { list.hidden = true; }
  });
  list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) go(+li.dataset.i); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) list.hidden = true; });

  // ------------------------------------------------------------------ panel (laci di HP)
  const panel = document.getElementById("panel"), btn = document.getElementById("btn-panel");
  function togglePanel(open) {
    const willOpen = open ?? panel.classList.contains("closed");
    panel.classList.toggle("closed", !willOpen);
    btn.setAttribute("aria-expanded", String(willOpen));
    setTimeout(() => map.invalidateSize(), 220);
  }
  btn.addEventListener("click", () => togglePanel());
  if (isMobile()) togglePanel(false);

  const fitKota = () => map.fitBounds(kecLayer.getBounds(), { padding: [10, 10] });
  fitKota();
  setTimeout(() => { map.invalidateSize(); fitKota(); }, 260);   // setelah panel (HP) selesai menutup
})();
