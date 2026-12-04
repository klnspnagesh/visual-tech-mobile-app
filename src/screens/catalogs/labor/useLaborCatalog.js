import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {getLaborCatalogAsync} from '../../../services/CatalogService';

import {EMPTY_LABOR_FILTERS, toLaborCatalogItem} from './laborCatalogModel';
import {renameText} from '../../../Hooks/usePageNames';

const SEARCH_DEBOUNCE_MS = 500;

const includesText = (value, text) =>
  !text || String(value ?? '').toLowerCase().includes(text.trim().toLowerCase());

/**
 * Service catalog list (labor or miscellaneous): debounced search, filters and paging.
 * catalog: a SERVICE_CATALOGS entry (catalogTypes) - which catalog_type to load.
 * filters: { search, name, description, laborType }
 *   search / laborType go to the API (Search / ServiceCategory);
 *   name / description narrow the loaded rows (the API has no such filters).
 * Stale responses (an older search finishing after a newer one) are dropped.
 */
const useLaborCatalog = catalog => {
  const catalogType = catalog.apiType;
  const loadErrorText = renameText(catalog.errorText);
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState(EMPTY_LABOR_FILTERS);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);

  const searchText = filters.search.trim();
  const serviceCategory = filters.laborType.trim();

  const fetchPage = useCallback(async pageNo => {
    const requestId = ++requestIdRef.current;
    pageNo === 1 ? setIsLoading(true) : setIsLoadingMore(true);
    setError('');
    try {
      const res = await getLaborCatalogAsync({search: searchText, serviceCategory, catalogType, pageNo});
      if (requestId !== requestIdRef.current) {
        return;
      }
      const pageRows = Array.isArray(res?.data) ? res.data.map(toLaborCatalogItem) : [];
      setRows(prev => (pageNo === 1 ? pageRows : [...prev, ...pageRows]));
      setPage(pageNo);
      setTotalPages(Number(res?.total_pages) || 1);
    } catch (fetchError) {
      if (requestId === requestIdRef.current) {
        console.error('Error loading service catalog:', catalogType, fetchError);
        setError(loadErrorText);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    }
  }, [searchText, serviceCategory, catalogType, loadErrorText]);

  // First page whenever the server-side filters change (debounced for typing).
  useEffect(() => {
    const timer = setTimeout(() => fetchPage(1), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [fetchPage]);

  const items = useMemo(
    () =>
      rows.filter(
        row => includesText(row.name, filters.name) && includesText(row.description, filters.description),
      ),
    [rows, filters.name, filters.description],
  );

  const hasMore = page < totalPages;

  const loadMore = useCallback(() => {
    if (!isLoading && !isLoadingMore && hasMore) {
      fetchPage(page + 1);
    }
  }, [isLoading, isLoadingMore, hasMore, fetchPage, page]);

  const refresh = useCallback(() => fetchPage(1), [fetchPage]);

  const setSearch = useCallback(search => setFilters(prev => ({...prev, search})), []);

  return {
    items,
    filters,
    setFilters,
    setSearch,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  };
};

export default useLaborCatalog;
