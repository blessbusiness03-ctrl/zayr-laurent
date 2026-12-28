const themes={
  rose:['#995650','#260e17','#ffdad0','#ffc2ad',/rose gold|copper/],
  black:['#393643','#09080d','#fbead5','#ffe5ba',/black|onyx|charcoal/],
  blue:['#194a91','#060e23','#cce6ff','#8dd9ff',/blue|sapphire|navy/],
  teal:['#116670','#031b21','#befff9','#96ffff',/turquoise|teal|aqua/],
  amber:['#b95c17','#281306','#ffe0bd','#ffbd67',/orange|yellow|peach/],
  multi:['#833456','#170d2a','#ffdfba','#c1d9ff',/multi|rainbow/],

  red:['#912338','#210913','#ffd0cb','#ffc19b',/crimson|ruby|\bred\b|burgundy|maroon/],
  gold:['#995e22','#231306','#ffebbc','#ffdb93',/gold|champagne|amber/],
  silver:['#354861','#09101d','#cfedff','#bbe2ff',/silver|white|clear|pearl|ivory/],
  green:['#135343','#041713','#bcecd8','#a3ffd8',/emerald|green|jade/],
  pink:['#843d59','#210d1b','#ffc7df','#ffabd4',/pink|rose|blush/],
  plum:['#49235a','#120918','#e7d2f1','#dbadff',/plum|violet|amethyst|purple|lilac|lavender/]
};

export function theme(p={}) {
  const key=p.details?.hero?.theme || p.palette;
  if(Object.hasOwn(themes,key))return key;
  for(const value of [...(p.details?.colours||[]),p.name]) {
    const match=Object.keys(themes).find(k=>themes[k][4].test(String(value).toLowerCase()));
    if(match)return match;
  }
  return 'plum';
}
export function colours(p) {
  const custom=p?.details?.colours?.[0] || p?.shade;
  if(!p?.details?.hero?.theme && /^#[0-9a-f]{6}$/i.test(custom)){
    const mix=(end,n)=>'color-mix(in srgb,'+custom+','+end+' '+n+'%)';
    return {'--tone':mix('black',40),'--base':mix('black',87),'--accent':mix('white',78),'--rim':mix('white',53)};
  }
  const [tone,base,accent,rim]=themes[theme(p)];
  return {'--tone':tone,'--base':base,'--accent':accent,'--rim':rim};
}
export function artwork(p) {
  if(p?.id==='p-b19957bb9a' && theme(p)==='red' && p.image?.includes('otu7s3lqiqhu2o6xxbpk'))return 'ruby';
  if(p?.id==='p-717269c845' && theme(p)==='gold' && p.image?.includes('axru48mhuw2r95tqwyjb'))return 'honey';
}

