import { Router } from 'express';
import { query } from '../db.js';
import { validateEnquiry } from '../utils/validate.js';
import { newId } from '../utils/ids.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

// POST /api/enquiries — contact / appointment form
router.post('/', ah(async (req, res) => {
  const { errors, value } = validateEnquiry(req.body);
  if (errors.length) throw new HttpError(400, errors[0], errors);

  await query(
    'INSERT INTO enquiries (id, name, phone, interest, message) VALUES ($1,$2,$3,$4,$5)',
    [newId(), value.name, value.phone, value.interest, value.message]
  );
  res.status(201).json({ ok: true });
}));

export default router;
