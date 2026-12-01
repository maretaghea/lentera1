// Fitur: pilihan peta dasar.
(function () {
  const map = SIP.map;
  const baseMaps = {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap'
    }),
    topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17, attribution: '&copy; OpenTopoMap'
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, attribution: 'Tiles &copy; Esri'
    }),
    light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd', maxZoom: 20, attribution: '&copy; OpenStreetMap &copy; CARTO'
    })
  };

  baseMaps.osm.addTo(map);

  document.querySelectorAll('.base-choice').forEach(button => {
    button.addEventListener('click', () => {
      Object.values(baseMaps).forEach(layer => map.removeLayer(layer));
      baseMaps[button.dataset.base].addTo(map);
      document.querySelectorAll('.base-choice').forEach(item => {
        item.classList.toggle('active', item === button);
      });
    });
  });

  SIP.baseMaps = baseMaps;
})();
