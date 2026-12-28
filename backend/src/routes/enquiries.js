import {quote} from '../utils/design.js';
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

  if(req.body.design!=null){
    const d=req.body.design;
    if(typeof d.id!=='string')throw new HttpError(400,'Choose a valid design.');
    const {rows}=await query("SELECT sku,details FROM products WHERE id=$1 AND status='active'",[d.id]);
    const summary=quote(rows[0],d);
    if(!summary)throw new HttpError(400,'These options are unavailable. Refresh the studio.');
    value.message=summary+'\n'+value.message;
    value.interest='3D '+(d.piece||'Bracelet').toLowerCase()+' quote';
  }
  await query(
    'INSERT INTO enquiries (id, name, phone, interest, message) VALUES ($1,$2,$3,$4,$5)',
    [newId(), value.name, value.phone, value.interest, value.message]
  );
  res.status(201).json({ ok: true });
}));

export default router;
