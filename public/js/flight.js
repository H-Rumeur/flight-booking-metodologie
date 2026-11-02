const table = document.getElementById('flightTable');
const searchInput = document.getElementById('searchInput');
const sortDepartureBtn = document.getElementById('sortDeparture');
const sortArrivalBtn = document.getElementById('sortArrival');

if (table && searchInput) {
  //🔎 Filtrage en direct
  searchInput.addEventListener('input', () => {
    const filter = searchInput.value.toLowerCase();
    const rows = table.querySelectorAll('tr');
    rows.forEach((row, index) => {
      if (index === 0) return; // ignorer header
      const rowText = row.innerText.toLowerCase();
      row.style.display = rowText.includes(filter) ? '' : 'none';
    });
  });

  // Tri par colonnes
  sortDepartureBtn.addEventListener('click', () => sortTable(3)); // colonne heure départ
  sortArrivalBtn.addEventListener('click', () => sortTable(4));   // colonne heure arrivée

  function sortTable(colIndex) {
    const rows = Array.from(table.querySelectorAll('tr')).slice(1); // ignorer header
    rows.sort((a, b) => new Date(a.cells[colIndex].innerText) - new Date(b.cells[colIndex].innerText));
    rows.forEach(row => table.appendChild(row));
  }

  // Event bubbling pour les boutons
  table.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON') {
      const row = e.target.closest('tr');
      const flightNumber = row.cells[0].innerText;
      console.log(`Bouton cliqué pour le vol : ${flightNumber}`);
    }
  });
}


if(table){
  const rows = flightTable.querySelectorAll('tr');
   rows.forEach(row => {
    const button = row.querySelector('button');
    if (button) {
      button.addEventListener('click', (e) => {
        console.log("🟢 Niveau 1 — Button selezionato");
       // e.preventDefault();
        // e.stopPropagation(); // Active pour bloquer la propagation vers les parents
      });
    }

    row.addEventListener('click', (e) => {
      console.log("🟡 Niveau 2 — riga selezionata");
      // e.stopPropagation();
    });
  });

  flightTable.addEventListener('click', (e) => {
    console.log("🔴 Niveau 3 — Tabella selezionata");
  });
}