import {Business} from '../components/Business.jsx';
import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { rupee } from '../utils/format.js';
import { useSEO } from '../seo/useSEO.js';

export const topics = ['Shipping', 'Returns', 'Refunds', 'Cancellation', 'Privacy', 'Terms'];

export default function Policies() {
  useSEO({ title: 'Store information',description:'Read about shipping, returns, cancellations, privacy and prepaid orders.',path:'/policies' });
  const s = useSettings();
  const env = import.meta.env;
  const copy = [
    env.VITE_SHIPPING || 'Ask us to confirm delivery coverage and timing for your PIN before payment.',
    env.VITE_RETURNS || 'Please confirm eligibility, deadlines and return charges with us before ordering, particularly for custom pieces. For an issue, send your order ID and describe the item and problem.',
    env.VITE_REFUNDS || 'For a refund enquiry, send your order ID and payment date. Ask us to confirm eligibility, method and processing time. Never share a PIN or OTP.',
    env.VITE_CANCELLATION || 'To request cancellation, contact us with your order ID as soon as possible. Ask about any deadline and fees before approving your design.',
    env.VITE_PRIVACY || 'We use your contact and design details to respond to requests and process orders. This browser stores your bag, wishlist, recently viewed designs and checkout details. Contact us for help with your data.',
    env.VITE_TERMS || 'Orders are prepaid. A quote or booking request does not confirm an order. Confirm the final design, dimensions, price and delivery arrangements before payment.'
  ];
  return <section className="section container narrow studio-faq">
    <h1>Store information</h1><Business/>
    <p>{env.VITE_BUSINESS_NAME || 'Zayr Laurent'} {env.VITE_BUSINESS_ADDRESS} {env.VITE_GSTIN && 'GSTIN ' + env.VITE_GSTIN}</p>
    {topics.map((name,i) => <section key={name} id={name.toLowerCase()}>
      <h2>{name}</h2>
      {!i && s.payments && <p>Standard shipping is {rupee(s.shippingFee)} below {rupee(s.freeShippingMin)} and free from that amount. GST is {Number((s.gstRate * 100).toFixed(2))}%.</p>}
      <p>{copy[i]}</p>
    </section>)}
    <Link to="/#contact" className="btn btn-gold">Contact the store</Link>
  </section>;
}
