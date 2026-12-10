const express = require("express");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const VALID_STATUSES = ["New", "Contacted", "Qualified", "Lost"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-()\s]{7,20}$/;

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions. Please try again later." },
});

// Public: submit an enquiry
router.post("/", submitLimiter, (req, res) => {
  const { fullName, email, phone, company, service, message } = req.body || {};

  const errors = {};
  if (!fullName || String(fullName).trim().length < 2) errors.fullName = "Full name is required.";
  if (!email || !EMAIL_RE.test(String(email).trim())) errors.email = "A valid email is required.";
  if (!phone || !PHONE_RE.test(String(phone).trim())) errors.phone = "A valid phone number is required.";
  if (!company || String(company).trim().length < 2) errors.company = "Company name is required.";
  if (!service || String(service).trim().length < 1) errors.service = "Please select a service.";
  if (!message || String(message).trim().length < 10) errors.message = "Message must be at least 10 characters.";

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: "Validation failed.", fields: errors });
  }

  const stmt = db.prepare(`
    INSERT INTO leads (full_name, email, phone, company, service, message, status)
    VALUES (?, ?, ?, ?, ?, ?, 'New')
  `);
  const result = stmt.run(
    String(fullName).trim(),
    String(email).trim(),
    String(phone).trim(),
    String(company).trim(),
    String(service).trim(),
    String(message).trim()
  );

  res.status(201).json({ id: result.lastInsertRowid });
});

// Protected: list leads (admin panel)
router.get("/", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM leads ORDER BY created_at DESC").all();
  res.json(rows);
});

// Protected: update a lead's status
router.patch("/:id/status", requireAuth, (req, res) => {
  const { status } = req.body || {};
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: "Invalid status." });
  }
  const result = db
    .prepare("UPDATE leads SET status = ? WHERE id = ?")
    .run(status, req.params.id);

  if (result.changes === 0) return res.status(404).json({ error: "Lead not found." });
  res.json({ ok: true });
});

// Protected: delete a lead
router.delete("/:id", requireAuth, (req, res) => {
  const result = db.prepare("DELETE FROM leads WHERE id = ?").run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: "Lead not found." });
  res.json({ ok: true });
});

module.exports = router;
