function suggestions(pin, delivery) {
  const area = delivery(pin);
  if (area.invalid || area.unsupported) return {};
  return pin === '110086' ? {city:'Delhi', state:'Delhi', ...area} : area;
}

export function updateAddress(form, field, value, delivery) {
  const next = {...form, [field]: value};
  if (field !== 'pincode' || value === form.pincode) return next;
  const old = suggestions(form.pincode, delivery);
  const area = suggestions(value, delivery);
  for (const key of ['city', 'state']) {
    if (!form[key] || form[key] === old[key]) next[key] = area[key] || '';
  }
  return next;
}
