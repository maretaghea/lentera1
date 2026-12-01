
// Fitur: digitasi titik, garis, poligon, pengukuran, hapus, dan unduh hasil digitasi.
(function () {
  const map = SIP.map;
  const drawnItems = new L.FeatureGroup().addTo(map);

  const drawControl = new L.Control.Draw({
    draw: {
      polygon: {
        allowIntersection: false,
        showArea: true
      },
      polyline: true,
      rectangle: true,
      circle: false,
      circlemarker: false,
      marker: true
    },
    edit: {
      featureGroup: drawnItems
    }
  });

  map.addControl(drawControl);
  SIP.drawnItems = drawnItems;

  const measureInfo = document.getElementById('measureInfo');

  // Membuat tombol unduh secara otomatis.
  function createDownloadPanel() {
    if (!measureInfo) return;

    const panel = document.createElement('div');
    panel.id = 'digitasiDownloadPanel';
    panel.className = 'top-gap';

    const title = document.createElement('strong');
    title.textContent = 'Unduh Hasil';
    title.style.display = 'block';
    title.style.marginBottom = '8px';

    const buttonContainer = document.createElement('div');
    buttonContainer.style.display = 'flex';
    buttonContainer.style.flexWrap = 'wrap';
    buttonContainer.style.gap = '6px';

    const buttons = [
      { id: 'downloadPoint', text: 'Unduh Titik', type: 'point' },
      { id: 'downloadLine', text: 'Unduh Garis', type: 'line' },
      { id: 'downloadPolygon', text: 'Unduh Bidang', type: 'polygon' },
      { id: 'downloadAll', text: 'Unduh Semua', type: 'all' }
    ];

    buttons.forEach(item => {
      const button = document.createElement('button');

      button.type = 'button';
      button.id = item.id;
      button.className = 'btn';
      button.textContent = item.text;

      button.addEventListener('click', () => {
        downloadGeoJSON(item.type);
      });

      buttonContainer.appendChild(button);
    });

    panel.appendChild(title);
    panel.appendChild(buttonContainer);

    measureInfo.insertAdjacentElement('afterend', panel);
  }

  createDownloadPanel();

  // Mengaktifkan alat digitasi.
  function startDraw(type) {
    let tool;

    if (type === 'polygon') {
      tool = new L.Draw.Polygon(
        map,
        drawControl.options.draw.polygon
      );
    }

    if (type === 'polyline') {
      tool = new L.Draw.Polyline(
        map,
        drawControl.options.draw.polyline
      );
    }

    if (type === 'marker') {
      tool = new L.Draw.Marker(
        map,
        drawControl.options.draw.marker
      );
    }

    if (tool) tool.enable();
  }

  document.getElementById('drawPolygon')
    .addEventListener('click', () => startDraw('polygon'));

  document.getElementById('drawLine')
    .addEventListener('click', () => startDraw('polyline'));

  document.getElementById('drawPoint')
    .addEventListener('click', () => startDraw('marker'));

  // Menentukan jenis objek.
  function getLayerType(layer) {
    if (layer instanceof L.Marker) return 'point';
    if (layer instanceof L.Polygon) return 'polygon';
    if (layer instanceof L.Polyline) return 'line';

    return 'unknown';
  }

  // Menghitung panjang garis.
  function calculateLength(layer) {
    const points = layer.getLatLngs();
    let length = 0;

    for (let i = 1; i < points.length; i++) {
      length += points[i - 1].distanceTo(points[i]);
    }

    return length;
  }

  // Menghitung luas poligon.
  function calculateArea(layer) {
    const rings = layer.getLatLngs();

    if (!rings.length) return 0;

    return L.GeometryUtil.geodesicArea(rings[0]);
  }

  // Mengubah objek digitasi menjadi GeoJSON.
  function createFeature(layer) {
    const type = getLayerType(layer);
    const geojson = layer.toGeoJSON();

    const properties = {
      jenis_objek: type,
      nama_objek: type === 'point'
        ? 'Titik Digitasi'
        : type === 'line'
          ? 'Garis Digitasi'
          : 'Bidang Digitasi',
      waktu_digitasi: new Date().toISOString()
    };

    if (type === 'line') {
      properties.panjang_meter =
        Number(calculateLength(layer).toFixed(2));
    }

    if (type === 'polygon') {
      properties.luas_m2 =
        Number(calculateArea(layer).toFixed(2));
    }

    geojson.properties = {
      ...geojson.properties,
      ...properties
    };

    return geojson;
  }

  // Mengunduh file GeoJSON.
  function downloadGeoJSON(type) {
    const features = [];

    drawnItems.eachLayer(layer => {
      const layerType = getLayerType(layer);

      if (type === 'all' || layerType === type) {
        features.push(createFeature(layer));
      }
    });

    if (features.length === 0) {
      alert('Belum ada objek digitasi untuk diunduh.');
      return;
    }

    const geojson = {
      type: 'FeatureCollection',
      features: features
    };

    const content = JSON.stringify(geojson, null, 2);

    const blob = new Blob(
      [content],
      { type: 'application/geo+json;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    const fileName = type === 'all'
      ? 'hasil_digitasi_semua'
      : type === 'point'
        ? 'hasil_digitasi_titik'
        : type === 'line'
          ? 'hasil_digitasi_garis'
          : 'hasil_digitasi_bidang';

    link.href = url;
    link.download = fileName + '.geojson';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Menghapus seluruh hasil digitasi.
  document.getElementById('deleteDraw')
    .addEventListener('click', () => {
      drawnItems.clearLayers();

      if (measureInfo) {
        measureInfo.textContent =
          'Objek digitasi telah dihapus.';
      }
    });

  // Ketika objek selesai dibuat.
  map.on(L.Draw.Event.CREATED, event => {
    if (SIP.adminDrawing) return;
    drawnItems.addLayer(event.layer);

    let result = 'Objek berhasil dibuat.';

    if (event.layer instanceof L.Polygon) {
      const area = calculateArea(event.layer);

      result = 'Luas bidang: ' +
        (area >= 10000
          ? (area / 10000).toFixed(4) + ' ha'
          : area.toFixed(2) + ' m²');

    } else if (
      event.layer instanceof L.Polyline &&
      !(event.layer instanceof L.Polygon)
    ) {
      const length = calculateLength(event.layer);

      result = 'Panjang garis: ' +
        (length >= 1000
          ? (length / 1000).toFixed(3) + ' km'
          : length.toFixed(2) + ' m');
    }

    if (measureInfo) {
      measureInfo.textContent = result;
    }
  });

  // Memperbarui informasi setelah objek diedit.
  map.on(L.Draw.Event.EDITED, event => {
    if (measureInfo) {
      measureInfo.textContent =
        'Objek digitasi berhasil diperbarui. Silakan unduh ulang hasilnya.';
    }
  });

  // Memperbarui informasi setelah objek dihapus melalui alat edit.
  map.on(L.Draw.Event.DELETED, () => {
    if (measureInfo) {
      measureInfo.textContent =
        'Objek digitasi berhasil dihapus.';
    }
  });

})();
