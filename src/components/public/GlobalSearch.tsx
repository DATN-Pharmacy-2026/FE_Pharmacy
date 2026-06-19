import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppInput } from '@components/common';
import { ROUTE_PATHS } from '@routes/route-paths';
import { catalogService } from '@services/catalog/catalog.service';
import type { Product } from '@services/catalog/catalog.types';
import { POPULAR_KEYWORDS } from '@constants/search';
import { formatCurrencyVnd } from '@utils/formatters';
import { useTranslation } from 'react-i18next';

const normalize = (value: string) => value.trim().toLowerCase();
const RECENT_KEY = 'public_recent_searches';
const MAX_RECENT = 6;
const PUBLIC_VISIBLE_PRODUCT_STATUS = 'ACTIVE';

const GlobalSearch: React.FC = () => {
  const { t } = useTranslation('public');
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [recentKeywords, setRecentKeywords] = useState<string[]>([]);

  const hasKeyword = keyword.trim().length >= 2;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setRecentKeywords(Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : []);
    } catch {
      setRecentKeywords([]);
    }
  }, []);

  useEffect(() => {
    if (!hasKeyword) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const [byName, byIngredient] = await Promise.all([
          catalogService.getProducts({
            page: 1,
            limit: 5,
            search: keyword.trim(),
            status: PUBLIC_VISIBLE_PRODUCT_STATUS,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
          catalogService.getProducts({
            page: 1,
            limit: 5,
            activeIngredient: keyword.trim(),
            status: PUBLIC_VISIBLE_PRODUCT_STATUS,
            sortBy: 'createdAt',
            sortOrder: 'desc',
          }),
        ]);

        const map = new Map<string, Product>();
        [...byName.items, ...byIngredient.items]
          .filter((item) => item.status === PUBLIC_VISIBLE_PRODUCT_STATUS)
          .forEach((item) => map.set(item.id, item));
        setSuggestions(Array.from(map.values()).slice(0, 6));
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [keyword, hasKeyword]);

  const popularKeywords = useMemo(() => {
    const current = normalize(keyword);
    if (!current) return POPULAR_KEYWORDS;
    return POPULAR_KEYWORDS.filter((item) => item.includes(current));
  }, [keyword]);

  const goSearch = (value: string) => {
    const q = value.trim();
    if (!q) return;
    const normalized = normalize(q);
    const nextRecent = [q, ...recentKeywords.filter((item) => normalize(item) !== normalized)].slice(0, MAX_RECENT);
    setRecentKeywords(nextRecent);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecent));
    } catch {
      // no-op
    }
    navigate(`${ROUTE_PATHS.PRODUCTS}?q=${encodeURIComponent(q)}`);
    setIsOpen(false);
  };

  return (
    <div className="public-search" onBlur={() => setTimeout(() => setIsOpen(false), 150)}>
      <AppInput
        className="public-search-input"
        data-testid="public-global-search-input"
        placeholder={t('publicLayout.search.placeholder')}
        value={keyword}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => {
          setKeyword(event.target.value);
          setIsOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') goSearch(keyword);
        }}
      />

      {isOpen && (
        <div data-testid="public-search-suggestion" className="public-search-dropdown">
          {hasKeyword && (
            <div className="public-search-section">
              <p className="public-search-title">{t('publicLayout.search.suggestProducts')}</p>
              {isLoading && <p className="px-2 py-1 text-xs text-slate-500">{t('publicLayout.search.searching')}</p>}
              {!isLoading && suggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid="public-search-suggestion-item"
                  onMouseDown={() => goSearch(item.name)}
                  className="public-search-row w-full text-left"
                >
                  {item.images?.[0]?.url ? (
                    <img className="public-search-thumb" src={item.images[0].url} alt={item.images[0].alt || item.name} loading="lazy" />
                  ) : (
                    <span className="public-search-thumb" />
                  )}
                  <span>
                    <span className="public-search-name">{item.name}</span>
                    <span className="public-search-meta">{item.activeIngredient || item.category?.name || t('publicLayout.search.fallbackMeta')}</span>
                  </span>
                  <span className="public-search-price">{formatCurrencyVnd(item.basePrice)}</span>
                </button>
              ))}
              {!isLoading && hasKeyword && suggestions.length === 0 && (
                <p className="px-2 py-1 text-xs text-slate-500">{t('publicLayout.search.noSuggestion')}</p>
              )}
            </div>
          )}

          {!!recentKeywords.length && (
            <div className="public-search-section border-t">
              <p className="public-search-title">{t('publicLayout.search.recent')}</p>
              <div className="public-search-tags">
                {recentKeywords.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onMouseDown={() => goSearch(item)}
                    className="public-search-tag"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="public-search-section border-t">
            <p className="public-search-title">{t('publicLayout.search.popular')}</p>
            <div className="public-search-tags">
              {(popularKeywords.length ? popularKeywords : POPULAR_KEYWORDS).map((item) => (
                <button
                  key={item}
                  data-testid="public-popular-keyword"
                  type="button"
                  onMouseDown={() => goSearch(item)}
                  className="public-search-tag"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
