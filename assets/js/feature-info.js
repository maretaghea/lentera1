// Popup atribut untuk fitur GeoJSON.
(function () {
  function escapeHtml(value) {
    return String(value ?? '-').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[char]));
  }

  SIP.bindFeatureInfo = function (feature, featureLayer, title, excludedProperties) {
    const excluded = new Set((excludedProperties || []).map(key => key.toLowerCase()));
    const rows = Object.entries(feature.properties || {})
      .filter(([key]) => key.toLowerCase() !== 'bbox' && !excluded.has(key.toLowerCase()))
      .map(([key, value]) => {
        const displayValue = value !== null && typeof value === 'object'
          ? JSON.stringify(value)
          : value;
        return '<tr><td>' + escapeHtml(key.replaceAll('_', ' ')) +
          '</td><td>' + escapeHtml(displayValue) + '</td></tr>';
      })
      .join('');

    if (rows) {
      featureLayer.bindPopup(
        '<div class="popup-title">' + escapeHtml(title) + '</div>' +
        '<table class="popup-table">' + rows + '</table>',
        { maxWidth: 360, minWidth: 250 }
      );
    }
  };
})();
