// Admin API routes for Supabase Postgres.
// TechSpec.md section 6.2.
// All write routes are protected by session + CSRF inside each handler.

'use strict';

const express = require('express');
const path = require('node:path');
const { stmt } = require('../db');
const {
  createSession,
  verifySession,
  buildSessionCookie,
  clearSessionCookie,
  checkAdminPassword,
  checkLoginRateLimit,
  recordLoginFailure,
  clearLoginRecord,
  verifyCsrf,
} = require('../lib/auth');
const {
  validateSupplierName,
  validatePartName,
  validateVehicles,
  validateWhatsappNumber,
} = require('../lib/validate');
const {
  parseMultipart,
  validateImageBuffer,
  saveImageFile,
  deleteImageFile,
  deleteImageFiles,
  getImageUrl,
} = require('../lib/uploads');
const crypto = require('node:crypto');

const router = express.Router();
const PRIVATE_DIR = path.join(__dirname, '..', 'private');

// Login attempt tracking for serverless: stored in Supabase login_attempts table.
// We use the stmt methods for persistence.
const SESSION_COOKIE_NAME = 'session';

// --- Login page (no auth needed) ---
router.get('/login', (req, res) => {
  res.sendFile(path.join(PRIVATE_DIR, 'login.html'));
});

// --- Session info (returns CSRF token) ---
router.get('/session', (req, res) => {
  const session = req.session || null;
  const csrfToken = session?.csrf || crypto.randomBytes(24).toString('hex');
  res.json({
    loggedIn: !!session?.admin,
    csrfToken,
  });
});

// --- Login ---
router.post('/login', async (req, res) => {
  const { password } = req.body;
  const ip = req.ip || req.connection.remoteAddress || 'unknown';

  // Rate limit check
  const rateLimit = checkLoginRateLimit(ip);
  if (!rateLimit.allowed) {
    return res.status(429).json({ error: 'Too many failed login attempts. Try again in 15 minutes.' });
  }

  const ok = await checkAdminPassword(password, process.env.ADMIN_PASSWORD);
  if (!ok) {
    recordLoginFailure(ip);
    return res.status(401).json({ error: 'Incorrect password.' });
  }

  // Success: clear failure record, create session
  clearLoginRecord(ip);
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const signed = createSession(true, csrfToken);

  res.setHeader('Set-Cookie', buildSessionCookie(signed, process.env.NODE_ENV === 'production' || !!process.env.VERCEL));
  return res.status(200).json({ ok: true, csrfToken });
});

// --- Logout ---
router.post('/logout', (req, res) => {
  res.setHeader('Set-Cookie', clearSessionCookie());
  return res.status(200).json({ ok: true });
});

// Middleware: load session from cookie
function loadSession(req, res, next) {
  const sessionToken = (req.cookies && req.cookies.session) || (req.headers.cookie || '').match(/session=([^;]+)/)?.[1];
  req.session = sessionToken ? verifySession(sessionToken) : null;
  next();
}

router.use(loadSession);

// Middleware: require admin + CSRF for write routes
async function adminWriteMiddleware(req, res, next) {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  if (!verifyCsrf(req.session, req)) {
    return res.status(403).json({ error: 'CSRF token missing or invalid.' });
  }
  next();
}

// GET /api/admin/suppliers
router.get('/suppliers', loadSession, async (req, res) => {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  const rows = await stmt.listSuppliers();
  res.json(rows);
});

// POST /api/admin/suppliers
router.post('/suppliers', adminWriteMiddleware, async (req, res) => {
  let name = (req.body && req.body.name) || '';
  let logo = req.body && req.body.logo !== undefined ? req.body.logo : null;
  let description = (req.body && req.body.description) || '';
  let category = (req.body && req.body.category) || '';
  let logoFile = null;

  if (req.rawBody || (req.headers['content-type'] || '').includes('multipart/form-data')) {
    const parsed = await parseMultipart({
      headers: req.headers,
      rawBody: req.rawBody,
    });
    if (parsed.fields.name) name = parsed.fields.name;
    if (parsed.fields.logo !== undefined) logo = parsed.fields.logo || null;
    if (parsed.fields.description !== undefined) description = parsed.fields.description;
    if (parsed.fields.category !== undefined) category = parsed.fields.category;
    logoFile = parsed.files.logoFile || parsed.files.logo || parsed.files.image;
  }

  // Handle local logo file upload
  if (logoFile) {
    if (logoFile.size > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Logo file too large. Maximum size is 5 MB.' });
    }
    const ext = validateImageBuffer(logoFile.data);
    if (!ext) {
      return res.status(415).json({ error: 'Only JPG, PNG, WebP, or SVG logo images are accepted.' });
    }
    try {
      const imageKey = await saveImageFile(logoFile.data, ext, 'logos');
      logo = getImageUrl(imageKey) || imageKey;
    } catch (err) {
      console.error('Failed to upload supplier logo:', err);
      return res.status(500).json({ error: 'Failed to upload supplier logo image.' });
    }
  }

  const validation = validateSupplierName(name);
  if (!validation.ok) {
    return res.status(400).json({ error: validation.error });
  }

  const existing = await stmt.getSupplierByName(validation.value);
  if (existing) {
    return res.status(409).json({ error: 'This supplier already exists.' });
  }

  const supplier = await stmt.createSupplier(validation.value, logo, description, category);
  const logoUrl = supplier.logo
    ? (supplier.logo.startsWith('http') || supplier.logo.startsWith('data:') ? supplier.logo : `/logos/${supplier.logo}`)
    : null;

  return res.status(201).json({
    id: supplier.id,
    name: supplier.name,
    logo: supplier.logo,
    description: supplier.description || '',
    category: supplier.category || 'Auto Spares',
    logoUrl,
  });
});

// PATCH /api/admin/suppliers/:id
router.patch('/suppliers/:id', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  let name = (req.body && req.body.name) || '';
  let logo = req.body && req.body.logo !== undefined ? req.body.logo : undefined;
  let description = req.body && req.body.description !== undefined ? req.body.description : undefined;
  let category = req.body && req.body.category !== undefined ? req.body.category : undefined;
  let logoFile = null;

  if (req.rawBody || (req.headers['content-type'] || '').includes('multipart/form-data')) {
    const parsed = await parseMultipart({
      headers: req.headers,
      rawBody: req.rawBody,
    });
    if (parsed.fields.name) name = parsed.fields.name;
    if (parsed.fields.logo !== undefined) logo = parsed.fields.logo || null;
    if (parsed.fields.description !== undefined) description = parsed.fields.description;
    if (parsed.fields.category !== undefined) category = parsed.fields.category;
    logoFile = parsed.files.logoFile || parsed.files.logo || parsed.files.image;
  }

  if (logoFile) {
    if (logoFile.size > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Logo file too large. Maximum size is 5 MB.' });
    }
    const ext = validateImageBuffer(logoFile.data);
    if (!ext) {
      return res.status(415).json({ error: 'Only JPG, PNG, WebP, or SVG logo images are accepted.' });
    }
    try {
      const imageKey = await saveImageFile(logoFile.data, ext, 'logos');
      logo = getImageUrl(imageKey) || imageKey;
    } catch (err) {
      console.error('Failed to upload supplier logo:', err);
      return res.status(500).json({ error: 'Failed to upload supplier logo image.' });
    }
  }

  const validation = validateSupplierName(name);
  if (!validation.ok) {
    return res.status(400).json({ error: validation.error });
  }

  const existing = await stmt.getSupplierByName(validation.value);
  if (existing && existing.id !== id) {
    return res.status(409).json({ error: 'This supplier already exists.' });
  }

  const supplier = await stmt.updateSupplier(validation.value, id, logo, description, category);
  if (!supplier) {
    return res.status(404).json({ error: 'Supplier not found.' });
  }

  const logoUrl = supplier.logo
    ? (supplier.logo.startsWith('http') || supplier.logo.startsWith('data:') ? supplier.logo : `/logos/${supplier.logo}`)
    : null;

  return res.json({
    id: supplier.id,
    name: supplier.name,
    logo: supplier.logo,
    description: supplier.description || '',
    category: supplier.category || 'Auto Spares',
    logoUrl,
  });
});

// DELETE /api/admin/suppliers/:id
router.delete('/suppliers/:id', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const supplier = await stmt.getSupplierById(id);
  if (!supplier) {
    return res.status(404).json({ error: 'Supplier not found.' });
  }

  // Delete Supabase Storage images of all parts in a single batch
  const parts = await stmt.listPartsBySupplier(id);
  const imageKeys = parts.map((p) => p.image_key).filter(Boolean);
  if (imageKeys.length > 0) {
    await deleteImageFiles(imageKeys);
  }

  await stmt.deleteSupplier(id);
  return res.json({ ok: true, deletedParts: parts.length });
});

// GET /api/admin/suppliers/:id/parts
router.get('/suppliers/:id/parts', loadSession, async (req, res) => {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  const id = Number(req.params.id);

  const supplier = await stmt.getSupplierById(id);
  if (!supplier) {
    return res.status(404).json({ error: 'Supplier not found.' });
  }

  const parts = await stmt.listPartsBySupplier(id);
  const partsWithUrl = parts.map((p) => ({
    ...p,
    imageUrl: getImageUrl(p.image_key),
  }));

  return res.json({ supplier, parts: partsWithUrl });
});

// POST /api/admin/suppliers/:id/parts (multipart)
router.post('/suppliers/:id/parts', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const supplier = await stmt.getSupplierById(id);
  if (!supplier) {
    return res.status(404).json({ error: 'Supplier not found.' });
  }

  if (!req.rawBody) {
    return res.status(400).json({ error: 'No request body.' });
  }

  let { fields, files } = await parseMultipart({
    headers: req.headers,
    rawBody: req.rawBody,
  });
  const file = files.image;
  let ext = null;
  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'File too large.' });
    }

    ext = validateImageBuffer(file.data);
    if (!ext) {
      return res.status(415).json({ error: 'Only JPG, PNG, or WebP images are accepted.' });
    }
  }

  const nameValidation = validatePartName(fields.name);
  if (!nameValidation.ok) {
    return res.status(400).json({ error: nameValidation.error });
  }

  const vehiclesValidation = validateVehicles(fields.vehicles);
  if (!vehiclesValidation.ok) {
    return res.status(400).json({ error: vehiclesValidation.error });
  }

  // Write order: put to Supabase Storage first (if image provided), then Postgres row
  let imageKey = '';
  try {
    if (file && ext) {
      imageKey = await saveImageFile(file.data, ext);
    }
    const part = await stmt.createPart(
      id,
      nameValidation.value,
      imageKey,
      vehiclesValidation.value
    );
    return res.status(201).json({ id: part.id, ...part, imageUrl: getImageUrl(part.image_key) });
  } catch (err) {
    // If Postgres write fails, delete the Storage object to avoid orphans
    if (imageKey) {
      await deleteImageFile(imageKey);
    }
    console.error('Failed to save part:', err);
    return res.status(500).json({ error: err.message || 'Failed to save part.' });
  }
});

// POST /api/admin/suppliers/:id/parts/bulk (JSON)
router.post('/suppliers/:id/parts/bulk', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const supplier = await stmt.getSupplierById(id);
  if (!supplier) {
    return res.status(404).json({ error: 'Supplier not found.' });
  }

  const rawParts = Array.isArray(req.body && req.body.parts) ? req.body.parts : null;
  if (!rawParts || rawParts.length === 0) {
    return res.status(400).json({ error: 'Provide a non-empty parts array.' });
  }
  if (rawParts.length > 500) {
    return res.status(400).json({ error: 'Maximum 500 parts per bulk import.' });
  }

  const validParts = [];
  for (let i = 0; i < rawParts.length; i++) {
    const item = rawParts[i] || {};
    const nameValidation = validatePartName(item.name);
    if (!nameValidation.ok) {
      return res.status(400).json({ error: `Row ${i + 1}: ${nameValidation.error}` });
    }
    const vehiclesValidation = validateVehicles(item.vehicles);
    if (!vehiclesValidation.ok) {
      return res.status(400).json({ error: `Row ${i + 1}: ${vehiclesValidation.error}` });
    }
    validParts.push({
      name: nameValidation.value,
      vehicles: vehiclesValidation.value,
    });
  }

  const insertedCount = await stmt.createPartsBulk(id, validParts);
  return res.status(201).json({ ok: true, inserted: insertedCount });
});

// PATCH /api/admin/parts/:id (multipart)
router.patch('/parts/:id', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const part = await stmt.getPartById(id);
  if (!part) {
    return res.status(404).json({ error: 'Part not found.' });
  }

  if (!req.rawBody) {
    return res.status(400).json({ error: 'No request body.' });
  }

  let { fields, files } = await parseMultipart({
    headers: req.headers,
    rawBody: req.rawBody,
  });

  let newImageKey = part.image_key;
  const file = files.image;
  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'File too large.' });
    }
    const ext = validateImageBuffer(file.data);
    if (!ext) {
      return res.status(415).json({ error: 'Only JPG, PNG, or WebP images are accepted.' });
    }
    newImageKey = await saveImageFile(file.data, ext);
  }

  const nameValidation = validatePartName(fields.name);
  if (!nameValidation.ok) {
    if (newImageKey !== part.image_key) {
      await deleteImageFile(newImageKey);
    }
    return res.status(400).json({ error: nameValidation.error });
  }

  let vehiclesJson = part.vehicles;
  if (fields.vehicles !== undefined) {
    const vehiclesValidation = validateVehicles(fields.vehicles);
    if (!vehiclesValidation.ok) {
      if (newImageKey !== part.image_key) {
        await deleteImageFile(newImageKey);
      }
      return res.status(400).json({ error: vehiclesValidation.error });
    }
    vehiclesJson = vehiclesValidation.value;
  }

  // Write order: put new Storage object first, then update Postgres row, then delete old Storage object
  const oldImageKey = part.image_key;
  try {
    const updated = await stmt.updatePart(id, nameValidation.value, newImageKey, vehiclesJson);
    if (oldImageKey && oldImageKey !== newImageKey) {
      await deleteImageFile(oldImageKey);
    }
    return res.json({ id: updated.id, ...updated, imageUrl: getImageUrl(updated.image_key) });
  } catch (err) {
    if (newImageKey !== oldImageKey) {
      await deleteImageFile(newImageKey);
    }
    console.error('Failed to update part:', err);
    return res.status(500).json({ error: err.message || 'Failed to update part.' });
  }
});

// DELETE /api/admin/parts/:id
router.delete('/parts/:id', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);

  const part = await stmt.getPartById(id);
  if (!part) {
    return res.status(404).json({ error: 'Part not found.' });
  }

  if (part.image_key) {
    await deleteImageFile(part.image_key);
  }
  await stmt.deletePart(id);
  return res.json({ ok: true });
});

// GET /api/admin/vehicles/suggest?q=
router.get('/vehicles/suggest', loadSession, async (req, res) => {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  const q = req.query.q || '';
  const suggestions = await stmt.vehicleSuggest(q);
  return res.json(suggestions);
});

// GET /api/admin/settings
router.get('/settings', loadSession, async (req, res) => {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  const sName = await stmt.getSetting('business_name');
  const sWa = await stmt.getSetting('whatsapp_number');
  return res.json({
    businessName: sName.value || 'Sai Rudra Motors',
    whatsappNumber: sWa.value || '',
  });
});

// PUT /api/admin/settings
router.put('/settings', adminWriteMiddleware, async (req, res) => {
  const businessNameValidation = validateSupplierName(req.body.businessName);
  if (!businessNameValidation.ok) {
    return res.status(400).json({ error: businessNameValidation.error });
  }

  const whatsappValidation = validateWhatsappNumber(req.body.whatsappNumber);
  if (!whatsappValidation.ok) {
    return res.status(400).json({ error: whatsappValidation.error });
  }

  await stmt.setSetting('business_name', businessNameValidation.value);
  await stmt.setSetting('whatsapp_number', whatsappValidation.value);

  return res.json({
    businessName: businessNameValidation.value,
    whatsappNumber: whatsappValidation.value,
  });
});

// GET /api/admin/inquiries
router.get('/inquiries', loadSession, async (req, res) => {
  if (!req.session || !req.session.admin) {
    return res.status(401).json({ error: 'Admin login required.' });
  }
  const rows = await stmt.listInquiries();
  return res.json(rows);
});

// DELETE /api/admin/inquiries/:id
router.delete('/inquiries/:id', adminWriteMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  await stmt.deleteInquiry(id);
  return res.json({ ok: true });
});

module.exports = router;
