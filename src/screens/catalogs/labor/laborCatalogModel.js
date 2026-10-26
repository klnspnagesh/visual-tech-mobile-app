/**
 * Catalog API row -> what the labor / miscellaneous catalog shows and hands
 * back on save. `hours` (catalogs.hours) is null when not set and renders as "n/a".
 */
export const toLaborCatalogItem = row => ({
  id: String(row?.catalog_id),
  catalogId: row?.catalog_id,
  interfaceNumber: row?.interface_number ?? '',
  name: row?.service_name ?? '',
  category: row?.service_category ?? '',
  description: row?.description ?? '',
  price: Number(row?.regular_rate) || 0,
  cost: Number(row?.cost) || 0,
  // numeric(10,2) comes back as e.g. "1.00"; shown as 1
  hours: row?.hours == null || row?.hours === '' ? null : Number(row.hours),
  isActive: row?.status !== false,
});

export const formatLaborHours = hours => (hours == null || hours === '' ? 'n/a' : String(hours));

export const formatLaborPrice = price =>
  Number.isInteger(price) ? String(price) : Number(price).toFixed(2);

/** Labors Catalog filters (Figma "Catalog filters" sheet). */
export const EMPTY_LABOR_FILTERS = {search: '', name: '', description: '', laborType: ''};
