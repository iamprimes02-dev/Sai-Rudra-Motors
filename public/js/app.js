// Sai Rudra Motors - Corporate Frontend Engine
// Handles brand showcase, logo rendering, live search, category tab filtering, and WhatsApp contact.

'use strict';

const API = window.location.origin;

// Official 11 brand suppliers fallback with logo references
const OFFICIAL_DISTRIBUTORS = [
  {
    id: 1,
    name: 'Sangsin Brakes',
    logo: '01_sangsin_brakes.png',
    category: 'braking',
    categoryLabel: 'Brakes',
    description: 'Brake pads, brake shoes, and commercial brake linings.',
    partCount: 0,
    logoUrl: '/logos/01_sangsin_brakes.png'
  },
  {
    id: 2,
    name: 'Autolek Filters',
    logo: '02_autolek_filters.png',
    category: 'filtration',
    categoryLabel: 'Filters',
    description: 'Engine oil, air, AC cabin, and fuel filters.',
    partCount: 0,
    logoUrl: '/logos/02_autolek_filters.png'
  },
  {
    id: 3,
    name: 'KONFI Brake Discs',
    logo: '03_rotex_brake_discs.png',
    category: 'braking',
    categoryLabel: 'Brakes',
    description: 'Solid and ventilated brake discs and rotors.',
    partCount: 0,
    logoUrl: '/logos/03_rotex_brake_discs.png'
  },
  {
    id: 4,
    name: 'MTX Mark Xtralife',
    logo: '04_mx_mark_xtralife.png',
    category: 'suspension',
    categoryLabel: 'Suspension & Steering',
    description: 'Shock absorbers, strut assemblies, and suspension replacement parts.',
    partCount: 0,
    logoUrl: '/logos/04_mx_mark_xtralife.png'
  },
  {
    id: 48,
    name: 'JK Maini',
    logo: '05_ceekay_exedy_clutches.png',
    category: 'clutch',
    categoryLabel: 'Clutch & Transmission',
    description: 'Clutch plates, cover assemblies, and release bearings.',
    partCount: 0,
    logoUrl: '/logos/05_ceekay_exedy_clutches.png'
  },
  {
    id: 6,
    name: 'Mavrod Suspension',
    logo: '06_mavrod_suspension.png',
    category: 'suspension',
    categoryLabel: 'Suspension & Steering',
    description: 'Shock absorbers, strut assemblies, and suspension kits.',
    partCount: 0,
    logoUrl: '/logos/06_mavrod_suspension.png'
  },
  {
    id: 7,
    name: 'TVS Coolants',
    logo: '07_tvs_coolants.png',
    category: 'fluids',
    categoryLabel: 'Fluids & Lubricants',
    description: 'Engine radiator coolants and anti-freeze fluids.',
    partCount: 0,
    logoUrl: '/logos/07_tvs_coolants.png'
  },
  {
    id: 8,
    name: 'Dagna Auto Parts',
    logo: '08_mb_techno_rubber.png',
    category: 'rubber',
    categoryLabel: 'Rubber Parts',
    description: 'Suspension bushes, engine mounts, bellows, and steering boots.',
    partCount: 0,
    logoUrl: '/logos/08_mb_techno_rubber.png'
  },
  {
    id: 9,
    name: 'HL Mando',
    logo: '09_hl_mando_suspension_brakes.png',
    category: 'suspension',
    categoryLabel: 'Steering & Suspension',
    description: 'Steering racks, columns, shock absorbers, and brake calipers.',
    partCount: 0,
    logoUrl: '/logos/09_hl_mando_suspension_brakes.png'
  },
  {
    id: 10,
    name: 'Delphi Engine Oils',
    logo: '10_delphi_engine_oils.png',
    category: 'fluids',
    categoryLabel: 'Oils & Coolants',
    description: 'Synthetic and semi-synthetic engine oils for petrol and diesel vehicles.',
    partCount: 0,
    logoUrl: '/logos/10_delphi_engine_oils.png'
  },
  {
    id: 11,
    name: 'Delphi Driveshafts',
    logo: '11_delphi_driveshafts.png',
    category: 'clutch',
    categoryLabel: 'Drivetrain & Axles',
    description: 'Complete CV axles, CV joints, and axle boots.',
    partCount: 0,
    logoUrl: '/logos/11_delphi_driveshafts.png'
  }
];

// Sanitization
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function escapeAttr(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/"/g, '&quot;');
}

// WhatsApp Utilities
let whatsappNumber = '';

function buildGeneralMessage() {
  return (
    'Hello Sai Rudra Motors,\n' +
    'I want to check availability and rates for auto spare parts.\n' +
    'Please connect me with your counter.'
  );
}

function buildBrandInquiryMessage(brandName) {
  return (
    'Hello Sai Rudra Motors,\n' +
    'I want to check stock and rates for ' + brandName + '.\n' +
    'Please let me know availability and dispatch.'
  );
}

function buildPartMessage(supplier, partNameOrRef, vehicles) {
  const vehicleList = Array.isArray(vehicles) ? vehicles.join(', ') : String(vehicles || '');
  return (
    'Hello Sai Rudra Motors,\n' +
    'I want to check stock and rates for this part:\n\n' +
    '• Brand: ' + supplier + '\n' +
    '• Part: ' + partNameOrRef + '\n' +
    '• Compatible Vehicles: ' + vehicleList + '\n\n' +
    'Please confirm availability and dispatch. Thank you.'
  );
}

function buildContactLink(number, message) {
  if (!number) return null;
  const cleanNumber = String(number).replace(/\D/g, '');
  return 'https://wa.me/' + encodeURIComponent(cleanNumber) + '?text=' + encodeURIComponent(message);
}

async function fetchJson(path) {
  const res = await fetch(API + path, { cache: 'no-store' });
  if (!res.ok) throw new Error('API error: ' + res.status);
  return res.json();
}

function showToast(message, type = 'success') {
  let toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.className = 'toast toast-' + type + ' show';
  setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

// Format phone number for human display: e.g. 918660957903 -> +91 86609 57903
function formatDisplayPhone(num) {
  if (!num) return '';
  const clean = String(num).replace(/\D/g, '');
  if (clean.length === 12 && clean.startsWith('91')) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  } else if (clean.length === 10) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return clean ? `+${clean}` : '';
}

// Synchronize verified phone number to all DOM elements across the page
function syncPhoneToDOM(num) {
  if (!num) return;
  const clean = String(num).replace(/\D/g, '');
  const telHref = 'tel:+' + clean;
  const formatted = formatDisplayPhone(clean);

  // Update all tel: links (topbar, mobile drawer, footer, mobile bottom dock)
  document.querySelectorAll('a[href^="tel:"]').forEach(a => {
    a.href = telHref;
    const strong = a.querySelector('strong');
    if (strong) {
      strong.textContent = formatted;
    } else if (a.childNodes.length === 1 && a.childNodes[0].nodeType === Node.TEXT_NODE) {
      if (/\+?\d[\d\s-]{6,}/.test(a.textContent)) {
        a.textContent = formatted;
      }
    }
  });

  // Explicitly update targeted phone classes
  document.querySelectorAll('.phone-link strong, .phone-drawer-link, .phone-display-val').forEach(el => {
    el.textContent = formatted;
    if (el.tagName === 'A') el.href = telHref;
  });
}

window.formatDisplayPhone = formatDisplayPhone;
window.syncPhoneToDOM = syncPhoneToDOM;

// Config Loader - syncs business details & WhatsApp number from admin settings to the live page
async function loadConfig() {
  try {
    const config = await fetchJson('/api/config');
    if (config && config.whatsappNumber) {
      whatsappNumber = config.whatsappNumber;
      window.whatsappNumber = config.whatsappNumber;
      syncPhoneToDOM(config.whatsappNumber);
    }
    if (config && config.businessName) {
      window.businessName = config.businessName;
    }
  } catch (err) {
    console.warn('Using default business config:', err.message);
  }

  // Setup header & footer general WhatsApp contact buttons
  const headerBtns = document.querySelectorAll('[data-contact-btn="header"]');
  headerBtns.forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      const num = window.whatsappNumber || whatsappNumber || '';
      const link = buildContactLink(num, buildGeneralMessage());
      if (link) window.open(link, '_blank', 'noopener,noreferrer');
    };
  });
}

// Fullscreen Image Viewer Modal
function initImageViewer() {
  const viewer = document.getElementById('imageViewer');
  const viewerImg = document.getElementById('viewerImage');
  const closeBtn = document.getElementById('closeViewer');

  if (!viewer || !viewerImg) return;

  function closeViewer() {
    viewer.classList.remove('open');
    viewerImg.src = '';
  }

  if (closeBtn) closeBtn.addEventListener('click', closeViewer);

  viewer.addEventListener('click', (e) => {
    if (e.target === viewer || e.target === closeBtn) closeViewer();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && viewer.classList.contains('open')) {
      closeViewer();
    }
  });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-view]');
    if (trigger) {
      const src = trigger.getAttribute('data-view');
      const alt = trigger.getAttribute('data-view-alt') || 'Part Image';
      if (src) {
        viewerImg.src = src;
        viewerImg.alt = alt;
        viewer.classList.add('open');
      }
    }
  });
}

// Part Card Contact Button Generator (Used by supplier.js)
function makePartContactBtn(partId, supplier, partNameOrRef, vehicles) {
  const btn = document.createElement('button');
  btn.className = 'contact-part-btn';
  btn.type = 'button';
  btn.innerHTML = `
    <svg class="wa-icon-svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.004 0C5.373 0 .004 5.373.004 12c0 2.115.547 4.102 1.516 5.836L.004 24l6.324-1.488C7.994 23.46 9.946 24 12.004 24c6.627 0 11.996-5.373 11.996-12S18.631 0 12.004 0zm6.986 16.965c-.29.816-1.688 1.554-2.355 1.654-.602.09-1.365.128-2.203-.138-.508-.16-1.16-.375-1.993-.734-3.504-1.516-5.794-5.048-5.968-5.281-.174-.233-1.423-1.895-1.423-3.614 0-1.719.897-2.564 1.216-2.912.319-.348.696-.435.928-.435.232 0 .464.002.667.013.213.012.5.081.782.76.29.7.986 2.406 1.073 2.58.087.174.145.377.029.609-.116.232-.174.377-.348.58-.174.203-.367.454-.522.61-.174.174-.356.363-.153.712.203.348.904 1.493 1.939 2.416 1.332 1.188 2.455 1.556 2.803 1.73.348.174.551.145.754-.087.203-.232.87-1.015 1.102-1.363.232-.348.464-.29.783-.174.319.116 2.03.957 2.378 1.131.348.174.58.261.667.406.087.145.087.841-.203 1.657z"/></svg>
    <span>Check Stock on WhatsApp</span>
  `;

  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const message = buildPartMessage(supplier, partNameOrRef, vehicles);
    const num = window.whatsappNumber || whatsappNumber || '';
    const link = buildContactLink(num, message);
    if (link) window.open(link, '_blank', 'noopener,noreferrer');
  });

  return btn;
}

// Global Shared Quote List + Drawer + Vehicle Context (localStorage persisted)
const QUOTE_STORAGE_KEY = 'srm_quote_list';
const VEHICLE_STORAGE_KEY = 'srm_vehicle_context';

function loadStoredQuoteItems() {
  try {
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => {
        if (typeof item === 'string') return { name: item, qty: 1 };
        if (item && typeof item.name === 'string') return { name: item.name, qty: Math.max(1, Number(item.qty) || 1) };
        return null;
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function saveStoredQuoteItems(items) {
  try {
    localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

function getVehicleContext() {
  try {
    return localStorage.getItem(VEHICLE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function setVehicleContext(val) {
  const clean = String(val || '').trim();
  try {
    if (clean) localStorage.setItem(VEHICLE_STORAGE_KEY, clean);
    else localStorage.removeItem(VEHICLE_STORAGE_KEY);
  } catch {}
  syncVehicleContextUI(clean);
}

function syncVehicleContextUI(vehicleStr) {
  const pill = document.getElementById('vehicleContextPill');
  const valEl = document.getElementById('vcpValue');
  if (pill && valEl) {
    if (vehicleStr) {
      valEl.textContent = vehicleStr;
      pill.classList.remove('hidden');
    } else {
      pill.classList.add('hidden');
    }
  }
  const widgetVeh = document.getElementById('widgetVehicleInput');
  if (widgetVeh && vehicleStr && !widgetVeh.value.trim()) {
    widgetVeh.value = vehicleStr;
  }
  const drawerVeh = document.getElementById('drawerVehicleInput');
  if (drawerVeh && vehicleStr && !drawerVeh.value.trim()) {
    drawerVeh.value = vehicleStr;
  }
}

function renderGlobalQuoteUI() {
  const items = loadStoredQuoteItems();
  const totalQty = items.reduce((sum, it) => sum + (it.qty || 1), 0);

  document.querySelectorAll('.quote-list-count, #quoteListCount').forEach((el) => {
    el.textContent = totalQty;
  });

  // Sync #quickInquiry selected list
  const emptyEl = document.getElementById('quoteListEmpty');
  const chipsEl = document.getElementById('quoteListChips');
  const clearQuoteBtn = document.getElementById('clearQuoteListBtn');

  if (emptyEl && chipsEl) {
    if (items.length === 0) {
      emptyEl.classList.remove('hidden');
      chipsEl.classList.add('hidden');
      chipsEl.innerHTML = '';
      if (clearQuoteBtn) clearQuoteBtn.classList.add('hidden');
    } else {
      emptyEl.classList.add('hidden');
      chipsEl.classList.remove('hidden');
      if (clearQuoteBtn) clearQuoteBtn.classList.remove('hidden');
      chipsEl.innerHTML = '';
      items.forEach((item, idx) => {
        const chip = document.createElement('span');
        chip.className = 'sq-chip';
        const label = item.qty > 1 ? `${item.name} × ${item.qty}` : item.name;
        chip.innerHTML = `<span>${escapeHtml(label)}</span><button type="button" class="sq-chip-remove" aria-label="Remove ${escapeAttr(item.name)}">&times;</button>`;
        chip.querySelector('.sq-chip-remove').addEventListener('click', () => {
          const next = loadStoredQuoteItems();
          next.splice(idx, 1);
          saveStoredQuoteItems(next);
          renderGlobalQuoteUI();
        });
        chipsEl.appendChild(chip);
      });
    }
  }

  // Sync Slide-Over Drawer items
  const dEmpty = document.getElementById('drawerEmpty');
  const dList = document.getElementById('drawerItemsList');
  const dClear = document.getElementById('drawerClearAllBtn');
  if (dEmpty && dList) {
    if (items.length === 0) {
      dEmpty.classList.remove('hidden');
      dList.classList.add('hidden');
      dList.innerHTML = '';
      if (dClear) dClear.classList.add('hidden');
    } else {
      dEmpty.classList.add('hidden');
      dList.classList.remove('hidden');
      if (dClear) dClear.classList.remove('hidden');
      dList.innerHTML = '';
      items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'qd-item-row';
        row.innerHTML = `
          <span class="qd-item-name">${escapeHtml(item.name)}</span>
          <div class="qd-qty-controls">
            <button type="button" class="qd-qty-btn qd-minus" aria-label="Decrease quantity">&minus;</button>
            <span class="qd-qty-val">${item.qty}</span>
            <button type="button" class="qd-qty-btn qd-plus" aria-label="Increase quantity">+</button>
            <button type="button" class="qd-remove-btn" aria-label="Remove item">&times;</button>
          </div>
        `;
        row.querySelector('.qd-minus').addEventListener('click', () => {
          const next = loadStoredQuoteItems();
          if (next[idx]) {
            if (next[idx].qty > 1) next[idx].qty -= 1;
            else next.splice(idx, 1);
            saveStoredQuoteItems(next);
            renderGlobalQuoteUI();
          }
        });
        row.querySelector('.qd-plus').addEventListener('click', () => {
          const next = loadStoredQuoteItems();
          if (next[idx]) {
            next[idx].qty += 1;
            saveStoredQuoteItems(next);
            renderGlobalQuoteUI();
          }
        });
        row.querySelector('.qd-remove-btn').addEventListener('click', () => {
          const next = loadStoredQuoteItems();
          next.splice(idx, 1);
          saveStoredQuoteItems(next);
          renderGlobalQuoteUI();
        });
        dList.appendChild(row);
      });
    }
  }

  // Sync brand +Quote buttons & Top Category tiles
  const namesSet = new Set(items.map((it) => it.name));
  document.querySelectorAll('.btn-add-quote[data-quote-brand]').forEach((btn) => {
    const name = btn.getAttribute('data-quote-brand');
    const added = namesSet.has(name);
    btn.classList.toggle('added', added);
    btn.textContent = added ? '✓ Added' : '+ Quote';
  });
  document.querySelectorAll('.cat-tile[data-quote-item]').forEach((tile) => {
    const name = tile.getAttribute('data-quote-item');
    const added = namesSet.has(name);
    tile.classList.toggle('selected', added);
    const pill = tile.querySelector('.cat-quote-pill');
    if (pill) pill.textContent = added ? 'Added ✓' : '+ Add to Quote';
  });
}

function toggleGlobalQuoteItem(itemName) {
  if (!itemName) return;
  const items = loadStoredQuoteItems();
  const idx = items.findIndex((it) => it.name === itemName);
  if (idx === -1) {
    items.push({ name: itemName, qty: 1 });
    showToast(`Added "${itemName}" to Quote List`);
  } else {
    items.splice(idx, 1);
    showToast(`Removed "${itemName}" from Quote List`);
  }
  saveStoredQuoteItems(items);
  renderGlobalQuoteUI();
}

function initGlobalQuoteDrawer() {
  const overlay = document.getElementById('quoteDrawerOverlay');
  const openBtns = [
    document.getElementById('headerQuoteListBtn'),
    document.getElementById('mobileQuoteBarBtn'),
  ].filter(Boolean);
  const closeBtn = document.getElementById('closeQuoteDrawerBtn');
  const clearAllBtn = document.getElementById('drawerClearAllBtn');
  const sendWaBtn = document.getElementById('drawerSendWaBtn');
  const copyBtn = document.getElementById('drawerCopyBtn');
  const drawerVeh = document.getElementById('drawerVehicleInput');

  function openDrawer() {
    if (!overlay) return;
    if (drawerVeh && !drawerVeh.value.trim()) {
      const ctx = getVehicleContext();
      if (ctx) drawerVeh.value = ctx;
    }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
  }

  function closeDrawer() {
    if (!overlay) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }

  openBtns.forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    openDrawer();
  }));
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeDrawer();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay && overlay.classList.contains('open')) {
      closeDrawer();
    }
  });

  if (drawerVeh) {
    drawerVeh.addEventListener('input', () => {
      setVehicleContext(drawerVeh.value);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      saveStoredQuoteItems([]);
      renderGlobalQuoteUI();
      showToast('Quote list cleared');
    });
  }

  function buildDrawerMessage() {
    const items = loadStoredQuoteItems();
    const veh = (drawerVeh && drawerVeh.value.trim()) || getVehicleContext();
    const lines = items.map((it) => `• ${it.name}${it.qty > 1 ? ` (Qty: ${it.qty})` : ''}`);
    return (
      'Hello Sai Rudra Motors,\n' +
      'Please share stock availability & wholesale/retail rates for:\n\n' +
      (veh ? `• Vehicle: ${veh}\n` : '') +
      (lines.length > 0 ? lines.join('\n') + '\n\n' : '• General parts availability\n\n') +
      'Thank you.'
    );
  }

  if (sendWaBtn) {
    sendWaBtn.addEventListener('click', () => {
      const msg = buildDrawerMessage();
      const num = window.whatsappNumber || whatsappNumber || '';
      const link = buildContactLink(num, msg);
      if (link) window.open(link, '_blank', 'noopener,noreferrer');
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(buildDrawerMessage());
        showToast('Quote list copied to clipboard');
      } catch {
        showToast('Unable to copy text', 'error');
      }
    });
  }

  // Persistent vehicle context pill handlers
  const vcpClear = document.getElementById('vcpClearBtn');
  if (vcpClear) {
    vcpClear.addEventListener('click', () => {
      setVehicleContext('');
    });
  }
  const vcpChange = document.getElementById('vcpChangeBtn');
  if (vcpChange) {
    vcpChange.addEventListener('click', () => {
      const card = document.getElementById('vehicleSearchCard');
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const makeSel = document.getElementById('vsMake');
      if (makeSel) setTimeout(() => makeSel.focus(), 350);
    });
  }

  syncVehicleContextUI(getVehicleContext());
  renderGlobalQuoteUI();
}

// Live IST Counter Status (Mon-Sat, 9:00 AM - 8:00 PM Asia/Kolkata)
function initIstCounterStatus() {
  const el = document.getElementById('istCounterStatus');
  if (!el) return;
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const weekday = (parts.find((p) => p.type === 'weekday') || {}).value || '';
    const hour = Number((parts.find((p) => p.type === 'hour') || {}).value || 0);
    const isSunday = weekday === 'Sun';
    const isOpen = !isSunday && hour >= 9 && hour < 20;

    if (isOpen) {
      el.innerHTML = '<span class="live-dot-green"></span> Counter Open &middot; Quick WhatsApp Replies';
      el.classList.remove('is-after-hours');
    } else {
      el.innerHTML = '<span class="live-dot-amber"></span> After Hours &middot; Leave list for 9 AM dispatch';
      el.classList.add('is-after-hours');
    }
  } catch {}
}

// Home Page: Distributor Brand Showcase, Quote List, Vehicle Search & Enquiry
function initHomePage() {
  const grid = document.getElementById('supplierGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('supplierSearch');
  const clearBtn = document.getElementById('clearSearchBtn');
  const headerSearchForm = document.getElementById('headerSearchForm');
  const componentPills = document.getElementById('componentPills');
  const resetBtn = document.getElementById('resetSearchBtn');
  const quoteForm = document.getElementById('heroQuickQuoteForm');

  if (!grid) return; // not home page

  let brandList = OFFICIAL_DISTRIBUTORS;
  let activeCategory = 'all';
  let activeVehicleSupplierIds = null;
  let liveMakesMap = null;

  const VEHICLE_MODELS = {
    'Maruti Suzuki': ['Swift', 'Dzire', 'Ertiga', 'Baleno', 'Brezza', 'WagonR', 'Alto', 'Ciaz', 'Eeco'],
    'Toyota': ['Innova Crysta', 'Innova Hycross', 'Fortuner', 'Etios', 'Glanza', 'Urban Cruiser'],
    'Hyundai': ['i20', 'Creta', 'Verna', 'Grand i10', 'Venue', 'Aura', 'Santro'],
    'Mahindra': ['Bolero', 'Bolero Pik-Up', 'Scorpio', 'XUV500', 'XUV700', 'Thar', 'Supro'],
    'Tata': ['Tata Ace', 'Tata Intra', 'Nexon', 'Tiago', 'Altroz', 'Harrier', '407 / LCV'],
    'Honda': ['City', 'Amaze', 'WR-V', 'Jazz'],
    'Kia': ['Seltos', 'Sonet', 'Carens'],
  };

  function renderQuoteList() {
    renderGlobalQuoteUI();
  }

  function toggleQuoteItem(itemName) {
    toggleGlobalQuoteItem(itemName);
  }

  function updateBrandCounters(total) {
    document.querySelectorAll('.brand-total-count').forEach((el) => {
      el.textContent = total;
    });
  }

  function updateBrandSelectOptions(brands) {
    const sel = document.getElementById('widgetBrandSelect');
    if (!sel || !Array.isArray(brands) || brands.length === 0) return;
    const currentVal = sel.value;
    sel.innerHTML = '<option value="Any Brand">Any / Select a brand</option>';
    brands.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b.name;
      opt.textContent = b.name;
      sel.appendChild(opt);
    });
    if (currentVal && brands.some((b) => b.name === currentVal)) {
      sel.value = currentVal;
    }
  }

  function setActiveCategory(cat, shouldScroll = false) {
    activeCategory = cat || 'all';
    if (componentPills) {
      componentPills.querySelectorAll('.comp-pill').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-category') === activeCategory);
      });
    }
    applyFilters();
    if (shouldScroll) {
      const target = document.getElementById('brandsSection');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderBrands(list) {
    grid.innerHTML = '';

    if (!list || list.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      updateBrandCounters(brandList.length);
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    updateBrandCounters(brandList.length);

    list.forEach((s) => {
      const card = document.createElement('article');
      card.className = 'brand-card';

      const logoUrl = s.logoUrl || (s.logo ? `/logos/${s.logo}` : '/logos/01_sangsin_brakes.png');
      const categoryLabel = s.categoryLabel || s.category || 'Auto Spares';
      const storedQuotes = loadStoredQuoteItems();
      const isAdded = storedQuotes.some((it) => it.name === s.name);

      card.innerHTML = `
        <a href="/supplier/${s.id}" class="brand-logo-stage" aria-label="View ${escapeHtml(s.name)} catalogue">
          <img src="${escapeAttr(logoUrl)}" alt="${escapeHtml(s.name)} logo" class="brand-logo-img" loading="lazy" onerror="this.src='/logos/01_sangsin_brakes.png'">
        </a>
        <div class="brand-card-footer">
          <div class="brand-card-meta">
            <h3 class="brand-title"><a href="/supplier/${s.id}">${escapeHtml(s.name)}</a></h3>
            <span class="brand-cat-sub">${escapeHtml(categoryLabel)}</span>
          </div>
          <div class="brand-card-btns">
            <button type="button" class="btn-add-quote ${isAdded ? 'added' : ''}" data-quote-brand="${escapeAttr(s.name)}">${isAdded ? '✓ Added' : '+ Quote'}</button>
            <a href="/supplier/${s.id}" class="btn-brand-arrow" aria-label="Open ${escapeHtml(s.name)} catalogue" title="View Parts Catalogue">&rarr;</a>
          </div>
        </div>
      `;

      const quoteBtn = card.querySelector('.btn-add-quote');
      if (quoteBtn) {
        quoteBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleQuoteItem(s.name);
        });
      }

      grid.appendChild(card);
    });
  }

  function applyFilters() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    if (clearBtn) {
      clearBtn.style.display = query ? 'block' : 'none';
    }

    const filtered = brandList.filter((b) => {
      if (activeCategory !== 'all') {
        const cat = (b.category || '').toLowerCase();
        const catLabel = (b.categoryLabel || '').toLowerCase();
        const matchSuspensionGroup = activeCategory === 'suspension' && (cat.includes('suspension') || cat.includes('rubber'));
        const matchFilterGroup = activeCategory === 'filtration' && (cat.includes('filtration') || cat.includes('electrical'));
        if (!matchSuspensionGroup && !matchFilterGroup && !cat.includes(activeCategory) && !catLabel.includes(activeCategory)) {
          return false;
        }
      }

      if (activeVehicleSupplierIds && !activeVehicleSupplierIds.has(Number(b.id))) {
        return false;
      }

      if (query) {
        const nameMatch = b.name.toLowerCase().includes(query);
        const descMatch = (b.description || '').toLowerCase().includes(query);
        const catMatch = (b.categoryLabel || '').toLowerCase().includes(query);
        if (!nameMatch && !descMatch && !catMatch) return false;
      }

      return true;
    });

    renderBrands(filtered);
  }

  async function loadBrands() {
    try {
      const [data, vehData] = await Promise.all([
        fetchJson('/api/suppliers'),
        fetchJson('/api/vehicles/index').catch(() => null),
      ]);
      if (vehData && vehData.makes && Object.keys(vehData.makes).length > 0) {
        liveMakesMap = vehData.makes;
        populateMakeDropdown(liveMakesMap);
      }
      if (Array.isArray(data) && data.length > 0) {
        brandList = data.map((item) => {
          const match = OFFICIAL_DISTRIBUTORS.find(d =>
            d.name.toLowerCase() === item.name.toLowerCase() ||
            (d.name === 'HL Mando' && item.name.toLowerCase().includes('hl mando'))
          );

          const rawCat = item.category || (match && match.categoryLabel) || (match && match.category) || 'Auto Spares';
          let catSlug = (match && match.category) || 'automotive';
          const lowerCat = String(rawCat).toLowerCase();
          if (lowerCat.includes('brake')) catSlug = 'braking';
          else if (lowerCat.includes('clutch') || lowerCat.includes('drivetrain') || lowerCat.includes('axle') || lowerCat.includes('transmission')) catSlug = 'clutch';
          else if (lowerCat.includes('filter')) catSlug = 'filtration';
          else if (lowerCat.includes('suspension') || lowerCat.includes('steering')) catSlug = 'suspension';
          else if (lowerCat.includes('oil') || lowerCat.includes('fluid') || lowerCat.includes('coolant') || lowerCat.includes('lubricant')) catSlug = 'fluids';
          else if (lowerCat.includes('rubber') || lowerCat.includes('mount')) catSlug = 'rubber';
          else if (lowerCat.includes('electric') || lowerCat.includes('ignition')) catSlug = 'electrical';

          return {
            ...item,
            name: match ? match.name : item.name,
            category: catSlug,
            categoryLabel: rawCat,
            description: item.description || (match && match.description) || 'Genuine factory replacement components and assemblies.',
            logoUrl: item.logoUrl || (match && match.logoUrl) || (item.logo ? `/logos/${item.logo}` : null),
          };
        });
      }
    } catch (err) {
      console.warn('API error, using verified official distributor lines:', err.message);
      brandList = OFFICIAL_DISTRIBUTORS;
    }

    renderBrands(brandList);
    updateBrandCounters(brandList.length);
    updateBrandSelectOptions(brandList);
  }

  // Header search
  if (searchInput) {
    searchInput.addEventListener('input', applyFilters);
  }
  if (headerSearchForm) {
    headerSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      applyFilters();
      const target = document.getElementById('brandsSection');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      applyFilters();
      searchInput.focus();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      clearVehicleFilter();
      setActiveCategory('all', false);
    });
  }

  // Category filter pills
  if (componentPills) {
    componentPills.addEventListener('click', (e) => {
      const btn = e.target.closest('.comp-pill');
      if (!btn) return;
      setActiveCategory(btn.getAttribute('data-category') || 'all', false);
    });
  }

  // Dark sub-nav category links & footer category links
  document.querySelectorAll('.subnav-item[data-cat-filter], [data-cat-jump]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const cat = el.getAttribute('data-cat-filter') || el.getAttribute('data-cat-jump') || 'all';
      setActiveCategory(cat, true);
    });
  });

  function populateMakeDropdown(makesObj) {
    const sel = document.getElementById('vsMake');
    if (!sel || !makesObj) return;
    const keys = Object.keys(makesObj).sort((a, b) => a.localeCompare(b));
    if (keys.length === 0) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">Select Make (e.g. Maruti)</option>';
    keys.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      sel.appendChild(opt);
    });
    if (prev && keys.includes(prev)) sel.value = prev;
  }

  // Vehicle Search Card
  const vsMake = document.getElementById('vsMake');
  const vsModel = document.getElementById('vsModel');
  const vsCategory = document.getElementById('vsCategory');
  const vsForm = document.getElementById('vehicleSearchForm');
  const vpBox = document.getElementById('vehiclePartsResults');
  const vpTitle = document.getElementById('vpTitle');
  const vpGrid = document.getElementById('vpGrid');
  const clearVpBtn = document.getElementById('clearVehicleResultsBtn');

  function clearVehicleFilter() {
    activeVehicleSupplierIds = null;
    if (vpBox) vpBox.classList.add('hidden');
    if (vpGrid) vpGrid.innerHTML = '';
    if (vsMake) vsMake.value = '';
    if (vsModel) {
      vsModel.innerHTML = '<option value="">Select Make First</option>';
    }
    applyFilters();
  }

  if (clearVpBtn) {
    clearVpBtn.addEventListener('click', clearVehicleFilter);
  }

  if (vsMake && vsModel) {
    vsMake.addEventListener('change', () => {
      const make = vsMake.value;
      const models = (liveMakesMap && liveMakesMap[make]) || VEHICLE_MODELS[make] || [];
      vsModel.innerHTML = make
        ? '<option value="">All ' + escapeHtml(make) + ' Models (' + models.length + ')</option>'
        : '<option value="">Select Make First</option>';
      models.forEach((m) => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        vsModel.appendChild(opt);
      });
    });
  }

  if (vsForm) {
    vsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const make = vsMake ? vsMake.value : '';
      const model = vsModel ? vsModel.value : '';
      const cat = vsCategory ? vsCategory.value : 'all';

      const vehicleStr = [make, model].filter(Boolean).join(' ');
      if (vehicleStr) {
        setVehicleContext(vehicleStr);
      }
      const vInput = document.getElementById('widgetVehicleInput');
      if (vehicleStr && vInput) {
        vInput.value = vehicleStr;
      }

      if (make) {
        try {
          const qs = new URLSearchParams({ make, model }).toString();
          const res = await fetchJson(`/api/parts/search?${qs}`);
          const rawParts = Array.isArray(res && res.parts) ? res.parts : [];

          // Also filter matched parts by selected Part Category if not 'all'
          const matchedParts = cat === 'all'
            ? rawParts
            : rawParts.filter((p) => {
                const brandObj = brandList.find((b) => Number(b.id) === Number(p.supplier_id));
                if (!brandObj) return false;
                const bCat = (brandObj.category || '').toLowerCase();
                const bLabel = (brandObj.categoryLabel || '').toLowerCase();
                const matchSusp = cat === 'suspension' && (bCat.includes('suspension') || bCat.includes('rubber'));
                const matchFilt = cat === 'filtration' && (bCat.includes('filtration') || bCat.includes('electrical'));
                return matchSusp || matchFilt || bCat.includes(cat) || bLabel.includes(cat);
              });

          if (vpBox && vpGrid && vpTitle) {
            if (matchedParts.length > 0) {
              const matchedSupplierIds = new Set(matchedParts.map((p) => Number(p.supplier_id)));
              activeVehicleSupplierIds = matchedSupplierIds;

              vpTitle.textContent = `${matchedParts.length} ${matchedParts.length === 1 ? 'Part' : 'Parts'} Found for ${vehicleStr}`;
              vpGrid.innerHTML = '';

              matchedParts.slice(0, 24).forEach((p) => {
                const brandObj = brandList.find((b) => Number(b.id) === Number(p.supplier_id));
                const bName = brandObj ? brandObj.name : 'Authorized Brand';
                const pName = p.name || `Part #${p.id}`;
                const card = document.createElement('article');
                card.className = 'vp-card';
                card.innerHTML = `
                  <div class="vp-card-top">
                    <span class="vp-brand-pill">${escapeHtml(bName)}</span>
                    <a href="/supplier/${p.supplier_id}" class="vp-cat-link">View Brand &rarr;</a>
                  </div>
                  <h4 class="vp-part-name">${escapeHtml(pName)}</h4>
                  <div class="vp-vehicles">${p.vehicles.slice(0, 3).map((v) => `<span class="vehicle-chip">${escapeHtml(v)}</span>`).join('')}</div>
                `;
                const waBtn = makePartContactBtn(p.id, bName, pName, p.vehicles);
                card.appendChild(waBtn);
                vpGrid.appendChild(card);
              });
            } else {
              activeVehicleSupplierIds = null;
              vpTitle.textContent = `No Parts Found for ${vehicleStr}`;
              vpGrid.innerHTML = `
                <div class="vp-empty-msg" style="grid-column:1/-1;background:#FFFFFF;border:1px dashed #D1D5DB;border-radius:12px;padding:24px;text-align:center;">
                  <p style="font-size:0.95rem;font-weight:700;color:#111827;margin-bottom:6px;">No parts found in the online catalogue for ${escapeHtml(vehicleStr)}.</p>
                  <p style="font-size:0.84rem;color:#6B7280;margin-bottom:14px;">We may still have stock at our Hubballi counter. Message us on WhatsApp to check immediately.</p>
                  <button type="button" class="srm-wa-btn" id="vpNotFoundWaBtn" style="margin:0 auto;">Check Stock on WhatsApp</button>
                </div>
              `;
              const nfBtn = vpGrid.querySelector('#vpNotFoundWaBtn');
              if (nfBtn) {
                nfBtn.onclick = () => {
                  const msg = `Hello Sai Rudra Motors,\nI am looking for parts for ${vehicleStr}.\nPlease let me know availability and rates.`;
                  const num = window.whatsappNumber || whatsappNumber || '';
                  const link = buildContactLink(num, msg);
                  if (link) window.open(link, '_blank', 'noopener,noreferrer');
                };
              }
            }
            vpBox.classList.remove('hidden');
          }
        } catch (err) {
          activeVehicleSupplierIds = null;
          if (vpBox) vpBox.classList.add('hidden');
        }
      } else {
        activeVehicleSupplierIds = null;
        if (vpBox) vpBox.classList.add('hidden');
      }

      setActiveCategory(cat, true);
      if (vehicleStr) {
        showToast(`Showing matching results for ${vehicleStr}`);
      }
    });
  }

  // Top Categories 12-tile clicks -> add to Quote List
  const topCatGrid = document.getElementById('topCategoriesGrid');
  if (topCatGrid) {
    topCatGrid.addEventListener('click', (e) => {
      const tile = e.target.closest('.cat-tile[data-quote-item]');
      if (!tile) return;
      toggleQuoteItem(tile.getAttribute('data-quote-item'));
    });
  }

  // Clear Quote List
  const clearQuoteBtn = document.getElementById('clearQuoteListBtn');
  if (clearQuoteBtn) {
    clearQuoteBtn.addEventListener('click', () => {
      saveStoredQuoteItems([]);
      renderGlobalQuoteUI();
      showToast('Quote list cleared');
    });
  }

  // Counter Fast-Track RC/Photo WhatsApp button
  const ftWaBtn = document.getElementById('fastTrackWaBtn');
  if (ftWaBtn) {
    ftWaBtn.addEventListener('click', () => {
      const msg =
        'Hello Sai Rudra Motors,\n' +
        'I am sending a photo of the old part / vehicle RC copy to verify exact fitment.\n' +
        'Please quote stock availability and rates.';
      const num = window.whatsappNumber || whatsappNumber || '';
      const link = buildContactLink(num, msg);
      if (link) window.open(link, '_blank', 'noopener,noreferrer');
    });
  }

  // Request Trade Terms banner button
  const tradeTermsBtn = document.getElementById('requestTradeTermsBtn');
  if (tradeTermsBtn) {
    tradeTermsBtn.addEventListener('click', () => {
      const enqSel = document.getElementById('widgetEnquiryTypeSelect');
      if (enqSel) enqSel.value = 'Workshop / Garage Bulk';
      const target = document.getElementById('quickInquiry');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => {
        document.getElementById('widgetNameInput')?.focus();
      }, 400);
    });
  }

  // Most Searched Vehicle Spares Directory clicks
  document.querySelectorAll('.dir-link[data-vehicle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vehicle = btn.getAttribute('data-vehicle') || '';
      const part = btn.getAttribute('data-part') || '';
      const vInput = document.getElementById('widgetVehicleInput');
      const pInput = document.getElementById('widgetPartInput');
      if (vInput) vInput.value = vehicle;
      if (pInput) pInput.value = part;
      const target = document.getElementById('quickInquiry');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`Prefilled enquiry for ${vehicle} ${part}`);
    });
  });

  // Restore & persist Name / Workshop + Enquiry Type in localStorage
  const widgetNameEl = document.getElementById('widgetNameInput');
  const widgetTypeEl = document.getElementById('widgetEnquiryTypeSelect');
  try {
    const savedName = localStorage.getItem('srm_workshop_name');
    const savedType = localStorage.getItem('srm_enquiry_type');
    if (widgetNameEl && savedName && !widgetNameEl.value) widgetNameEl.value = savedName;
    if (widgetTypeEl && savedType && !widgetTypeEl.value) widgetTypeEl.value = savedType;
  } catch {}
  if (widgetNameEl) {
    widgetNameEl.addEventListener('input', () => {
      try { localStorage.setItem('srm_workshop_name', widgetNameEl.value.trim()); } catch {}
    });
  }
  if (widgetTypeEl) {
    widgetTypeEl.addEventListener('change', () => {
      try { localStorage.setItem('srm_enquiry_type', widgetTypeEl.value); } catch {}
    });
  }

  function buildEnquiryPayload() {
    const name = document.getElementById('widgetNameInput')?.value.trim() || '';
    const phone = document.getElementById('widgetPhoneInput')?.value.trim() || '';
    const enquiryType = document.getElementById('widgetEnquiryTypeSelect')?.value.trim() || '';
    const brand = document.getElementById('widgetBrandSelect')?.value.trim() || 'Any Brand';
    const vehicle = document.getElementById('widgetVehicleInput')?.value.trim() || '';
    const rawPart = document.getElementById('widgetPartInput')?.value.trim() || '';
    const storedQuotes = loadStoredQuoteItems();
    const quoteLabels = storedQuotes.map((it) => it.qty > 1 ? `${it.name} (x${it.qty})` : it.name);
    const combinedParts = [
      ...(quoteLabels.length > 0 ? ['Quote List: ' + quoteLabels.join(', ')] : []),
      ...(rawPart ? [rawPart] : []),
    ].join(' | ') || 'Genuine Replacement Parts';

    const message =
      'Hello Sai Rudra Motors,\n' +
      'I want to check stock and rates:\n\n' +
      (name ? '• Name: ' + name + '\n' : '') +
      (phone ? '• Phone: ' + phone + '\n' : '') +
      (enquiryType ? '• Enquiry Type: ' + enquiryType + '\n' : '') +
      '• Brand: ' + brand + '\n' +
      (vehicle ? '• Vehicle & Year: ' + vehicle + '\n' : '') +
      '• Parts Needed: ' + combinedParts + '\n\n' +
      'Please confirm availability and rates. Thank you.';

    return { name, phone, enquiryType, brand, vehicle, part: combinedParts, message };
  }

  // Copy Text button
  const copyBtn = document.getElementById('copyEnquiryBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const { message } = buildEnquiryPayload();
      try {
        await navigator.clipboard.writeText(message);
        showToast('Enquiry text copied to clipboard');
      } catch {
        showToast('Unable to copy text', 'error');
      }
    });
  }

  // Stock & Price Enquiry form submit
  if (quoteForm) {
    quoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { name, phone, enquiryType, brand, vehicle, part, message } = buildEnquiryPayload();

      if (!name) {
        showToast('Please enter your name or workshop', 'error');
        document.getElementById('widgetNameInput')?.focus();
        return;
      }
      if (!enquiryType) {
        showToast('Please select an enquiry type', 'error');
        document.getElementById('widgetEnquiryTypeSelect')?.focus();
        return;
      }
      if (!vehicle) {
        showToast('Please enter your vehicle model and year', 'error');
        document.getElementById('widgetVehicleInput')?.focus();
        return;
      }

      try {
        localStorage.setItem('srm_workshop_name', name);
        localStorage.setItem('srm_enquiry_type', enquiryType);
      } catch {}

      fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, enquiryType, brand, vehicle, part }),
        keepalive: true,
      }).catch((err) => {
        console.warn('Lead persistence notice:', err);
      });

      const num = window.whatsappNumber || whatsappNumber || '';
      const link = buildContactLink(num, message);
      if (link) window.open(link, '_blank', 'noopener,noreferrer');
    });
  }

  loadBrands();
}

// Floating Back to Top Button
function initBackToTop() {
  const btn = document.getElementById('backToTopBtn');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 350) {
      btn.classList.add('visible');
    } else {
      btn.classList.remove('visible');
    }
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Global Keyboard Navigation
function initKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    // If pressing '/' when not in an input, focus search
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      const search = document.getElementById('supplierSearch') || document.getElementById('partSearch');
      if (search) {
        e.preventDefault();
        search.focus();
        search.select();
      }
    }
    // ESC clears search
    if (e.key === 'Escape') {
      const search = document.getElementById('supplierSearch') || document.getElementById('partSearch');
      if (search && document.activeElement === search) {
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        search.blur();
      }
    }
  });
}

// Mobile Menu Drawer
function initMobileNav() {
  const toggle = document.getElementById('mobileMenuToggle');
  const drawer = document.getElementById('mobileDrawer');
  if (!toggle || !drawer) return;

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    drawer.classList.toggle('open');
    toggle.classList.toggle('active');
  });

  document.addEventListener('click', (e) => {
    if (drawer.classList.contains('open') && !drawer.contains(e.target) && e.target !== toggle) {
      drawer.classList.remove('open');
      toggle.classList.remove('active');
    }
  });

  drawer.querySelectorAll('.drawer-link').forEach(link => {
    link.addEventListener('click', () => {
      drawer.classList.remove('open');
      toggle.classList.remove('active');
    });
  });
}

// DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  loadConfig();
  initIstCounterStatus();
  initGlobalQuoteDrawer();
  initImageViewer();
  initHomePage();
  initBackToTop();
  initKeyboardShortcuts();
  initMobileNav();
});
