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
});test('earrings and plain bangles have separate quote fields',()=>{
 const earrings={piece:'Earrings',crystal:'Emerald Green',finish:'Gold'};
 const bangles={piece:'Bangles',diameter:62.5,finish:'Silver'};
 assert.match(quote(product,earrings),/Earrings/);
 assert.match(quote(product,{...bangles,crystal:'Emerald Green'}),/crystal bangles.*Emerald Green/);
 assert.match(quote(product,bangles),/62.5 mm inner diameter/);
 assert.match(quote(product,{piece:'Bangles',finish:'Gold'}),/Price on request/);
 for(const d of [{...earrings,size:14},{...bangles,diameter:-1},{...bangles,crystal:'Unknown'},{...bangles,price:100},{...earrings,piece:'Other'}])assert.equal(quote(product,d),null);
});
