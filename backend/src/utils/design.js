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
 if(!product || product.sku!=='AL-CR-008'||!h.enable3D||!h.crystals.includes(design.crystal)||
    !h.finishes.includes(design.finish)||typeof design.size!=='number'||!Number.isInteger(design.size*2)||
    design.size<h.minSize||design.size>h.maxSize||Object.keys(design).some(k=>!['id','crystal','finish','size'].includes(k)))return null;
 return [product.sku,design.crystal,design.finish,design.size+' cm wrist',h.customFee===null?'Price on request':'Customisation fee INR '+h.customFee].join(' | ');
}