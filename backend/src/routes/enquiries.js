import { Router } from 'express';
import { getDb, persist } from '../db.js';
import { validateEnquiry } from '../utils/validate.js';
import { newId } from '../utils/ids.js';

const router = Router();

// POST /api/enquiries — contact / appointment form
router.post('/', async (req, res, next) => {
  try {
    const { errors, value } = validateEnquiry(req.body);
    if (errors.length) return res.status(400).json({ error: errors[0], errors });

    const enquiry = { id: newId(), ...value, createdAt: new Date().toISOString() };
    getDb().enquiries.push(enquiry);
    await persist();
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
