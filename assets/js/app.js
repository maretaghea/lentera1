// File penghubung/pengecekan bahwa seluruh modul SIP sudah dimuat.
(function () {
  console.info('SIP Kleteran siap digunakan.', {
    map: !!(window.SIP && SIP.map),
    layers: !!(window.SIP && SIP.layers)
  });
})();
