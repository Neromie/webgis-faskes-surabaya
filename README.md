# WebGIS Fasilitas Kesehatan & Cakupan Layanan Kota Surabaya

Peta interaktif sebaran rumah sakit, puskesmas, puskesmas pembantu, dan klinik di Kota Surabaya, beserta hasil analisis cakupan layanannya.

**Buka peta:** https://neromie.github.io/webgis-faskes-surabaya/

Tugas UAS Sistem Informasi Geografis, Hilmi Syahputra Wahyudi (3125600029), PENS.

## Fitur
- Basemap: Esri Light Gray, OpenStreetMap, citra satelit Esri
- Layer bisa dinyalakan/dimatikan: 4 jenis faskes, buffer puskesmas/pustu 1 km, buffer RS 3 km, area di luar jangkauan, kernel density, peta tematik kecamatan (kepadatan penduduk / kelas prioritas)
- Popup atribut faskes dan kecamatan, legenda dinamis, pencarian, tampilan responsif untuk HP

## Struktur
```
index.html      halaman utama
css/style.css   tampilan
js/app.js       logika peta (Leaflet 1.9.4)
data/           GeoJSON (sebagai .js) + overlay KDE
```

## Sumber data
- Fasilitas kesehatan & batas kecamatan: © OpenStreetMap contributors (ODbL), diakses 12 Desember 2026
- Penduduk per kecamatan: Dispendukcapil Kota Surabaya via Open Data Surabaya, Juni 2026
- Tiles: © Esri, © OpenStreetMap

Data faskes dari OSM belum tentu lengkap. Jangkauan dihitung dengan jarak garis lurus, bukan jarak tempuh.
