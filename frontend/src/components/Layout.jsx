import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import CartDrawer from './CartDrawer.jsx';

export default function Layout() {
  const { pathname, hash } = useLocation();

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
      <div className="top-strip">Zayr Laurent &nbsp; &#10022; &nbsp; Custom designs &middot; Prepaid orders only</div>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </>
  );
}
