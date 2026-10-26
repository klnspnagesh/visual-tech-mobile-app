import {middlewareApi} from './ApiClient';
import {useLoginDetailsStore} from '../store/globalStore';
import Strings from '../utils/Strings';

export const LABOR_CATALOG_PAGE_SIZE = 25;

/**
 * Service catalog (labor or miscellaneous), paged.
 * catalogType: 'labor' | 'misc' (CatalogType; the catalogs table's catalog_type).
 * Response: { success, data: [catalog row], page_no, page_size, total_count, total_pages }
 * Catalog row: { catalog_id, catalog_type, interface_number, service_name, service_category,
 *                description, regular_rate, cost, hours, status }
 */
export const getLaborCatalogAsync = async ({
  search = '',
  serviceCategory = '',
  catalogType = 'labor',
  pageNo = 1,
  pageSize = LABOR_CATALOG_PAGE_SIZE,
} = {}) => {
  const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const response = await middlewareApi.post('/Catalog/Catalogs/List', {
    SponsorId: String(sponsorId ?? ''),
    Search: search,
    ServiceCategory: serviceCategory,
    CatalogType: catalogType,
    Status: true,
    PageNo: pageNo,
    PageSize: pageSize,
  });
  return response.data;
};
