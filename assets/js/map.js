// Fitur: inisialisasi peta, batas tampilan, dan pembaruan koordinat.
(function () {
  const bounds = L.latLngBounds(
    [-7.382311349854716, 110.32830087640826],
    [-7.3621106558689755, 110.3444938321317]
  );

  const map = L.map('map', { zoomControl: true }).fitBounds(bounds, { padding: [35, 35] });

  window.SIP = window.SIP || {};
  SIP.map = map;
  SIP.bounds = bounds;

  L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

  map.on('mousemove', function (e) {
    document.getElementById('coordinateText').textContent =
      'Koordinat: ' + e.latlng.lat.toFixed(6) + ', ' + e.latlng.lng.toFixed(6);
  });

  window.addEventListener('resize', function () { map.invalidateSize(); });
  setTimeout(function () { map.invalidateSize(); }, 250);
})();
