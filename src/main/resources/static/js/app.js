/* Bus Travel Booking Management System - frontend logic (Vanilla JS + Fetch API) */
const API = '/api/v1/bus-bookings';
const PAGE_SIZE = 5;
const CITIES = ['Bengaluru', 'Chennai', 'Coimbatore', 'Goa', 'Hubballi', 'Hyderabad', 'Kochi', 'Mangaluru',
                'Mumbai', 'Mysuru', 'Pune', 'Shivamogga', 'Udupi'];

let allBookings = [];
let filtered = [];
let currentPage = 1;
let pendingCancelId = null;

const $ = (id) => document.getElementById(id);
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v) => Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------------------------------------------------------------- API helper */
async function api(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch (e) {
    throw new Error('Cannot reach the server. Make sure the Spring Boot application is running.');
  }
  if (!res.ok) {
    let msg = `Request failed (HTTP ${res.status}).`;
    try { const body = await res.json(); if (body.message) msg = body.message; } catch (e) { /* no body */ }
    throw new Error(msg);
  }
  return res.status === 204 ? null : res.json();
}

/* ---------------------------------------------------------------- alerts */
function showAlert(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `alert alert-${type} alert-dismissible shadow-sm`;
  el.setAttribute('role', 'alert');
  el.innerHTML = `${esc(message)}<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>`;
  $('alertBox').appendChild(el);
  setTimeout(() => bootstrap.Alert.getOrCreateInstance(el).close(), 5000);
}

/* ---------------------------------------------------------------- navigation */
function showSection(name) {
  document.querySelectorAll('.page-section').forEach((s) => s.classList.add('d-none'));
  $('sec-' + name).classList.remove('d-none');
  document.querySelectorAll('.sidebar .nav-link[data-section]').forEach((l) =>
    l.classList.toggle('active', l.dataset.section === name));
  $('sidebar').classList.remove('open');
  if (name === 'book' && !$('bookingId').value) resetForm();
  if (name !== 'book' && $('bookingId').value) resetForm();
}

/* ---------------------------------------------------------------- bookings */
async function loadBookings() {
  try {
    allBookings = await api(API);
    allBookings.sort((a, b) => b.bookingId - a.bookingId);
    applySearch();
    renderDashboard();
  } catch (e) {
    allBookings = [];
    applySearch();
    renderDashboard();
    showAlert(e.message, 'danger');
  }
}

function applySearch() {
  const q = $('searchInput').value.trim().toLowerCase();
  filtered = q ? allBookings.filter((b) => b.passengerName.toLowerCase().includes(q)) : allBookings.slice();
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > pages) currentPage = pages;
  renderTable();
}

function renderTable() {
  const body = $('bookingsBody');
  if (!filtered.length) {
    body.innerHTML = `<tr><td colspan="9" class="text-center py-4">${allBookings.length ? 'No bookings match your search.' : 'No bookings yet. Use Book Ticket to add the first one.'}</td></tr>`;
  } else {
    const start = (currentPage - 1) * PAGE_SIZE;
    body.innerHTML = filtered.slice(start, start + PAGE_SIZE).map((b) => `
      <tr>
        <td>${b.bookingId}</td><td>${esc(b.passengerName)}</td><td>${esc(b.busNumber)}</td>
        <td>${esc(b.source)}</td><td>${esc(b.destination)}</td><td>${esc(b.travelDate)}</td>
        <td>${seatLink(b)}</td><td>₹${money(b.ticketFare)}</td>
        <td class="text-nowrap">
          <button class="btn btn-sm btn-outline-primary me-1" data-edit="${b.bookingId}"><i class="bi bi-pencil-square"></i> Edit</button>
          <button class="btn btn-sm btn-outline-danger" data-cancel="${b.bookingId}"><i class="bi bi-x-circle"></i> Cancel</button>
          <button class="btn btn-sm btn-outline-success ms-1" data-ticket="${b.bookingId}"><i class="bi bi-printer"></i> Ticket</button>
        </td>
      </tr>`).join('');
  }
  renderPagination();
}

function renderPagination() {
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const from = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(currentPage * PAGE_SIZE, filtered.length);
  $('pageInfo').textContent = `Showing ${from}–${to} of ${filtered.length}`;
  let html = `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${currentPage - 1}">Previous</a></li>`;
  for (let i = 1; i <= pages; i++) {
    html += `<li class="page-item ${i === currentPage ? 'active' : ''}"><a class="page-link" href="#" data-page="${i}">${i}</a></li>`;
  }
  html += `<li class="page-item ${currentPage === pages ? 'disabled' : ''}"><a class="page-link" href="#" data-page="${currentPage + 1}">Next</a></li>`;
  $('pagination').innerHTML = html;
}

function renderDashboard() {
  $('statTotal').textContent = allBookings.length;
  $('statRevenue').textContent = '₹' + money(allBookings.reduce((s, b) => s + Number(b.ticketFare), 0));
  $('statToday').textContent = allBookings.filter((b) => b.travelDate === todayStr()).length;
  const latest = allBookings.slice(0, 5);
  $('latestBody').innerHTML = latest.length
    ? latest.map((b) => `<tr><td>${b.bookingId}</td><td>${esc(b.passengerName)}</td><td>${esc(b.busNumber)}</td>
        <td>${esc(b.source)} → ${esc(b.destination)}</td><td>${esc(b.travelDate)}</td><td>${seatLink(b)}</td></tr>`).join('')
    : '<tr><td colspan="6" class="text-center py-3">No bookings yet.</td></tr>';
}

/* ---------------------------------------------------------------- form */
function formData() {
  return {
    passengerName: $('passengerName').value.trim(),
    busNumber: $('busNumber').value.trim(),
    source: $('source').value,
    destination: $('destination').value,
    travelDate: $('travelDate').value || null,
    seatNumber: $('seatNumber').value === '' ? null : Number($('seatNumber').value),
    ticketFare: $('ticketFare').value === '' ? null : Number($('ticketFare').value)
  };
}

function resetForm() {
  $('bookingForm').reset();
  $('bookingId').value = '';
  $('source').value = '';
  $('destination').value = '';
  $('routeNote').textContent = '';
  syncDisabled();
  $('formTitle').textContent = 'Book a Ticket';
  $('submitBtn').innerHTML = '<i class="bi bi-check2-circle"></i> Book Ticket';
}

async function submitForm(ev) {
  ev.preventDefault();
  const id = $('bookingId').value;
  const editing = id !== '';
  if (!$('busNumber').value) return showAlert('No bus is available for the selected route.', 'warning');
  if (!$('seatNumber').value) return showAlert('Please choose a seat from the bus seat layout.', 'warning');
  try {
    const saved = await api(editing ? `${API}/${id}` : API, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(formData()) });
    showAlert(editing ? 'Ticket updated successfully.' : `Ticket booked successfully. Your Booking ID is ${saved.bookingId}.`);
    resetForm();
    await loadBookings();
    showSection('bookings');
    showTicket(saved);
  } catch (e) {
    showAlert(e.message, 'danger');
  }
}

async function startEdit(id) {
  try {
    const b = await api(`${API}/${id}`);
    showSection('book');
    $('bookingId').value = b.bookingId;
    $('passengerName').value = b.passengerName;
    $('busNumber').value = b.busNumber;
    $('source').value = b.source;
    $('destination').value = b.destination;
    $('travelDate').value = b.travelDate;
    $('seatNumber').value = b.seatNumber;
    $('ticketFare').value = Number(b.ticketFare).toFixed(2);
    updateRoute(true);
    $('formTitle').textContent = `Update Ticket #${b.bookingId}`;
    $('submitBtn').innerHTML = '<i class="bi bi-check2-circle"></i> Update Ticket';
  } catch (e) {
    showAlert(e.message, 'danger');
  }
}

const cancelModal = () => bootstrap.Modal.getOrCreateInstance($('cancelModal'));

function askCancel(id) {
  const b = allBookings.find((x) => x.bookingId === id);
  pendingCancelId = id;
  $('cancelText').textContent = b
    ? `Cancel ticket #${b.bookingId} for ${b.passengerName} (seat ${b.seatNumber}, bus ${b.busNumber}, ${b.travelDate})? This cannot be undone.`
    : `Cancel ticket #${id}? This cannot be undone.`;
  cancelModal().show();
}

async function confirmCancel() {
  try {
    await api(`${API}/${pendingCancelId}`, { method: 'DELETE' });
    cancelModal().hide();
    showAlert('Ticket cancelled successfully.');
    await loadBookings();
  } catch (e) {
    cancelModal().hide();
    showAlert(e.message, 'danger');
  }
}

/* ---------------------------------------------------------------- reports */
function renderReport(targetId, list, label) {
  const t = $(targetId);
  if (!list.length) {
    t.innerHTML = `<div class="empty-note">No bookings found for ${esc(label)}.</div>`;
    return;
  }
  const total = list.reduce((s, b) => s + Number(b.ticketFare), 0);
  t.innerHTML = `<div class="report-summary">${list.length} booking(s) · Total fare ₹${money(total)}</div>
    <div class="table-responsive"><table class="table table-sm table-striped">
      <thead><tr><th>ID</th><th>Passenger</th><th>Bus</th><th>Route</th><th>Date</th><th>Seat</th><th>Fare</th></tr></thead>
      <tbody>${list.map((b) => `<tr><td>${b.bookingId}</td><td>${esc(b.passengerName)}</td><td>${esc(b.busNumber)}</td>
        <td>${esc(b.source)} → ${esc(b.destination)}</td><td>${esc(b.travelDate)}</td><td>${seatLink(b)}</td>
        <td>₹${money(b.ticketFare)}</td></tr>`).join('')}</tbody></table></div>`;
}

async function runReport(url, targetId, label) {
  $(targetId).innerHTML = '<div class="empty-note">Loading…</div>';
  try {
    renderReport(targetId, await api(url), label);
  } catch (e) {
    $(targetId).innerHTML = '';
    showAlert(e.message, 'danger');
  }
}

function routeReport() {
  const s = $('rrSource').value, d = $('rrDest').value;
  if (!s || !d) return showAlert('Select both source and destination.', 'warning');
  if (s === d) return showAlert('Source and destination must not be the same.', 'warning');
  runReport(`${API}/reports/route?source=${encodeURIComponent(s)}&dest=${encodeURIComponent(d)}`, 'routeResult', `${s} → ${d}`);
}
function dateReport() {
  const d = $('rdDate').value;
  if (!d) return showAlert('Select a travel date.', 'warning');
  runReport(`${API}/reports/date?travelDate=${encodeURIComponent(d)}`, 'dateResult', d);
}
function passengerReport() {
  const n = $('rpName').value.trim();
  if (!n) return showAlert('Enter a passenger name.', 'warning');
  runReport(`${API}/reports/passenger?passengerName=${encodeURIComponent(n)}`, 'passengerResult', n);
}

/* ---------------------------------------------------------------- init */
function fillCities() {
  document.querySelectorAll('.city-select').forEach((sel) => {
    sel.innerHTML = '<option value="">Select city</option>' + CITIES.map((c) => `<option value="${c}">${c}</option>`).join('');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  fillCities();
  $('travelDate').min = todayStr();

  document.querySelectorAll('.sidebar .nav-link[data-section]').forEach((l) =>
    l.addEventListener('click', (e) => { e.preventDefault(); showSection(l.dataset.section); }));
  $('logoutLink').addEventListener('click', (e) => {
    e.preventDefault();
    showSection('dashboard');
    showAlert('You have been logged out. (This demo project has no login screen.)', 'info');
  });
  $('menuToggle').addEventListener('click', () => $('sidebar').classList.toggle('open'));

  $('bookingForm').addEventListener('submit', submitForm);
  $('resetBtn').addEventListener('click', resetForm);
  $('searchInput').addEventListener('input', () => { currentPage = 1; applySearch(); });

  $('bookingsBody').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit]');
    const cancel = e.target.closest('[data-cancel]');
    if (edit) startEdit(Number(edit.dataset.edit));
    if (cancel) askCancel(Number(cancel.dataset.cancel));
  });
  $('pagination').addEventListener('click', (e) => {
    e.preventDefault();
    const a = e.target.closest('[data-page]');
    if (!a || a.parentElement.classList.contains('disabled')) return;
    currentPage = Number(a.dataset.page);
    renderTable();
  });
  $('confirmCancelBtn').addEventListener('click', confirmCancel);

  $('routeBtn').addEventListener('click', routeReport);
  $('dateBtn').addEventListener('click', dateReport);
  $('passengerBtn').addEventListener('click', passengerReport);

  loadBookings();
});


/* =====================================================================
   NEW FEATURES (added in MiniProject version)
   1. Auto capital letters   2. Route -> bus number + fare
   3. Visual bus seat layout 4. Print / download ticket
   ===================================================================== */

/* ---------- 1. First letter of every word in capital ---------- */
function capitalizeWords(text) {
  return text.replace(/(^|\s)(\S)/g, (m, space, ch) => space + ch.toUpperCase());
}
function autoCapitalize(input) {
  input.addEventListener('input', () => {
    const pos = input.selectionStart;
    const fixed = capitalizeWords(input.value);
    if (fixed !== input.value) {
      input.value = fixed;
      input.setSelectionRange(pos, pos);
    }
  });
}

/* ---------- 2. Route table: [source, destination, bus (A->B), bus (B->A), fare]
        EASY TO MODIFY: add one line to create a new route in both directions.
        City names must match the CITIES list at the top of this file. ---------- */
const ROUTES = [
  ['Bengaluru', 'Mysuru',     'KA-09-1101', 'KA-09-1102', 250],
  ['Bengaluru', 'Shivamogga', 'KA-14-1201', 'KA-14-1202', 450],
  ['Bengaluru', 'Mangaluru',  'KA-19-1301', 'KA-19-1302', 650],
  ['Bengaluru', 'Udupi',      'KA-20-1401', 'KA-20-1402', 700],
  ['Bengaluru', 'Hubballi',   'KA-25-1501', 'KA-25-1502', 750],
  ['Bengaluru', 'Goa',        'KA-01-1601', 'KA-01-1602', 1100],
  ['Bengaluru', 'Chennai',    'KA-02-1701', 'KA-02-1702', 600],
  ['Bengaluru', 'Coimbatore', 'KA-03-1801', 'KA-03-1802', 550],
  ['Bengaluru', 'Kochi',      'KA-04-1901', 'KA-04-1902', 850],
  ['Bengaluru', 'Hyderabad',  'KA-05-2001', 'KA-05-2002', 900],
  ['Bengaluru', 'Pune',       'KA-06-2101', 'KA-06-2102', 1300],
  ['Bengaluru', 'Mumbai',     'KA-07-2201', 'KA-07-2202', 1600],
  ['Shivamogga', 'Mangaluru', 'KA-14-2301', 'KA-14-2302', 400],
  ['Shivamogga', 'Udupi',     'KA-14-2401', 'KA-14-2402', 300],
  ['Shivamogga', 'Hubballi',  'KA-14-2501', 'KA-14-2502', 350],
  ['Shivamogga', 'Mysuru',    'KA-14-2601', 'KA-14-2602', 400],
  ['Shivamogga', 'Goa',       'KA-14-2701', 'KA-14-2702', 650],
  ['Mangaluru', 'Udupi',      'KA-19-2801', 'KA-19-2802', 120],
  ['Mangaluru', 'Goa',        'KA-19-2901', 'KA-19-2902', 700],
  ['Mangaluru', 'Kochi',      'KA-19-3001', 'KA-19-3002', 600],
  ['Mangaluru', 'Mysuru',     'KA-19-3101', 'KA-19-3102', 350],
  ['Hubballi', 'Goa',         'KA-25-3201', 'KA-25-3202', 450],
  ['Hubballi', 'Pune',        'KA-25-3301', 'KA-25-3302', 750],
  ['Mumbai', 'Pune',          'MH-12-3401', 'MH-12-3402', 400],
  ['Mumbai', 'Goa',           'MH-12-3501', 'MH-12-3502', 900],
  ['Pune', 'Goa',             'MH-12-3601', 'MH-12-3602', 800],
  ['Pune', 'Hyderabad',       'MH-12-3701', 'MH-12-3702', 1000],
  ['Chennai', 'Coimbatore',   'TN-09-3801', 'TN-09-3802', 500],
  ['Chennai', 'Hyderabad',    'TN-09-3901', 'TN-09-3902', 850],
  ['Kochi', 'Coimbatore',     'KL-07-4001', 'KL-07-4002', 300]
];
const routeMap = {};
ROUTES.forEach(([a, b, busAB, busBA, fare]) => {
  routeMap[a + '|' + b] = { bus: busAB, fare };
  routeMap[b + '|' + a] = { bus: busBA, fare };
});
const findRoute = (s, d) => routeMap[s + '|' + d] || null;

/** Fills Bus Number and Ticket Fare from the chosen Source and Destination. */
function updateRoute(keepExisting) {
  const s = $('source').value, d = $('destination').value, note = $('routeNote');
  note.className = 'route-note';
  const clear = () => { if (!keepExisting) { $('busNumber').value = ''; $('ticketFare').value = ''; } };
  if (!s || !d) { clear(); note.textContent = ''; return; }
  const r = findRoute(s, d);
  if (r) {
    $('busNumber').value = r.bus;
    $('ticketFare').value = r.fare.toFixed(2);
    note.textContent = `Bus ${r.bus} runs from ${s} to ${d}. Fare ₹${money(r.fare)}.`;
    note.classList.add('ok');
  } else if (keepExisting) {
    note.textContent = '';
  } else {
    clear();
    note.textContent = `Sorry, no bus is available from ${s} to ${d}. Please choose another route.`;
    note.classList.add('bad');
  }
}

/** The same city cannot be both source and destination. */
function syncDisabled() {
  const s = $('source').value, d = $('destination').value;
  Array.from($('destination').options).forEach((o) => { o.disabled = o.value !== '' && o.value === s; });
  Array.from($('source').options).forEach((o) => { o.disabled = o.value !== '' && o.value === d; });
}

function onRouteChange() {
  syncDisabled();
  $('seatNumber').value = '';        // seats differ for each bus, so choose again
  updateRoute(false);
}

/* ---------- 3. Bus seat layout (10 rows x 5 seats = 50 seats; 2 | aisle | 3) ---------- */
const seatModal = () => bootstrap.Modal.getOrCreateInstance($('seatModal'));
let seatState = null;   // { mode: 'select' | 'view', booked: {seat: booking}, selected, mine }

async function getBookedMap(bus, date, excludeId) {
  const list = await api(API);       // always fresh from MySQL
  const map = {};
  list.forEach((b) => {
    if (b.busNumber.toUpperCase() === bus.toUpperCase() && b.travelDate === date && b.bookingId !== excludeId) {
      map[b.seatNumber] = b;
    }
  });
  return map;
}

function seatLink(b) {
  return `<a href="#" class="seat-link" data-seat-view="${b.bookingId}" title="Click to view bus seats">${b.seatNumber}</a>`;
}

function makeSeat(n) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'seat';
  btn.textContent = n;
  const bookedBy = seatState.booked[n];
  if (seatState.mode === 'view' && n === seatState.mine) {
    btn.classList.add('selected');
    btn.title = `Seat ${n} - this ticket`;
    btn.disabled = true;
  } else if (bookedBy) {
    btn.classList.add('booked');
    btn.disabled = true;
    btn.title = `Seat ${n} - booked by ${bookedBy.passengerName}`;
  } else if (seatState.mode === 'select') {
    btn.classList.add(seatState.selected === n ? 'selected' : 'available');
    btn.title = `Seat ${n} - available`;
    btn.addEventListener('click', () => {
      seatState.selected = seatState.selected === n ? null : n;
      drawSeats();
    });
  } else {
    btn.classList.add('available');
    btn.disabled = true;
  }
  return btn;
}

function drawSeats() {
  const wrap = $('seatLayout');
  wrap.innerHTML = '';
  for (let row = 0; row < 10; row++) {
    const base = row * 5;
    const r = document.createElement('div'); r.className = 'seat-row';
    const left = document.createElement('div'); left.className = 'seat-group left';
    const aisle = document.createElement('div'); aisle.className = 'aisle';
    const right = document.createElement('div'); right.className = 'seat-group right';
    left.append(makeSeat(base + 1), makeSeat(base + 2));
    right.append(makeSeat(base + 3), makeSeat(base + 4), makeSeat(base + 5));
    r.append(left, aisle, right);
    wrap.appendChild(r);
  }
  $('seatChosenText').textContent = seatState.mode === 'select'
    ? (seatState.selected ? `Selected seat: ${seatState.selected}` : 'Click an available seat to select it')
    : `Seat ${seatState.mine} is highlighted for this ticket`;
}

/** Opens the seat picker from the booking form. */
async function openSeatPicker() {
  const bus = $('busNumber').value, date = $('travelDate').value;
  if (!$('source').value || !$('destination').value) return showAlert('Select source and destination first.', 'warning');
  if (!bus) return showAlert('No bus is available for the selected route.', 'warning');
  if (!date) return showAlert('Select the travel date first.', 'warning');
  const editId = $('bookingId').value ? Number($('bookingId').value) : null;
  try {
    const booked = await getBookedMap(bus, date, editId);
    seatState = { mode: 'select', booked, selected: $('seatNumber').value ? Number($('seatNumber').value) : null };
    $('seatModalTitle').textContent = 'Choose your seat';
    $('seatInfo').textContent = `Bus ${bus} · ${date} · ${Object.keys(booked).length} of 50 seats booked`;
    $('seatConfirmBtn').classList.remove('d-none');
    $('seatTicketBtn').classList.add('d-none');
    drawSeats();
    seatModal().show();
  } catch (e) { showAlert(e.message, 'danger'); }
}

/** Click on a seat number in any table: show the bus with that seat highlighted. */
async function viewSeats(id) {
  try {
    const b = await api(`${API}/${id}`);
    const booked = await getBookedMap(b.busNumber, b.travelDate, b.bookingId);
    seatState = { mode: 'view', booked, mine: b.seatNumber, booking: b };
    $('seatModalTitle').textContent = `Bus seats - Booking #${b.bookingId}`;
    $('seatInfo').textContent = `${b.passengerName} · Bus ${b.busNumber} · ${b.source} → ${b.destination} · ${b.travelDate}`;
    $('seatConfirmBtn').classList.add('d-none');
    $('seatTicketBtn').classList.remove('d-none');
    drawSeats();
    seatModal().show();
  } catch (e) { showAlert(e.message, 'danger'); }
}

/* ---------- 4. Ticket: show, print, download ---------- */
let ticketBooking = null;
/* ---------- Trip details: stops, departure/arrival time, booking day ---------- */
const pad = (n) => String(n).padStart(2, '0');

/* AM/PM: converts "14:10" to "02:10 PM" */
const to12h = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return `${pad(h % 12 === 0 ? 12 : h % 12)}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};

const SLOTS = ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];
const COORD = {
  Bengaluru: [12.97, 77.59], Chennai: [13.08, 80.27], Coimbatore: [11.02, 76.96], Goa: [15.50, 73.83],
  Hubballi: [15.36, 75.12], Hyderabad: [17.38, 78.48], Kochi: [9.93, 76.27], Mangaluru: [12.91, 74.86],
  Mumbai: [19.08, 72.88], Mysuru: [12.30, 76.64], Pune: [18.52, 73.86], Shivamogga: [13.93, 75.57],
  Udupi: [13.34, 74.74]
};
const stopName = (city) => `${city} Central Bus Stand`;

function roadKm(s, d) {
  const a = COORD[s], b = COORD[d];
  if (!a || !b) return 300;
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(b[0] - a[0]) / 2) ** 2 +
            Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(r(b[1] - a[1]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * 1.3;
}

function tripDetails(b) {
  let h = 0;
  for (const ch of b.busNumber.toUpperCase()) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const dep = SLOTS[Math.abs(h) % SLOTS.length];
  const [dh, dm] = dep.split(':').map(Number);
  const mins = Math.round(roadKm(b.source, b.destination) / 50 * 12) * 5;
  const t = (dh * 60 + dm + mins) % 1440;
  const arr = `${pad(Math.floor(t / 60))}:${pad(t % 60)}`;
  const depT = b.departureTime ? b.departureTime.slice(0, 5) : dep;
  const arrT = b.arrivalTime ? b.arrivalTime.slice(0, 5) : arr;
  return {
    boarding: b.boardingPoint || stopName(b.source),
    dropping: b.droppingPoint || stopName(b.destination),
    dep: to12h(depT),
    arr: to12h(arrT) + (arrT < depT ? ' (next day)' : '')
  };
}

const dayName = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' });
const fmtDate = (d) => d.split('-').reverse().join('-');
const travelOn = (b) => `${dayName(b.travelDate)}, ${fmtDate(b.travelDate)}`;
const bookedOn = (b) => {
  if (!b.bookingDateTime) return '-';
  const [d, t] = b.bookingDateTime.split('T');
  return `${dayName(d)}, ${fmtDate(d)} ${to12h(t.slice(0, 5))}`;
};
function ticketHtml(b) {
  const t = tripDetails(b);
  return `<div class="ticket">
    <div class="ticket-head"><span class="ticket-brand">🚌 BusGo</span><span>Bus Ticket</span><span class="ticket-id">Booking ID #${b.bookingId}</span></div>
    <div class="ticket-route"><div><small>FROM</small><strong>${esc(b.source)}</strong></div><div class="ticket-arrow">→</div><div><small>TO</small><strong>${esc(b.destination)}</strong></div></div>
    <div class="ticket-grid">
      <div><small>Passenger</small><strong>${esc(b.passengerName)}</strong></div>
      <div><small>Bus Number</small><strong>${esc(b.busNumber)}</strong></div>
      <div><small>Seat Number</small><strong>${b.seatNumber}</strong></div>
      <div><small>Boarding Point</small><strong>${esc(t.boarding)}</strong></div>
      <div><small>Departure Time</small><strong>${esc(t.dep)}</strong></div>
      <div><small>Ticket Fare</small><strong>₹${money(b.ticketFare)}</strong></div>
      <div><small>Dropping Point</small><strong>${esc(t.dropping)}</strong></div>
      <div><small>Arrival Time</small><strong>${esc(t.arr)}</strong></div>
      <div><small>Status</small><strong class="ticket-ok">CONFIRMED</strong></div>
      <div><small>Travel Day and Date</small><strong>${esc(travelOn(b))}</strong></div>
      <div><small>Booked On</small><strong>${esc(bookedOn(b))}</strong></div>
    </div>
    <div class="ticket-foot">Please carry a valid ID proof and reach the boarding point 15 minutes early. Happy journey!</div>
  </div>`;
}

function showTicket(b) {
  ticketBooking = b;
  $('ticketBody').innerHTML = ticketHtml(b);
  bootstrap.Modal.getOrCreateInstance($('ticketModal')).show();
}

async function openTicketById(id) {
  try { showTicket(await api(`${API}/${id}`)); } catch (e) { showAlert(e.message, 'danger'); }
}

function printTicket() {
  const b = ticketBooking;
  if (!b) return;
  const w = window.open('', '_blank', 'width=900,height=650');
  if (!w) return showAlert('Please allow pop-ups to print the ticket.', 'warning');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Ticket #${b.bookingId}</title>
    <link rel="stylesheet" href="${location.origin}/css/style.css"><style>body{background:#fff;padding:24px;}</style></head>
    <body>${ticketHtml(b)}
    <script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>`);
  w.document.close();
}

/** Draws the ticket on a canvas and saves it as a PNG picture. */
function downloadTicket() {
  const b = ticketBooking;
  if (!b) return;
  const t = tripDetails(b);
  const c = document.createElement('canvas');
  c.width = 900; c.height = 620;
  const x = c.getContext('2d');
  const font = (size, bold) => `${bold ? 'bold ' : ''}${size}px "Segoe UI", Arial, sans-serif`;
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 900, 620);
  x.fillStyle = '#38a9e8'; x.fillRect(0, 0, 900, 80);
  x.fillStyle = '#ffffff'; x.font = font(30, true); x.fillText('BusGo  -  Bus Ticket', 30, 51);
  x.font = font(22, true); x.textAlign = 'right'; x.fillText('Booking ID #' + b.bookingId, 870, 51); x.textAlign = 'left';
  x.fillStyle = '#17325c'; x.font = font(36, true); x.fillText(`${b.source}  →  ${b.destination}`, 30, 145);
  const fields = [
    ['Passenger', b.passengerName], ['Bus Number', b.busNumber], ['Seat Number', String(b.seatNumber)],
    ['Boarding Point', t.boarding], ['Departure Time', t.dep], ['Ticket Fare', '₹' + money(b.ticketFare)],
    ['Dropping Point', t.dropping], ['Arrival Time', t.arr], ['Status', 'CONFIRMED'],
    ['Travel Day and Date', travelOn(b)], ['Booked On', bookedOn(b)]
  ];
  fields.forEach(([label, value], i) => {
    const px = 30 + (i % 3) * 290, py = 205 + Math.floor(i / 3) * 90;
    x.fillStyle = '#5a6f8f'; x.font = font(16, false); x.fillText(label, px, py);
    x.fillStyle = label === 'Status' ? '#198754' : '#17325c'; x.font = font(22, true); x.fillText(value, px, py + 34, 270);
  });
  x.strokeStyle = '#b6cde6'; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(30, 560); x.lineTo(870, 560); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#5a6f8f'; x.font = font(15, false);
  x.fillText('Please carry a valid ID proof and reach the boarding point 15 minutes early. Happy journey!', 30, 588);
  x.strokeStyle = '#38a9e8'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 897, 617);
  c.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Bus-Ticket-${b.bookingId}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}

/* ---------- wiring ---------- */
document.addEventListener('DOMContentLoaded', () => {
  ['passengerName', 'rpName', 'searchInput'].forEach((id) => autoCapitalize($(id)));

  $('source').addEventListener('change', onRouteChange);
  $('destination').addEventListener('change', onRouteChange);
  $('travelDate').addEventListener('change', () => { $('seatNumber').value = ''; });

  $('seatNumber').addEventListener('click', openSeatPicker);
  $('chooseSeatBtn').addEventListener('click', openSeatPicker);
  $('seatConfirmBtn').addEventListener('click', () => {
    if (!seatState || !seatState.selected) return showAlert('Please click a seat first.', 'warning');
    $('seatNumber').value = seatState.selected;
    seatModal().hide();
  });
  $('seatTicketBtn').addEventListener('click', () => {
    const b = seatState && seatState.booking;
    seatModal().hide();
    if (b) setTimeout(() => showTicket(b), 350);
  });

  $('printTicketBtn').addEventListener('click', printTicket);
  $('downloadTicketBtn').addEventListener('click', downloadTicket);

  // One click listener for seat links and Ticket buttons (works in every table)
  document.addEventListener('click', (e) => {
    const sv = e.target.closest('[data-seat-view]');
    if (sv) { e.preventDefault(); viewSeats(Number(sv.dataset.seatView)); return; }
    const tk = e.target.closest('[data-ticket]');
    if (tk) openTicketById(Number(tk.dataset.ticket));
  });
});