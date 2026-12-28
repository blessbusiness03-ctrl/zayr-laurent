export const crystals=['Crimson Red','Champagne Gold','Rose Pink','Crystal Clear','Emerald Green','Sapphire Blue'];
export const finishes=['Silver','Gold','Rose Gold'];
export function options(input={}){
 const allowed=(list,all)=>Array.isArray(list)?all.filter(x=>list.includes(x)):all;
 const size=(n,fallback)=>Number.isFinite(n)&&n>=12&&n<=24&&Number.isInteger(n*2)?n:fallback;
 return {
   enable3D:input.enable3D!==false,showHero:input.showHero!==false,
   scale:Math.min(1.1,Math.max(.5,Number(input.scale)||1)),
   angle:Math.min(360,Math.max(0,Number(input.angle)||0)),
   crystals:allowed(input.crystals,crystals),finishes:allowed(input.finishes,finishes),
   minSize:size(input.minSize,12),maxSize:size(input.maxSize,24),
   customFee:Number.isSafeInteger(input.customFee)&&input.customFee>=0&&input.customFee<=100000?input.customFee:null
 };
}
export function quote(product,design){
 const h=options(product?.details?.hero);
 if(!product||product.sku!=='AL-CR-008'||!h.enable3D||!design||!h.finishes.includes(design.finish))return null;
 const piece=design.piece===undefined?'Bracelet':design.piece;
 if(!['Bracelet','Earrings','Bangles'].includes(piece))return null;
 const allowed=['id','piece','finish'];
 const beaded=piece==='Bangles'&&design.crystal!==undefined;
 const parts=[beaded?'Custom crystal bangles (4, two clear)':piece==='Bangles'?'Custom plain bangles (pair)':product.sku+' / '+piece,design.finish];
 if(piece!=='Bangles'||beaded){
   allowed.push('crystal');
   if(!h.crystals.includes(design.crystal))return null;
   parts.push(design.crystal);
 }
 if(piece==='Bracelet'){
   allowed.push('size');
   if(typeof design.size!=='number'||!Number.isInteger(design.size*2)||design.size<h.minSize||design.size>h.maxSize)return null;
   parts.push(design.size+' cm wrist');
 }
 if(piece==='Bangles'){
   allowed.push('diameter');
   if(design.diameter!==undefined){
     if(typeof design.diameter!=='number'||!Number.isFinite(design.diameter)||design.diameter<=0||design.diameter>=1000)return null;
     parts.push(design.diameter+' mm inner diameter');
   }
 }
 if(Object.keys(design).some(key=>!allowed.includes(key)))return null;
 parts.push(piece!=='Bracelet'||h.customFee===null?'Price on request':'Customisation fee INR '+h.customFee);
 return parts.join(' | ');
}
