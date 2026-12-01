
// Pencarian atribut dari GeoJSON yang sudah dimuat dari GitHub.
(function () {
  const searchButton = document.getElementById('searchBtn');
  const searchInput = document.getElementById('searchText');
  const output = document.getElementById('searchResults');

  function escapeHtml(value) {
    return String(value ?? '-').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function getSelectedLayer() {
    const selected = document.querySelector(
      'input[name="thematicLayer"]:checked'
    );

    return selected ? selected.value : null;
  }

  async function search() {
    const query = searchInput.value.trim();
    const selectedLayer = getSelectedLayer();

    if (!query) {
      output.textContent = 'Masukkan kata kunci pencarian.';
      return;
    }

    if (!selectedLayer) {
      output.textContent = 'Pilih layer yang akan dicari.';
      return;
    }

    output.textContent = 'Sedang mencari data...';
    searchButton.disabled = true;

    try {
      await SIP.layersReady;
      const collection = SIP.layerData[selectedLayer];
      if (!collection) {
        throw new Error('Data GeoJSON layer ini tidak berhasil dimuat.');
      }

      const keyword = query.toLocaleLowerCase();
      const features = collection.features.filter(feature =>
        Object.values(feature.properties || {}).some(value =>
          value !== null && String(value).toLocaleLowerCase().includes(keyword)
        )
      );

      if (!features.length) {
        output.textContent =
          'Data tidak ditemukan. Periksa kata kunci atau atribut bidang.';
        return;
      }

      output.innerHTML =
        '<p><strong>' + features.length +
        '</strong> hasil ditemukan.</p>' +
        features.map((feature, index) => {
          const properties = getDisplayProperties(feature.properties || {}, selectedLayer);

          const entries = Object.entries(properties)
            .filter(([, value]) =>
              value !== null && String(value).trim() !== ''
            );

          const title = entries.length
            ? entries[0][1]
            : 'Hasil ' + (index + 1);

          return `
            <div class="result-item">
              <strong>${escapeHtml(title)}</strong>
              <div class="result-label">
                ${escapeHtml(selectedLayer.toUpperCase())}
              </div>
              <button
                class="btn result-button"
                data-result="${index}">
                Lihat pada peta
              </button>
            </div>
          `;
        }).join('');

      output.querySelectorAll('[data-result]').forEach(button => {
        button.addEventListener('click', () => {
          const feature = features[Number(button.dataset.result)];

          if (!feature.geometry) {
            alert('Geometri bidang tidak tersedia.');
            return;
          }

          const geoJsonLayer = L.geoJSON(feature);
          const bounds = geoJsonLayer.getBounds();

          if (bounds.isValid()) {
            if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
              SIP.map.setView(bounds.getCenter(), 18);
            } else {
              SIP.map.fitBounds(bounds, {
                padding: [30, 30],
                maxZoom: 19
              });
            }
          }

          const properties = getDisplayProperties(feature.properties || {}, selectedLayer);

          document.getElementById('featureInfo').innerHTML =
            '<div class="popup-title">Informasi Bidang</div>' +
            '<table>' +
            Object.entries(properties).map(([key, value]) =>
              '<tr><td>' + escapeHtml(key) +
              '</td><td>' + escapeHtml(value) + '</td></tr>'
            ).join('') +
            '</table>';
        });
      });

    } catch (error) {
      console.error('Kesalahan pencarian:', error);
      output.textContent = 'Pencarian gagal: ' + error.message;
    } finally {
      searchButton.disabled = false;
    }
  }

  function getDisplayProperties(properties, layerKey) {
    return Object.fromEntries(
      Object.entries(properties).filter(([key]) =>
        layerKey !== 'persil' || !['nop', 'name'].includes(key.toLowerCase())
      )
    );
  }

  searchButton.addEventListener('click', search);

  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      search();
    }
  });
})();
