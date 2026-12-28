import {options as studioOptions} from './design.js';
// Keep the viewer self-contained. No external textures or remote buffer requests.
export function checkModel(buffer, extension) {
  const binary = extension === 'glb';
  if (binary && (buffer.length < 20 || buffer.toString('ascii',0,4)!=='glTF' ||
      buffer.readUInt32LE(4)!==2 || buffer.readUInt32LE(8)!==buffer.length ||
      buffer.toString('ascii',16,20)!=='JSON')) throw new Error('Invalid GLB header');
  const json = binary ? buffer.subarray(20,20+buffer.readUInt32LE(12)) : buffer;
  const data = JSON.parse(json.toString('utf8'));
  if(data.asset?.version!=='2.0' || !data.meshes?.length) throw new Error('Expected glTF 2.0 meshes');
  for(const asset of [...(data.buffers||[]),...(data.images||[])]) {
    if(asset.uri && !/^data:(image\/(png|jpeg|webp)|application\/(octet-stream|gltf-buffer));base64,/.test(asset.uri))
      throw new Error('Embed all images and buffers');
  }
}
export function cleanHero(data,errors) {
  if(!data || typeof data!=='object')return undefined;
  function text(v,n){return typeof v==='string'?v.trim().slice(0,n):'';}
  function number(v,max){return Math.min(max,Math.max(0,Number(v)||0));}
  function model(url){
    if(typeof url==='string' && /^\/api\/media\/[a-f0-9-]+$/.test(url))return url;
    if(!url)return '';
    if(typeof url==='string' && /^https:\/\/res\.cloudinary\.com\/[a-z0-9_-]+\/raw\/upload\/[a-zA-Z0-9_./-]+\.gl(tf|b)$/i.test(url))return url;
    errors.push('Use a model uploaded through the hero editor.');
    return '';
  }
  const options = Array.isArray(data.options)?data.options.slice(0,16).map(o=>({
    label:text(o?.label,90),color:/^#[a-f0-9]{6}$/i.test(o?.color)?o.color:'#ffffff',
    sku:text(o?.sku,40).toUpperCase(),photo:Math.floor(number(o?.photo,7)),model:model(o?.model)
  })).filter(o=>o.label):[];
  const studio=studioOptions(data);
  if(studio.minSize>studio.maxSize)errors.push('Minimum wrist size cannot exceed maximum.');
  return {
    ...studio,
    cta:text(data.cta,60),destination:['details','quote','customise'].includes(data.destination)?data.destination:'customise',mobile:data.mobile==='photo'?'photo':'standard',intensity:number(data.intensity??1,1.5),autoplay:data.autoplay!==false,
    model:model(data.model),copy:text(data.copy,220),options,
    photo:Math.floor(number(data.photo,7)),rank:Math.floor(number(data.rank??100,999)),
    speed:number(data.speed??1,2),animate:data.animate!==false,
    theme:['red','green','silver','gold','pink','plum'].includes(data.theme)?data.theme:'auto'
  };
}
