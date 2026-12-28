export const info={
  about:['About Zayr Laurent','Zayr Laurent offers fashion jewellery and custom designs in India. Browse original product photos or share an idea for a personal quote.'],
  contact:['Contact Zayr Laurent','Request a callback about a design, size or order. For an existing order, keep your order ID handy.'],
  'custom-jewellery':['Custom jewellery','Share your idea for a personalised piece. We review the details and discuss options, price and timing with you.'],
  policies:['Store information','Read about shipping, returns, cancellations, privacy and prepaid orders.']
};
export const homeHeading='Custom Artificial Jewellery for Women';
export const homeTitle='Artificial Jewellery & Custom Designs Online';
export const intro='Explore bracelets and matching earring sets from Zayr Laurent. View original photos, compare prices or request a custom design quote.';
export const productTitle=p=>p.seoTitle||({
 'golden-royale-2-piece-bracelet-set':'Golden Royale Gold-Tone Bracelet Pair',
 'crimson-royale-8-piece-collection':'Crimson Royale Red Bracelet & Earring Set, 8 Pieces'
}[p.slug]||p.name);
export const productDescription=p=>(p.seoDescription||p.description?.replace(/[*_#]/g,'')||('Explore '+p.name+' at Zayr Laurent. View original photos, check availability or request a custom quote.')).slice(0,160);

export const base='https://www.zayrlaurent.in';
export function productSchema(p){
  const url=base+'/product/'+p.slug;
  const photos=p.images?.length?p.images:[p.image];
  return {
    '@context':'https://schema.org','@type':'Product','@id':url+'#product',
    name:p.name,description:productDescription(p),sku:p.sku||undefined,
    image:photos.filter(Boolean).map(src=>new URL(src,base).href),
    url,size:p.details?.size||undefined,brand:p.details?.verifiedBrand&&p.details?.brand?{'@type':'Brand',name:p.details.brand}:undefined,
    aggregateRating:p.ratingCount>0&&p.rating>0?{'@type':'AggregateRating',ratingValue:p.rating,ratingCount:p.ratingCount}:undefined,
    category:p.category,material:p.material||undefined,
    color:p.details?.colours?.join(', ')||undefined,
    offers:Number(p.price)>0 && p.status==='active'?{
      '@type':'Offer',url,priceCurrency:'INR',price:p.price,
      availability:'https://schema.org/'+(p.stock>0?'InStock':'OutOfStock'),
      seller:{'@id':base+'/#organization'}
    }:undefined
  };
}
export const fit='Wrap a tape around your wrist where the bracelet will sit. Note the measurement in centimetres and compare it with the listed size. Ask us about the closure and adjustment range before booking.';
export const policies={'shipping-policy':'Shipping','return-policy':'Returns','refund-policy':'Refunds','cancellation-policy':'Cancellation','privacy-policy':'Privacy','terms-and-conditions':'Terms'};
Object.assign(info,{
 'shipping-policy':['Shipping and delivery','Check coverage before ordering. Standard dispatch and custom preparation can differ.'],
 'return-policy':['Returns and exchanges','For a damaged, incorrect or incomplete set, keep the packaging and contact the store about the affected pieces.'],
 'refund-policy':['Refunds','Ask us to check a failed payment or a refund against your order. Never share a PIN or one-time code.'],
 'cancellation-policy':['Cancellations','If you need to change an order, contact us promptly with your order ID and confirm whether work or dispatch has started.'],
 'terms-and-conditions':['Terms and conditions','Orders are prepaid. A booking request does not confirm an order. Payment must be verified.'],
 'privacy-policy':['Privacy and your information','We collect information you provide when requesting a quote, asking for help, reviewing a design or placing an order.'],
 'size-guide':['Bracelet size guide',fit],
 'jewellery-care':['Jewellery care','Put your jewellery on after applying perfume. Wipe it gently with a soft dry cloth after wearing.'],
 guides:['Jewellery guides','Find the right size before you order and learn how to look after your pieces.'],
 faq:['Frequently asked questions','Get help with fit, customisation, booking and order support.']
});
export const faq=[
 ['How do I place an order?','Choose your design and quantity, review your bag and follow checkout. If you see Request booking, wait for confirmation before paying.'],
 ['Can I customise a piece?','Select Customise this design and describe your preferred colours, size or details. Review your quote before ordering.'],
 ['What is my bracelet size?',fit],
 ['What materials are used?','Check the specifications for each design. Gold-tone describes colour. Ask us about any unlisted material.'],
 ['How do I care for a set?','Store pieces separately and follow the care notes for the design.'],
 ['What does delivery cost?','Check the product estimate and your cart. The charge depends on the subtotal and the shipping threshold.'],
 ['How can I track an order?','Use Track Order with your order ID and mobile number.'],
 ['Can I return a personalised item?','Check the terms of your individual quote and confirm eligibility before paying.'],
 ['What if a piece arrives damaged?','Keep the packaging and contact us with the order ID and a description of the damage.'],
 ['How can I reach support?','Use Contact to request a callback. Never share a payment PIN.']
];
export const articleSchema=a=>({'@context':'https://schema.org','@type':'Article',headline:a.title,url:base+'/guides/'+a.slug,datePublished:a.date,dateModified:a.updated,image:a.image||undefined,author:a.author?{'@type':'Person',name:a.author}:undefined});

export function itemList(list){
 return {'@context':'https://schema.org','@type':'ItemList',itemListElement:list.map((p,i)=>({'@type':'ListItem',position:i+1,url:base+'/product/'+p.slug,name:p.name}))};
}
