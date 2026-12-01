(function () {
  const tools = document.getElementById('adminTools');
  if (!tools) return;

  const layerSelect = document.getElementById('adminLayer');
  const propertiesEditor = document.getElementById('adminFeatureProperties');
  const savePropertiesButton = document.getElementById('adminSaveProperties');
  const fileInput = document.getElementById('adminGeoJSON');
  const status = document.getElementById('adminMapStatus');
  const layerKeys = ['pl', 'znt', 'persil', 'toponim'];
  const layerUrls = {
    pl: 'https://maretaghea.github.io/GEOJSON/pl.geojson',
    znt: 'https://maretaghea.github.io/GEOJSON/znt.geojson',
    persil: 'https://maretaghea.github.io/GEOJSON/persil.geojson',
    toponim: 'https://maretaghea.github.io/GEOJSON/toponim.geojson'
  };
  const controls = {
    pl: 'showPL',
    znt: 'showZNT',
    persil: 'showPersil',
    toponim: 'showToponim'
  };

  let selectedFeatureLayer = null;
  let selectedFeatureKey = null;
  let drawingTool = null;
  let geometryEditor = null;

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle('admin-error', Boolean(isError));
  }

  function clearSelection() {
    selectedFeatureLayer = null;
    selectedFeatureKey = null;
    propertiesEditor.value = '';
    propertiesEditor.disabled = true;
    savePropertiesButton.disabled = true;
  }

  function selectFeature(layerKey, featureLayer) {
    selectedFeatureKey = layerKey;
    selectedFeatureLayer = featureLayer;
    layerSelect.value = layerKey;
    propertiesEditor.value = JSON.stringify(
      featureLayer.feature && featureLayer.feature.properties || {},
      null,
      2
    );
    propertiesEditor.disabled = false;
    savePropertiesButton.disabled = false;
    setStatus('Fitur terpilih. Ubah atribut JSON atau geometri, lalu simpan layer.', false);
  }

  function activateLayer() {
    const key = layerSelect.value;
    const control = document.getElementById(controls[key]);
    if (!control) throw new Error('Kontrol layer tidak ditemukan.');
    if (!control.checked) {
      control.checked = true;
      control.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function stopGeometryEditing() {
    if (geometryEditor) {
      geometryEditor.disable();
      geometryEditor = null;
    }
  }

  function stopDrawing() {
    if (drawingTool) {
      drawingTool.disable();
      drawingTool = null;
    }
    SIP.adminDrawing = false;
  }

  function validateFeatureCollection(geojson, layerKey) {
    if (
      !geojson ||
      geojson.type !== 'FeatureCollection' ||
      !Array.isArray(geojson.features)
    ) {
      throw new Error('File harus berisi GeoJSON FeatureCollection.');
    }

    const allowedGeometryTypes = layerKey === 'toponim'
      ? ['Point', 'MultiPoint']
      : ['Polygon', 'MultiPolygon'];

    geojson.features.forEach((feature, index) => {
      if (
        !feature ||
        feature.type !== 'Feature' ||
        !feature.geometry ||
        !allowedGeometryTypes.includes(feature.geometry.type)
      ) {
        throw new Error(
          'Geometri fitur nomor ' + (index + 1) +
          ' tidak sesuai untuk layer ini.'
        );
      }
      if (
        feature.properties !== null &&
        (typeof feature.properties !== 'object' || Array.isArray(feature.properties))
      ) {
        throw new Error('Atribut fitur harus berupa objek JSON.');
      }
    });
  }

  async function reloadLayersFromDatabase() {
    for (const key of layerKeys) {
      const geojson = await SIP_AUTH.loadSpatialLayer(key);
      if (geojson) await SIP.replaceLayerData(key, geojson);
    }
  }

  async function initialize() {
    try {
      const authenticated = await SIP_AUTH.requireSession();
      if (!authenticated) return;
      const role = await SIP_AUTH.getRole();
      if (role !== 'admin') return;
      await SIP.layersReady;
      tools.hidden = false;

      layerSelect.addEventListener('change', () => {
        stopDrawing();
        stopGeometryEditing();
        clearSelection();
        try {
          activateLayer();
          setStatus('Layer aktif. Klik fitur pada peta untuk memilih atributnya.', false);
        } catch (error) {
          setStatus(error.message, true);
        }
      });

      document.getElementById('adminAddFeature').addEventListener('click', () => {
        try {
          activateLayer();
          stopDrawing();
          stopGeometryEditing();
          const key = layerSelect.value;
          SIP.adminDrawing = true;
          drawingTool = key === 'toponim'
            ? new L.Draw.Marker(SIP.map, {})
            : new L.Draw.Polygon(SIP.map, { allowIntersection: false, showArea: true });
          drawingTool.enable();
          setStatus(
            key === 'toponim'
              ? 'Klik peta untuk menambahkan titik Toponim.'
              : 'Gambar poligon baru pada peta.',
            false
          );
        } catch (error) {
          SIP.adminDrawing = false;
          setStatus(error.message, true);
        }
      });

      document.getElementById('adminEditGeometry').addEventListener('click', () => {
        try {
          activateLayer();
          stopGeometryEditing();
          geometryEditor = new L.EditToolbar.Edit(SIP.map, {
            featureGroup: SIP.layers[layerSelect.value],
            selectedPathOptions: { maintainColor: true }
          });
          geometryEditor.enable();
          setStatus('Edit titik/poligon pada peta, lalu klik “Selesai edit”.', false);
        } catch (error) {
          setStatus('Alat edit geometri gagal dibuka: ' + error.message, true);
        }
      });

      document.getElementById('adminStopEditing').addEventListener('click', () => {
        stopDrawing();
        stopGeometryEditing();
        setStatus('Edit geometri selesai. Klik “Simpan perubahan layer” untuk menerapkan perubahan.', false);
      });

      document.getElementById('adminDeleteFeature').addEventListener('click', () => {
        if (!selectedFeatureLayer || !selectedFeatureKey) {
          setStatus('Pilih fitur pada peta terlebih dahulu.', true);
          return;
        }
        if (!window.confirm('Hapus fitur terpilih? Perubahan berlaku setelah layer disimpan.')) return;
        stopGeometryEditing();
        SIP.layers[selectedFeatureKey].removeLayer(selectedFeatureLayer);
        clearSelection();
        setStatus('Fitur dihapus dari tampilan sementara. Simpan layer untuk menerapkan perubahan.', false);
      });

      savePropertiesButton.addEventListener('click', () => {
        if (!selectedFeatureLayer) return;
        try {
          const properties = JSON.parse(propertiesEditor.value);
          if (!properties || typeof properties !== 'object' || Array.isArray(properties)) {
            throw new Error('Atribut harus berupa objek JSON.');
          }
          selectedFeatureLayer.feature = selectedFeatureLayer.feature || {
            type: 'Feature',
            geometry: selectedFeatureLayer.toGeoJSON().geometry
          };
          selectedFeatureLayer.feature.properties = properties;
          setStatus('Atribut diperbarui sementara. Simpan layer untuk menerapkan perubahan.', false);
        } catch (error) {
          setStatus('JSON atribut tidak valid: ' + error.message, true);
        }
      });

      document.getElementById('adminSaveLayer').addEventListener('click', async () => {
        try {
          stopDrawing();
          stopGeometryEditing();
          const key = layerSelect.value;
          const geojson = SIP.layers[key].toGeoJSON();
          validateFeatureCollection(geojson, key);
          await SIP_AUTH.saveSpatialLayer(key, geojson);
          await SIP.replaceLayerData(key, geojson);
          clearSelection();
          setStatus('Layer berhasil disimpan ke Supabase dan akan terlihat oleh semua pengunjung.', false);
        } catch (error) {
          setStatus('Layer gagal disimpan: ' + error.message, true);
        }
      });

      document.getElementById('adminImportGeoJSON').addEventListener('click', async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
          setStatus('Pilih file GeoJSON terlebih dahulu.', true);
          return;
        }
        const key = layerSelect.value;
        if (!window.confirm('Mengganti seluruh fitur pada layer terpilih dengan isi file?')) return;
        try {
          stopDrawing();
          stopGeometryEditing();
          const geojson = JSON.parse(await file.text());
          validateFeatureCollection(geojson, key);
          await SIP.replaceLayerData(key, geojson);
          clearSelection();
          setStatus('GeoJSON dimuat sementara. Klik “Simpan perubahan layer” untuk menyimpan ke Supabase.', false);
        } catch (error) {
          setStatus('GeoJSON tidak dapat dimuat: ' + error.message, true);
        }
      });

      document.getElementById('adminSeedLayers').addEventListener('click', async () => {
        const button = document.getElementById('adminSeedLayers');
        button.disabled = true;
        setStatus('Memeriksa dan menyalin layer yang belum ada...', false);
        try {
          stopDrawing();
          stopGeometryEditing();
          let seededCount = 0;
          for (const key of layerKeys) {
            const existing = await SIP_AUTH.loadSpatialLayer(key);
            if (existing) continue;
            const response = await fetch(layerUrls[key]);
            if (!response.ok) {
              throw new Error('Gagal mengambil ' + key + ' dari GitHub (HTTP ' + response.status + ').');
            }
            const geojson = await response.json();
            validateFeatureCollection(geojson, key);
            await SIP_AUTH.seedSpatialLayer(key, geojson);
            seededCount += 1;
          }
          await reloadLayersFromDatabase();
          setStatus(
            seededCount
              ? seededCount + ' layer awal disalin. Data yang sudah ada tidak ditimpa.'
              : 'Semua layer sudah tersimpan; tidak ada data yang ditimpa.',
            false
          );
        } catch (error) {
          setStatus('Penyalinan layer gagal: ' + error.message, true);
        } finally {
          button.disabled = false;
        }
      });

      SIP.map.on(L.Draw.Event.CREATED, event => {
        if (!SIP.adminDrawing) return;
        SIP.adminDrawing = false;
        drawingTool = null;
        const key = layerSelect.value;
        const feature = event.layer.toGeoJSON();
        feature.properties = {};
        const existingLayers = new Set(SIP.layers[key].getLayers());
        SIP.layers[key].addData(feature);
        const createdLayer = SIP.layers[key].getLayers()
          .find(layer => !existingLayers.has(layer));
        if (createdLayer) selectFeature(key, createdLayer);
        setStatus('Fitur baru ditambahkan sementara. Isi atribut, lalu simpan layer.', false);
      });

      SIP.map.on(L.Draw.Event.DRAWSTOP, () => {
        SIP.adminDrawing = false;
        drawingTool = null;
      });

      SIP.map.on(L.Draw.Event.EDITED, () => {
        setStatus('Geometri diperbarui sementara. Simpan layer untuk menerapkan perubahan.', false);
      });

      SIP.map.on(L.Draw.Event.DELETED, () => {
        clearSelection();
        setStatus('Fitur dihapus sementara. Simpan layer untuk menerapkan perubahan.', false);
      });
    } catch (error) {
      console.error('Admin map tools unavailable:', error);
    }
  }

  window.SIP_ADMIN_MAP = {
    selectFeature: selectFeature
  };
  initialize();
})();
