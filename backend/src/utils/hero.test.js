import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkModel,cleanHero} from './hero.js';

test('embedded glTF validation rejects remote references and bad headers',()=>{
  const fixture={asset:{version:'2.0'}, meshes:[{}]};
  checkModel(Buffer.from(JSON.stringify(fixture)),'gltf');
  assert.throws(()=>checkModel(Buffer.from(JSON.stringify({...fixture,images:[{uri:'https://example.org/texture'}]})),'gltf'));
  assert.throws(()=>checkModel(Buffer.alloc(40),'glb'));
});
test('hero configuration is bounded and does not accept arbitrary prices or model hosts',()=>{
  const errors=[];
  const data=cleanHero({speed:99,rank:-1,animate:false,model:'https://example.com/m.glb',
    options:[{label:'Small',price:1,sku:'abc'}]},errors);
  assert.equal(data.rank,0);
  assert.equal(data.speed,2);
  assert.equal(data.animate,false);
  assert.equal(data.options[0].sku,'ABC');
  assert.equal(data.options[0].price,undefined);
  assert.equal(errors.length,1);
});
