import test from 'node:test';
import assert from 'node:assert/strict';
import {theme,colours} from './src/utils/palette.js';
test('selected colour overrides product name and persists in bag',()=>{
 for(const [colour,key] of Object.entries({'Rose Gold':'rose',Red:'red',Silver:'silver',Blue:'blue',Green:'green',Pink:'pink',Gold:'gold',Black:'black',White:'silver',Multicolour:'multi'})){
   const p={name:'Golden',details:{colours:[colour]}};
   assert.equal(theme(p),key);
   assert.deepEqual(colours(p),colours({palette:key}));
 }
});
test('custom colour and manual theme',()=>{
 const p={details:{colours:['#123456']}};
 assert.match(colours(p)['--tone'],/#123456/);
 p.details.hero={theme:'gold'};
 assert.equal(colours(p)['--tone'],colours({name:'Gold'})['--tone']);
});
