import test from 'node:test';
import assert from 'node:assert/strict';
import {updateAddress} from './src/utils/address.js';
const empty={city:'',state:'',pincode:''};
const edit=(form,key,value)=>updateAddress(form,key,value,pin=>pin==='400001'?{city:'Mumbai',state:'Maharashtra'}:{});
test('manual city and state survive other edits',()=>{
 const form=edit(edit(empty,'city','Pune'),'state','Maharashtra');
 assert.deepEqual(edit(form,'name','Test'),{...empty,city:'Pune',state:'Maharashtra',name:'Test'});
});
test('PIN suggestions change and remain editable',()=>{
 const form=edit(empty,'pincode','110086');
 assert.deepEqual(form,{pincode:'110086',city:'Delhi',state:'Delhi'});
 assert.equal(edit(form,'city','New Delhi').city,'New Delhi');
 assert.equal(edit(form,'state','Haryana').state,'Haryana');
 assert.equal(edit(form,'pincode','400001').city,'Mumbai');
 assert.equal(edit(form,'pincode','11008').state,'');
});
