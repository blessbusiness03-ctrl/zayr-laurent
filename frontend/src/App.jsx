import {info} from './seo/public.js';
import {lazy,Suspense} from 'react';
const Manager=lazy(()=>import('./pages/admin/Manager.jsx'));
import Information from './pages/Information.jsx';
const AdminReviews=lazy(()=>import('./pages/admin/AdminReviews.jsx'));
import Policies from './pages/Policies.jsx';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import OrderSuccess from './pages/OrderSuccess.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import NotFound from './pages/NotFound.jsx';
import { AdminProvider } from './context/AdminContext.jsx';
const AdminLayout=lazy(()=>import('./pages/admin/AdminLayout.jsx'));
const Dashboard=lazy(()=>import('./pages/admin/Dashboard.jsx'));
const AdminOrders=lazy(()=>import('./pages/admin/AdminOrders.jsx'));
const AdminProducts=lazy(()=>import('./pages/admin/AdminProducts.jsx'));
const ProductForm=lazy(()=>import('./pages/admin/ProductForm.jsx'));
const AdminCategories=lazy(()=>import('./pages/admin/AdminCategories.jsx'));
const AdminEnquiries=lazy(()=>import('./pages/admin/AdminEnquiries.jsx'));

export default function App() {
  return (
    <Routes>
      {/* Customer wali website */}
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="guides/:slug" element={<Information page="guides"/>}/>
        {Object.keys(info).filter(p=>p!=="policies").map(page=><Route key={page} path={page} element={<Information page={page}/>} />)}
        <Route path="policies" element={<Policies />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:id" element={<OrderSuccess />} />
        <Route path="track" element={<TrackOrder />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Admin panel — alag layout */}
      <Route path="admin" element={<Suspense fallback={<p>Loading dashboard...</p>}><AdminProvider><AdminLayout /></AdminProvider></Suspense>}>
        <Route index element={<Dashboard />} />
        {['approvals','seo','content'].map(k=><Route key={k} path={k} element={<Suspense fallback={<p>Loading manager...</p>}><Manager mode={k}/></Suspense>}/>) }
        <Route path="orders" element={<AdminOrders />} />
        <Route path="payments" element={<AdminOrders payments />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="enquiries" element={<AdminEnquiries />} />
      </Route>
    </Routes>
  );
}
