// Fitur: impor sementara GeoJSON, JSON, KML, dan ZIP Shapefile ke browser.
(function () {
  const importedItems = L.geoJSON(null, {
    style: { color: '#b46a26', weight: 2, fillColor: '#e6b45b', fillOpacity: 0.22 },
    pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
      radius: 6, color: '#9a5b22', fillColor: '#e6b45b', fillOpacity: 0.9
    })
  }).addTo(SIP.map);

  SIP.importedItems = importedItems;

  document.getElementById('spatialFile').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const filename = file.name.toLowerCase();
      let geojson;

      if (filename.endsWith('.zip')) {
        if (typeof shp !== 'function') throw new Error('Pustaka pembaca ZIP Shapefile belum termuat. Periksa koneksi internet atau CDN shpjs.');
        const result = await shp(await file.arrayBuffer());

        if (result && result.type === 'FeatureCollection') {
          geojson = result;
        } else if (Array.isArray(result)) {
          geojson = { type: 'FeatureCollection', features: result.flatMap(item => item && item.features ? item.features : []) };
        } else if (result && typeof result === 'object') {
          const collections = Object.values(result).filter(item => item && item.type === 'FeatureCollection');
          geojson = { type: 'FeatureCollection', features: collections.flatMap(item => item.features || []) };
        }
      } else {
        const raw = await file.text();
        if (filename.endsWith('.kml')) {
          const xml = new DOMParser().parseFromString(raw, 'text/xml');
          if (xml.querySelector('parsererror')) throw new Error('Struktur KML tidak valid.');
          geojson = toGeoJSON.kml(xml);
        } else {
          geojson = JSON.parse(raw);
        }
      }

      if (!geojson || !Array.isArray(geojson.features)) {
        throw new Error('Tidak ditemukan fitur spasial. Periksa isi file dan struktur ZIP.');
      }

      importedItems.clearLayers();
      importedItems.addData(geojson);

      if (importedItems.getLayers().length) {
        const bounds = importedItems.getBounds();
        if (bounds.isValid()) SIP.map.fitBounds(bounds, { padding: [20, 20] });
        SIP.setStatus('Impor berhasil: ' + importedItems.getLayers().length + ' fitur ditampilkan sementara.', 'ok');
      } else {
        throw new Error('File terbaca, tetapi tidak memiliki fitur untuk ditampilkan.');
      }
    } catch (error) {
      console.error('Impor data spasial gagal:', error);
      SIP.setStatus('Impor data gagal. Periksa format file.', 'error');
      alert('Data tidak dapat diimpor. ' + error.message +
        '\n\nUntuk ZIP Shapefile, pastikan file .shp, .shx, .dbf, dan .prj berada langsung di dalam ZIP.');
    }
  });

  document.getElementById('clearImport').addEventListener('click', () => {
    importedItems.clearLayers();
    document.getElementById('spatialFile').value = '';
    SIP.setStatus('Data impor telah dihapus.', 'ok');
  });
})();
