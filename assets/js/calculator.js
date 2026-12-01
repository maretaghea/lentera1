// Fitur: kalkulator estimasi nilai tanah.
(function () {
  function calculate() {
    const area = Number(document.getElementById('areaInput').value) || 0;
    const price = Number(document.getElementById('priceInput').value) || 0;
    document.getElementById('totalValue').textContent =
      new Intl.NumberFormat('id-ID', {
        style: 'currency', currency: 'IDR', maximumFractionDigits: 0
      }).format(area * price);
  }

  document.getElementById('areaInput').addEventListener('input', calculate);
  document.getElementById('priceInput').addEventListener('input', calculate);
})();
