import '../styles/atelier.css';
import {measure} from '../analytics.js';
import {Support} from './Support.jsx';
import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import CartDrawer from './CartDrawer.jsx';

export default function Layout() {
  const { pathname, hash } = useLocation();

  useEffect(()=>{if(!pathname.startsWith('/order/'))measure('page_view');},[pathname]);
  // Naye page par upar se shuru karein (#section link ho to wahan scroll karein)
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) return el.scrollIntoView({ behavior: 'smooth' });
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <div className="top-strip">Custom quotes are free &middot; Prepaid orders only</div>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <Support/><CartDrawer />
    </>
  );
}
