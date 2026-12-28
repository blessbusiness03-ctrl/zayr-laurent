// Backend se baat karne ka ek hi jagah. Saari requests /api par jaati hain
// (development mein Vite proxy inhe localhost:5000 par bhejta hai).

const BASE = (import.meta.env?.VITE_API_URL || '/api').replace(/\/+$/, '');

async function request(path, { method = 'GET', body, adminKey } = {}) {
  const headers = {};
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (adminKey) headers['x-admin-key'] = adminKey;

  let res;
  try {
    res = await fetch((adminKey?'/api':BASE)+path, {
      ...(method === 'GET' && typeof AbortSignal !== 'undefined' && AbortSignal.timeout && { signal: AbortSignal.timeout(30000) }),
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('We could not reach our servers. Please check your connection and try again.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data?.errors;
    throw err;
  }
  return data;
}

const qs = params => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
  return s ? `?${s}` : '';
};

const enc = encodeURIComponent;

async function catalogue(path, list = true) {
  if(typeof document!=='undefined'){
    const el=document.getElementById('catalogue-data');
    if(el&&path!=='/products/categories'){
      el.remove();
      try{const snapshot=JSON.parse(el.textContent);if(snapshot.path===path)return snapshot.data;}catch{}
    }
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const data = await request(path);
      if (list ? !Array.isArray(data) : !data?.id) throw new Error('Catalogue unavailable. Please retry.');
      return data;
    } catch (error) {
      if (attempt || (error.status && error.status < 500)) throw error;
      await new Promise(resolve => setTimeout(resolve, 900));
    }
  }
}

let nextCategories;
function categories(){
  if(!nextCategories)nextCategories=catalogue('/products/categories').finally(()=>{nextCategories=null;});
  return nextCategories;
}
export const api = {
  guides:()=>request('/guides'),
  settings: () => request('/settings'),
  products: (params = {}) => catalogue(`/products${qs(params)}`),
  categories: () => categories(),
  product: slug => catalogue(`/products/${enc(slug)}`, false),
  createOrder: payload => request('/orders', { method: 'POST', body: payload }),
  payment: (id, checkoutToken) => request(`/orders/${enc(id)}/payment`, { method: 'POST', body: { checkoutToken } }),
  verifyPayment: (id, checkoutToken, payment) => request(`/orders/${enc(id)}/verify`, { method: 'POST', body: { checkoutToken, ...payment } }),
  submitUpi: (id, checkoutToken, reference) => request(`/orders/${enc(id)}/upi-reference`, { method: 'POST', body: { checkoutToken, reference } }),
  trackOrder: (id, phone) => request(`/orders/${enc(id)}/track`,{method:"POST",body:{phone}}),
  feedback:(id,body)=>request('/products/reviews/'+enc(id)+'/feedback',{method:'POST',body}),
  rate: (id,body) => request('/products/'+enc(id)+'/reviews',{method:'POST',body}),
  sendEnquiry: payload => request('/enquiries', { method: 'POST', body: payload }),

  admin: {
    reviews: adminKey => request('/admin/reviews',{adminKey}),
    publish: (adminKey,id,approved,response) => request('/admin/reviews/'+enc(id),{adminKey,method:'PATCH',body:{approved,response}}),
    guides:adminKey=>request('/admin/guides',{adminKey}),
    guide:(adminKey,body)=>request('/admin/guides',{adminKey,body,method:'POST'}),
    importDraft:(adminKey,body)=>request('/admin/uploads/import',{method:'POST',adminKey,body}),
    merchant:adminKey=>request('/admin/merchant-preview',{adminKey}),
    workflow:adminKey=>request('/admin/products/workflow/history',{adminKey}),
    decide:(adminKey,id,body)=>request('/admin/products/'+enc(id)+'/decision',{adminKey,body,method:'POST'}),
    saveProfile: (adminKey,body) => request('/admin/profile',{method:'PUT',adminKey,body}),
    stats: key => request('/admin/stats', { adminKey: key }),

    orders: (key, params = {}) => request(`/admin/orders${qs(params)}`, { adminKey: key }),
    reviewPayment: (key, id, action) => request(`/admin/orders/${enc(id)}/payment`, { method: 'PATCH', body: { action }, adminKey: key }),
    updateStatus: (key, id, status, note) =>
      request(`/admin/orders/${enc(id)}/status`, { method: 'PATCH', body: { status, note }, adminKey: key }),

    products: (key, params = {}) => request(`/admin/products${qs(params)}`, { adminKey: key }),
    product: (key, id) => request(`/admin/products/${enc(id)}`, { adminKey: key }),
    createProduct: (key, data) => request('/admin/products', { method: 'POST', body: data, adminKey: key }),
    saveProduct: (key, id, data) => request(`/admin/products/${enc(id)}`, { method: 'PUT', body: data, adminKey: key }),
    patchProduct: (key, id, changes) => request(`/admin/products/${enc(id)}`, { method: 'PATCH', body: changes, adminKey: key }),
    duplicateProduct: (key, id) => request(`/admin/products/${enc(id)}/duplicate`, { method: 'POST', adminKey: key }),
    deleteProduct: (key, id) => request(`/admin/products/${enc(id)}`, { method: 'DELETE', adminKey: key }),

    categories: key => request('/admin/categories', { adminKey: key }),
    createCategory: (key, data) => request('/admin/categories', { method: 'POST', body: data, adminKey: key }),
    saveCategory: (key, id, data) => request(`/admin/categories/${enc(id)}`, { method: 'PUT', body: data, adminKey: key }),
    deleteCategory: (key, id) => request(`/admin/categories/${enc(id)}`, { method: 'DELETE', adminKey: key }),

    uploadModel: (adminKey,file) => {
      const body=new FormData();
      body.append('model',file);
      return request('/admin/uploads/model',{method:'POST',adminKey,body});
    },
    upload: (key, files) => {
      const form = new FormData();
      [...files].forEach(f => form.append('images', f));
      return request('/admin/uploads', { method: 'POST', body: form, adminKey: key });
    },

    enquiries: key => request('/admin/enquiries', { adminKey: key }),
  },
};
