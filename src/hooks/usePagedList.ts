import { useCallback, useEffect, useRef, useState } from 'react';

export interface PageResult<T, Extra = undefined> {
  items: T[];
  hasMore: boolean;
  total: number;
  /** Anything else the first page carries, such as list-wide stats. */
  extra?: Extra;
}

export interface PagedList<T, Extra> {
  items: T[];
  status: 'loading' | 'ready' | 'error';
  total: number;
  extra?: Extra;
  hasMore: boolean;
  loadingMore: boolean;
  /** Set when a later page failed; the list stays and the footer offers a retry. */
  moreFailed: boolean;
  refresh: () => Promise<void>;
  loadMore: () => void;
}

/**
 * A list that loads a page at a time as the shopper scrolls. Changing `key` starts over from the
 * first page; answers for an older key are dropped, so fast tapping never shows stale results.
 */
export function usePagedList<T extends { _id: string }, Extra = undefined>(
  key: string,
  fetchPage: (page: number) => Promise<PageResult<T, Extra>>,
): PagedList<T, Extra> {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [total, setTotal] = useState(0);
  const [extra, setExtra] = useState<Extra | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const generation = useRef(0);
  const page = useRef(1);
  const busy = useRef(false);
  const fetcher = useRef(fetchPage);
  fetcher.current = fetchPage;

  const refresh = useCallback(async () => {
    generation.current += 1;
    const mine = generation.current;
    busy.current = true;
    try {
      const first = await fetcher.current(1);
      if (mine !== generation.current) return;
      page.current = 1;
      setItems(first.items);
      setTotal(first.total);
      setExtra(first.extra);
      setHasMore(first.hasMore);
      setMoreFailed(false);
      setStatus('ready');
    } catch {
      // A failed refresh keeps what is already showing.
      if (mine === generation.current)
        setStatus(s => (s === 'ready' ? 'ready' : 'error'));
    } finally {
      if (mine === generation.current) busy.current = false;
    }
  }, []);

  useEffect(() => {
    setStatus('loading');
    setItems([]);
    setHasMore(false);
    void refresh();
  }, [key, refresh]);

  const loadMore = useCallback(() => {
    if (busy.current || !hasMore) return;
    busy.current = true;
    const mine = generation.current;
    const next = page.current + 1;
    setLoadingMore(true);
    setMoreFailed(false);
    fetcher
      .current(next)
      .then(result => {
        if (mine !== generation.current) return;
        page.current = next;
        // A product added meanwhile shifts the pages; never show the same one twice.
        setItems(prev => {
          const seen = new Set(prev.map(i => i._id));
          return [...prev, ...result.items.filter(i => !seen.has(i._id))];
        });
        setTotal(result.total);
        setHasMore(result.hasMore);
      })
      .catch(() => {
        if (mine === generation.current) setMoreFailed(true);
      })
      .finally(() => {
        if (mine === generation.current) {
          busy.current = false;
          setLoadingMore(false);
        }
      });
  }, [hasMore]);

  return {
    items,
    status,
    total,
    extra,
    hasMore,
    loadingMore,
    moreFailed,
    refresh,
    loadMore,
  };
}
