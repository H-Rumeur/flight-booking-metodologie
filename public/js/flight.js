(() => {
  // Mobile navigation toggle
  const navToggle = document.getElementById('navToggle');
  const mainNav = document.getElementById('mainNav');
  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      mainNav.classList.toggle('is-open');
    });
  }

  // Confirm destructive actions (flight deletion, reservation cancellation)
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      const message = form.getAttribute('data-confirm') || 'Confirmer cette action ?';
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    });
  });

  // Flights table live filtering and sorting
  const table = document.getElementById('flightTable');
  const searchInput = document.getElementById('searchInput');
  const resultsCount = document.getElementById('flightsCount');
  const sortDepartureBtn = document.getElementById('sortDeparture');
  const sortArrivalBtn = document.getElementById('sortArrival');
  const sortPriceBtn = document.getElementById('sortPrice');

  if (!table) return;

  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  const sortState = {
    key: null,
    asc: true,
  };

  function updateCounter() {
    if (!resultsCount) return;
    const rows = Array.from(tbody.querySelectorAll('tr[data-flight-row]'));
    const visible = rows.filter((row) => row.style.display !== 'none').length;
    resultsCount.textContent = `${visible} vol${visible > 1 ? 's' : ''} affiché${visible > 1 ? 's' : ''}`;
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim().toLowerCase();
      const rows = tbody.querySelectorAll('tr[data-flight-row]');
      rows.forEach((row) => {
        const searchable = (row.getAttribute('data-search') || row.innerText).toLowerCase();
        row.style.display = searchable.includes(query) ? '' : 'none';
      });
      updateCounter();
    });
  }

  function sortRows(dataAttr, isNumeric = false) {
    const rows = Array.from(tbody.querySelectorAll('tr[data-flight-row]'));
    if (sortState.key === dataAttr) {
      sortState.asc = !sortState.asc;
    } else {
      sortState.key = dataAttr;
      sortState.asc = true;
    }

    rows.sort((a, b) => {
      const valA = a.getAttribute(dataAttr) || '';
      const valB = b.getAttribute(dataAttr) || '';
      const cmp = isNumeric
        ? Number(valA) - Number(valB)
        : new Date(valA).getTime() - new Date(valB).getTime();
      return sortState.asc ? cmp : -cmp;
    });

    rows.forEach((row) => tbody.appendChild(row));
  }

  if (sortDepartureBtn) {
    sortDepartureBtn.addEventListener('click', () => sortRows('data-departure'));
  }
  if (sortArrivalBtn) {
    sortArrivalBtn.addEventListener('click', () => sortRows('data-arrival'));
  }
  if (sortPriceBtn) {
    sortPriceBtn.addEventListener('click', () => sortRows('data-price', true));
  }
})();
