import test from 'node:test';
import assert from 'node:assert/strict';
import {quote} from './design.js';
import {cleanHero} from './hero.js';
const product={sku:'AL-CR-008',details:{hero:cleanHero({customFee:80,crystals:['Emerald Green'],minSize:14},[])}};
const pick={crystal:'Emerald Green',finish:'Gold',size:16.5};
test('only server-configured quote fee and choices are accepted',()=>{
 assert.match(quote(product,pick),/INR 80/);
 for(const wrong of [{price:1},{size:12},{size:16.2},{size:26},{crystal:'Rose Pink'},{finish:'Copper'}])assert.equal(quote(product,{...pick,...wrong}),null);
 assert.equal(quote(null,pick),null);
});