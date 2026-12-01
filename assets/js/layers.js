// Memuat layer GeoJSON publik dari GitHub Pages.
(function () {
  const map = SIP.map;
  const configs = {
    pl: {
      controlId: 'showPL',
      title: 'Penggunaan Lahan',
      url: 'https://maretaghea.github.io/GEOJSON/pl.geojson',
      style: { color: '#26734d', weight: 1, fillColor: '#7dbb8a', fillOpacity: 1 }
    },
    znt: {
      controlId: 'showZNT',
      title: 'Zona Nilai Tanah',
      url: 'https://maretaghea.github.io/GEOJSON/znt.geojson',
      style: { color: '#1b4332', weight: 1, fillColor: '#b7e4c7', fillOpacity: 1 }
    },
    persil: {
      controlId: 'showPersil',
      title: 'Bidang Persil',
      url: 'https://maretaghea.github.io/GEOJSON/persil.geojson',
      style: { color: '#000000', weight: 1, fillColor: '#000000', fillOpacity: 0 }
    },
    toponim: {
      controlId: 'showToponim',
      title: 'Toponim',
      url: 'https://maretaghea.github.io/GEOJSON/toponim.geojson',
      style: { color: '#ffffff', weight: 1, fillOpacity: 1 }
    }
  };
  const toponimCategoryColors = {
    'Fasilitas Umum dan Sosial': '#2563eb',
    'Industri': '#7c3aed',
    'Kebun': '#15803d',
    'Pariwisata dan Hiburan': '#db2777',
    'Perkantoran dan Perdagangan-Jasa': '#ea580c',
    'Permukiman': '#64748b',
    'Pertahanan dan Keamanan': '#dc2626',
    'RTH dan Sejenis': '#0d9488',
    'Unsur Alam/Buatan': '#0891b2'
  };
  const fallbackToponimColor = '#475569';
  const landUseColors = {
    'Gedung Pertemuan': '#9b5de5',
    'Hotel/Motel/Penginapan': '#c77dff',
    'Industri Aneka Pangan': '#6c4c93',
    'Industri Lainnya': '#493267',
    'Instalasi Air Bersih': '#0077b6',
    'Jalan': '#6c757d',
    'Kampung': '#e76f51',
    'Kantor Swasta': '#f77f00',
    'Kantor/Bangunan Militer': '#343a40',
    'Kantor/Instansi Pemerintahan': '#d62828',
    'Kebun': '#6a994e',
    'Kolam/Empang/Tebat': '#4cc9f0',
    'Lapangan Olahraga': '#2a9d8f',
    'Lembaga Keuangan/Bank': '#fcbf49',
    'Makam Umum': '#8d7b68',
    'Masjid/Langgar/Surau': '#198754',
    'Pekarangan': '#b5c99a',
    'Pendidikan Dasar': '#4361ee',
    'Pendidikan Khusus': '#4895ef',
    'Perbengkelan Khusus': '#bc6c25',
    'Perbengkelan Umum': '#e09f3e',
    'Pertokoan': '#f9844a',
    'Perumahan': '#f4a261',
    'Pusdiklat': '#7209b7',
    'Puskesmas/Balai Kesehatan': '#e63946',
    'Rumah Makan/Resto/Cafe': '#fb8500',
    'Sawah': '#a7c957',
    'Tegalan/Ladang': '#386641',
    'Tempat Pengobatan Khusus': '#f72585',
    'Tempat Rekreasi': '#00b4d8',
    'Terminal Khusus/Pool': '#495057',
    'Toko/Warung/Kios/Mart': '#ff9f1c'
  };
  const fallbackLandUseColor = '#94a3b8';
  const zntPriceClasses = [
    { label: '100.000 - 200.000', fill: '#b7e4c7', border: '#40916c' },
    { label: '200.000 - 500.000', fill: '#2d6a4f', border: '#1b4332' },
    { label: '500.000 - 1.000.000', fill: '#ffd166', border: '#e09f00' },
    { label: '2.000.000 - 5.000.000', fill: '#e63946', border: '#9d0208' }
  ];
  const fallbackZntColor = { fill: '#94a3b8', border: '#475569' };
  const layers = {};
  const layerData = {};
  const opacityControl = document.getElementById('opacityLayer');
  const opacityValue = document.getElementById('opacityLayerVal');

  function setStatus(message, state) {
    const text = document.getElementById('statusText');
    const dot = document.getElementById('statusDot');
    if (text) text.textContent = message;
    if (dot) dot.className = 'status-dot' + (state ? ' ' + state : '');
  }

  function isVisible(config) {
    return document.getElementById(config.controlId).checked;
  }

  function updateLegends() {
    const selected = document.querySelector('input[name="thematicLayer"]:checked');
    const toponimControl = document.getElementById('showToponim');
    document.querySelectorAll('.legend-group[data-layer]').forEach(group => {
      group.hidden = group.dataset.layer === 'showToponim'
        ? !toponimControl.checked
        : !selected || group.dataset.layer !== selected.id;
    });
  }

  function renderLegend(group, items, isPointLegend) {
    const container = group.querySelector('.legend-entries');
    container.replaceChildren();

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'legend-key';
      const symbol = document.createElement('span');
      symbol.className = 'swatch' + (isPointLegend ? ' legend-dot' : '');
      symbol.style.backgroundColor = item.backgroundColor || item.color;
      symbol.style.borderColor = item.borderColor || (isPointLegend ? '#ffffff' : item.color);
      if (isPointLegend) symbol.style.setProperty('--dot-color', item.color);
      const label = document.createElement('span');
      label.textContent = item.label;
      row.append(symbol, label);
      container.appendChild(row);
    });
  }

  function renderThematicLegends() {
    ['persil'].forEach(key => {
      const config = configs[key];
      renderLegend(
        document.querySelector('.legend-group[data-layer="' + config.controlId + '"]'),
        [{
          label: config.legendLabel,
          color: config.style.color,
          backgroundColor: 'transparent',
          borderColor: config.style.color
        }],
        false
      );
    });
    renderLegend(
      document.querySelector('.legend-group[data-layer="' + configs.pl.controlId + '"]'),
      Object.entries(landUseColors).map(([label, color]) => ({ label: label, color: color })),
      false
    );
    renderLegend(
      document.querySelector('.legend-group[data-layer="' + configs.znt.controlId + '"]'),
      zntPriceClasses.map(priceClass => ({
        label: priceClass.label,
        color: priceClass.fill
      })),
      false
    );
  }

  function getLandUseColor(feature) {
    const category = feature.properties && feature.properties.PGT;
    return landUseColors[category] || fallbackLandUseColor;
  }

  function activateThematicLayer(selectedId) {
    Object.entries(configs).forEach(([key, config]) => {
      if (key === 'toponim') return;
      const control = document.getElementById(config.controlId);
      control.checked = config.controlId === selectedId;
      const layer = layers[key];
      if (!layer) return;
      if (control.checked && !map.hasLayer(layer)) layer.addTo(map);
      else if (!control.checked && map.hasLayer(layer)) map.removeLayer(layer);
    });

    const selectedKey = Object.keys(configs).find(key => configs[key].controlId === selectedId);
    const selected = configs[selectedKey];
    const loaded = Boolean(layers[selectedKey]);
    setStatus(
      (loaded ? 'Layer aktif: ' : 'Memuat layer ') + selected.title + (loaded ? '' : '...'),
      loaded ? 'ok' : 'loading'
    );
    updateLegends();
    keepToponimOnTop();
  }

  function keepToponimOnTop() {
    if (layers.toponim && map.hasLayer(layers.toponim)) {
      layers.toponim.bringToFront();
    }
  }

  function applySharedOpacity(value) {
    const opacity = Math.max(0, Math.min(1, Number(value)));
    Object.entries(layers).forEach(([key, layer]) => {
      const fillOpacity = configs[key].style.fillOpacity;
      layer.setStyle({ opacity: opacity, fillOpacity: fillOpacity * opacity });
    });
    if (opacityValue) opacityValue.textContent = Math.round(opacity * 100) + '%';
  }

  async function loadLayer(key, config, suppliedData) {
    let data = suppliedData;
    if (!data) {
      data = await SIP_AUTH.loadSpatialLayer(key);
    }
    if (!data) {
      const response = await fetch(config.url);
      if (!response.ok) {
        throw new Error('HTTP ' + response.status + ' saat memuat ' + config.title);
      }
      data = await response.json();
    }
    if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('Format GeoJSON ' + config.title + ' tidak valid.');
    }
    data = SIP_AUTH.sanitizePublicLayer(key, data);

    const options = {
      style: feature => {
        if (key === 'pl') {
          return {
            color: '#59636e',
            weight: config.style.weight,
            fillColor: getLandUseColor(feature),
            fillOpacity: config.style.fillOpacity
          };
        }
        if (key === 'znt') {
          const priceClass = zntPriceClasses.find(
            item => item.label === (feature.properties && feature.properties.ZNT)
          ) || fallbackZntColor;
          return {
            color: priceClass.border,
            weight: config.style.weight,
            fillColor: priceClass.fill,
            fillOpacity: config.style.fillOpacity
          };
        }
        if (key !== 'toponim') return config.style;
        const category = feature.properties && feature.properties.JENIS_UTAM;
        const color = toponimCategoryColors[category] || fallbackToponimColor;
        return {
          color: '#ffffff',
          weight: config.style.weight,
          fillColor: color,
          fillOpacity: config.style.fillOpacity
        };
      },
      pointToLayer: function (feature, latlng) {
        const category = feature.properties && feature.properties.JENIS_UTAM;
        const color = key === 'toponim'
          ? toponimCategoryColors[category] || fallbackToponimColor
          : key === 'pl'
            ? getLandUseColor(feature)
            : config.style.fillColor;
        return L.circleMarker(latlng, {
          radius: key === 'toponim' ? 5 : 6,
          color: key === 'toponim' ? '#ffffff' : config.style.color,
          weight: config.style.weight,
          fillColor: color,
          fillOpacity: config.style.fillOpacity
        });
      },
      onEachFeature: function (feature, featureLayer) {
        SIP.bindFeatureInfo(
          feature,
          featureLayer,
          config.title,
          key === 'persil' ? ['nop', 'name'] : []
        );
        featureLayer.on('click', function () {
          if (window.SIP_ADMIN_MAP) {
            window.SIP_ADMIN_MAP.selectFeature(key, featureLayer);
          }
        });
      }
    };

    const layer = L.geoJSON(data, options);
    layers[key] = layer;
    layerData[key] = data;
    if (key === 'toponim') {
      const categories = [...new Set(data.features
        .map(feature => feature.properties && feature.properties.JENIS_UTAM)
        .filter(Boolean))];
      renderLegend(
        document.querySelector('.legend-group[data-layer="' + config.controlId + '"]'),
        categories.map(category => ({
          label: category,
          color: toponimCategoryColors[category] || fallbackToponimColor
        })),
        true
      );
    } else if (key === 'pl') {
      const categories = [...new Set(data.features
        .map(feature => feature.properties && feature.properties.PGT)
        .filter(Boolean))];
      renderLegend(
        document.querySelector('.legend-group[data-layer="' + config.controlId + '"]'),
        categories.map(category => ({
          label: category,
          color: landUseColors[category] || fallbackLandUseColor
        })),
        false
      );
    } else if (key === 'znt') {
      const categories = [...new Set(data.features
        .map(feature => feature.properties && feature.properties.ZNT)
        .filter(Boolean))];
      renderLegend(
        document.querySelector('.legend-group[data-layer="' + config.controlId + '"]'),
        categories.map(category => {
          const priceClass = zntPriceClasses.find(item => item.label === category);
          return {
            label: category,
            color: priceClass ? priceClass.fill : fallbackZntColor.fill
          };
        }),
        false
      );
    }
    if (isVisible(config)) layer.addTo(map);
    layer.on('add', keepToponimOnTop);
    layer.on('remove', updateLegends);
    return layer;
  }

  async function replaceLayerData(key, data) {
    const config = configs[key];
    if (!config) {
      throw new Error('Layer spasial tidak dikenal.');
    }
    const oldLayer = layers[key];
    if (oldLayer && map.hasLayer(oldLayer)) map.removeLayer(oldLayer);
    delete layers[key];
    const replacement = await loadLayer(key, config, data);
    applySharedOpacity(opacityControl ? opacityControl.value : 1);
    return replacement;
  }

  Object.keys(configs).forEach(key => {
    const config = configs[key];
    const control = document.getElementById(config.controlId);
    control.addEventListener('change', () => {
      if (key === 'toponim') {
        if (layers.toponim) {
          if (control.checked) layers.toponim.addTo(map);
          else map.removeLayer(layers.toponim);
        }
        updateLegends();
        keepToponimOnTop();
      } else if (control.checked) {
        activateThematicLayer(config.controlId);
      }
    });
  });

  if (opacityControl) {
    opacityControl.addEventListener('input', event => {
      applySharedOpacity(event.target.value);
    });
  }

  SIP.layers = layers;
  SIP.layerData = layerData;
  SIP.replaceLayerData = replaceLayerData;
  SIP.setStatus = setStatus;
  configs.persil.legendLabel = 'Batas bidang persil';
  renderThematicLegends();
  setStatus('Memuat GeoJSON dari GitHub...', 'loading');
  updateLegends();

  SIP.layersReady = Promise.allSettled(
    Object.entries(configs).map(([key, config]) => loadLayer(key, config))
  ).then(results => {
    if (opacityControl) applySharedOpacity(opacityControl.value);
    const errors = results
      .map((result, index) => result.status === 'rejected'
        ? Object.values(configs)[index].title + ': ' + result.reason.message
        : null)
      .filter(Boolean);

    if (errors.length) {
      console.error('Gagal memuat GeoJSON:', errors);
      setStatus('Sebagian layer gagal dimuat. ' + errors.join(' '), 'error');
    } else {
      setStatus('Semua layer GeoJSON berhasil dimuat.', 'ok');
    }
    return layers;
  });

  document.getElementById('zoomAll').addEventListener('click', () => {
    const overlays = Object.values(layers).filter(layer => map.hasLayer(layer));
    if (SIP.drawnItems && SIP.drawnItems.getLayers().length) overlays.push(SIP.drawnItems);
    if (SIP.importedItems && SIP.importedItems.getLayers().length) overlays.push(SIP.importedItems);
    if (overlays.length) {
      const group = L.featureGroup(overlays);
      if (group.getBounds().isValid()) {
        map.fitBounds(group.getBounds(), { padding: [25, 25], maxZoom: 18 });
        return;
      }
    }
    map.fitBounds(SIP.bounds, { padding: [35, 35] });
  });
})();
