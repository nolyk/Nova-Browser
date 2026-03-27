import { SEARCH_ENGINES, INTERNAL_PAGES } from '../../shared/constants';
import { SearchEngine } from '../../shared/types';

export function isValidUrl(input: string): boolean {
  try {
    new URL(input);
    return true;
  } catch {
    // Check if it looks like a URL (has a dot and no spaces)
    if (!input.includes(' ') && input.includes('.')) {
      try {
        new URL('https://' + input);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function normalizeUrl(input: string): string {
  if (!input || input.trim() === '') return '';

  const trimmed = input.trim();

  // Internal pages
  if (trimmed.startsWith('nova://')) return trimmed;

  // Already has protocol
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') ||
      trimmed.startsWith('file://') || trimmed.startsWith('data:')) {
    return trimmed;
  }

  // Looks like a URL
  if (isValidUrl(trimmed)) {
    return 'https://' + trimmed;
  }

  return trimmed;
}

export function getSearchUrl(query: string, engine: SearchEngine = 'google'): string {
  const engines: Record<string, { urlTemplate: string }> = SEARCH_ENGINES;
  const engineConfig = engines[engine] || engines.google;
  return engineConfig.urlTemplate.replace('%s', encodeURIComponent(query));
}

export function processOmniboxInput(input: string, defaultEngine: SearchEngine = 'google'): string {
  const trimmed = input.trim();
  if (!trimmed) return '';

  // Internal pages
  if (trimmed.startsWith('nova://')) return trimmed;

  // Has protocol
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') ||
      trimmed.startsWith('file://')) {
    return trimmed;
  }

  // Check for search engine keyword prefix
  for (const [key, config] of Object.entries(SEARCH_ENGINES)) {
    if (trimmed.startsWith(config.keyword + ' ')) {
      const query = trimmed.substring(config.keyword.length + 1);
      return config.urlTemplate.replace('%s', encodeURIComponent(query));
    }
  }

  // Looks like URL
  if (isValidUrl(trimmed)) {
    return normalizeUrl(trimmed);
  }

  // Default: search
  return getSearchUrl(trimmed, defaultEngine);
}

export function extractHostname(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname;
  } catch {
    return url;
  }
}

export function extractDomain(url: string): string {
  const hostname = extractHostname(url);
  const parts = hostname.split('.');
  if (parts.length > 2) {
    return parts.slice(-2).join('.');
  }
  return hostname;
}

export function isInternalPage(url: string): boolean {
  return INTERNAL_PAGES.some(p => url === p || url.startsWith(p + '/') || url.startsWith(p + '?'));
}

export function getInternalPageType(url: string): string | null {
  if (!url.startsWith('nova://')) return null;
  return url.replace('nova://', '').split('/')[0].split('?')[0];
}

export function formatUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol === 'nova:') {
      return url;
    }
    return url;
  } catch {
    return url;
  }
}

export function getSecurityStatus(url: string): 'secure' | 'insecure' | 'warning' | 'internal' {
  if (url.startsWith('nova://')) return 'internal';
  if (url.startsWith('https://')) return 'secure';
  if (url.startsWith('http://')) return 'insecure';
  return 'warning';
}

export function getFaviconUrl(url: string): string {
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=32`;
  } catch {
    return '';
  }
}
