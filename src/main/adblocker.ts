import { session, WebContents } from 'electron';
import { join } from 'path';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import https from 'https';
import http from 'http';

// ============================================================
// Ad Blocker Engine
// ============================================================

interface FilterRule {
  pattern: string;
  regex: RegExp | null;
  isException: boolean;
  isCosmetic: boolean;
  cosmeticSelector: string;
  domains: string[];
  excludedDomains: string[];
  resourceTypes: string[];
  raw: string;
}

interface AdBlockerStats {
  totalAdsBlocked: number;
  totalTrackersBlocked: number;
  bandwidthSaved: number;
  dailyBlocks: Record<string, number>;
  perSiteBlocks: Record<string, { ads: number; trackers: number }>;
}

interface AdBlockerState {
  enabled: boolean;
  filterLists: FilterListConfig[];
  whitelist: string[];
  customRules: string[];
  stats: AdBlockerStats;
}

interface FilterListConfig {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  lastUpdated: number;
  ruleCount: number;
}

const DEFAULT_FILTER_LISTS: FilterListConfig[] = [
  { id: 'easylist', name: 'EasyList', url: 'https://easylist.to/easylist/easylist.txt', enabled: true, lastUpdated: 0, ruleCount: 0 },
  { id: 'easyprivacy', name: 'EasyPrivacy', url: 'https://easylist.to/easylist/easyprivacy.txt', enabled: true, lastUpdated: 0, ruleCount: 0 },
  { id: 'fanboy-annoyance', name: "Fanboy's Annoyance List", url: 'https://easylist.to/easylist/fanboy-annoyance.txt', enabled: true, lastUpdated: 0, ruleCount: 0 },
];

const TRACKER_DOMAINS = new Set([
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com',
  'google-analytics.com', 'googletagmanager.com', 'facebook.net',
  'facebook.com/tr', 'connect.facebook.net', 'analytics.twitter.com',
  'ads.twitter.com', 'amazon-adsystem.com', 'scorecardresearch.com',
  'quantserve.com', 'taboola.com', 'outbrain.com', 'criteo.com',
  'adnxs.com', 'rubiconproject.com', 'pubmatic.com', 'openx.net',
  'casalemedia.com', 'moatads.com', 'hotjar.com', 'mixpanel.com',
  'segment.io', 'amplitude.com', 'optimizely.com', 'newrelic.com',
  'crazyegg.com', 'mouseflow.com', 'clicktale.com',
]);

const CRYPTO_MINER_DOMAINS = new Set([
  'coinhive.com', 'coin-hive.com', 'jsecoin.com', 'cryptoloot.pro',
  'crypto-loot.com', 'authedmine.com', 'minero.cc', 'webminerpool.com',
]);

class AdBlockerEngine {
  private state: AdBlockerState;
  private networkRules: FilterRule[] = [];
  private cosmeticRules: FilterRule[] = [];
  private exceptionRules: FilterRule[] = [];
  private dataDir: string;
  private isInitialized = false;

  constructor(userDataPath: string) {
    this.dataDir = join(userDataPath, 'adblocker');
    if (!existsSync(this.dataDir)) mkdirSync(this.dataDir, { recursive: true });

    this.state = this.loadState();
  }

  private loadState(): AdBlockerState {
    const statePath = join(this.dataDir, 'state.json');
    try {
      if (existsSync(statePath)) {
        return JSON.parse(readFileSync(statePath, 'utf-8'));
      }
    } catch {}
    return {
      enabled: true,
      filterLists: [...DEFAULT_FILTER_LISTS],
      whitelist: [],
      customRules: [],
      stats: { totalAdsBlocked: 0, totalTrackersBlocked: 0, bandwidthSaved: 0, dailyBlocks: {}, perSiteBlocks: {} },
    };
  }

  private saveState() {
    try {
      writeFileSync(join(this.dataDir, 'state.json'), JSON.stringify(this.state, null, 2));
    } catch {}
  }

  async initialize() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Load cached filter lists
    for (const list of this.state.filterLists) {
      if (list.enabled) {
        const cached = this.loadCachedList(list.id);
        if (cached) this.parseFilterList(cached, list);
      }
    }

    // Parse custom rules
    if (this.state.customRules.length > 0) {
      this.parseFilterList(this.state.customRules.join('\n'), { id: 'custom', name: 'Custom', url: '', enabled: true, lastUpdated: 0, ruleCount: 0 });
    }

    // Setup request interception
    if (this.state.enabled) {
      this.setupInterception();
    }

    // Update filter lists in background (if older than 24h)
    this.updateFilterListsIfNeeded();
  }

  private loadCachedList(listId: string): string | null {
    const path = join(this.dataDir, `${listId}.txt`);
    try {
      if (existsSync(path)) return readFileSync(path, 'utf-8');
    } catch {}
    return null;
  }

  private saveCachedList(listId: string, content: string) {
    try {
      writeFileSync(join(this.dataDir, `${listId}.txt`), content);
    } catch {}
  }

  private parseFilterList(content: string, listConfig: FilterListConfig) {
    const lines = content.split('\n');
    let ruleCount = 0;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('!') || line.startsWith('[')) continue;

      try {
        const rule = this.parseLine(line);
        if (!rule) continue;
        ruleCount++;

        if (rule.isCosmetic) {
          this.cosmeticRules.push(rule);
        } else if (rule.isException) {
          this.exceptionRules.push(rule);
        } else {
          this.networkRules.push(rule);
        }
      } catch {}
    }

    listConfig.ruleCount = ruleCount;
  }

  private parseLine(line: string): FilterRule | null {
    // Cosmetic filter: domain##selector
    if (line.includes('##')) {
      const [domainPart, selector] = line.split('##', 2);
      if (!selector) return null;
      const domains = domainPart ? domainPart.split(',').filter(d => !d.startsWith('~')) : [];
      const excludedDomains = domainPart ? domainPart.split(',').filter(d => d.startsWith('~')).map(d => d.slice(1)) : [];
      return {
        pattern: '', regex: null, isException: false, isCosmetic: true,
        cosmeticSelector: selector, domains, excludedDomains, resourceTypes: [], raw: line,
      };
    }

    // Cosmetic exception: domain#@#selector
    if (line.includes('#@#')) return null;

    // Exception rule: @@pattern
    const isException = line.startsWith('@@');
    const cleanLine = isException ? line.slice(2) : line;

    // Extract options ($option1,option2)
    let pattern = cleanLine;
    let domains: string[] = [];
    let excludedDomains: string[] = [];
    let resourceTypes: string[] = [];

    const optionIdx = cleanLine.lastIndexOf('$');
    if (optionIdx > 0) {
      pattern = cleanLine.substring(0, optionIdx);
      const options = cleanLine.substring(optionIdx + 1).split(',');
      for (const opt of options) {
        if (opt.startsWith('domain=')) {
          const domainList = opt.slice(7).split('|');
          domains = domainList.filter(d => !d.startsWith('~'));
          excludedDomains = domainList.filter(d => d.startsWith('~')).map(d => d.slice(1));
        } else if (['script', 'image', 'stylesheet', 'xmlhttprequest', 'subdocument', 'media', 'font', 'websocket', 'other'].includes(opt)) {
          resourceTypes.push(opt);
        }
      }
    }

    const regex = this.patternToRegex(pattern);

    return {
      pattern, regex, isException, isCosmetic: false,
      cosmeticSelector: '', domains, excludedDomains, resourceTypes, raw: line,
    };
  }

  private patternToRegex(pattern: string): RegExp | null {
    try {
      if (pattern.startsWith('/') && pattern.endsWith('/')) {
        return new RegExp(pattern.slice(1, -1), 'i');
      }

      let regexStr = pattern
        .replace(/[.+?{}()[\]\\^$]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\\\|$/, '$')
        .replace(/^\\\|/, '^');

      if (pattern.startsWith('||')) {
        regexStr = '^https?://([a-z0-9-]+\\.)*' + pattern.slice(2)
          .replace(/[.+?{}()[\]\\^$]/g, '\\$&')
          .replace(/\*/g, '.*')
          .replace(/\^/g, '[^a-zA-Z0-9_.%-]');
      } else {
        regexStr = regexStr.replace(/\\\^/g, '[^a-zA-Z0-9_.%-]');
      }

      return new RegExp(regexStr, 'i');
    } catch {
      return null;
    }
  }

  private setupInterception() {
    const ses = session.defaultSession;

    ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
      if (!this.state.enabled) { callback({}); return; }

      const url = details.url;
      const pageUrl = details.referrer || details.url;

      // Check whitelist
      try {
        const pageHostname = new URL(pageUrl).hostname;
        if (this.isWhitelisted(pageHostname)) { callback({}); return; }
      } catch {}

      // Check if should block
      const shouldBlock = this.shouldBlockRequest(url, pageUrl, details.resourceType);
      if (shouldBlock) {
        this.recordBlock(url, pageUrl);
        callback({ cancel: true });
      } else {
        callback({});
      }
    });
  }

  private shouldBlockRequest(url: string, pageUrl: string, resourceType: string): boolean {
    // Check crypto miners
    try {
      const hostname = new URL(url).hostname;
      for (const domain of CRYPTO_MINER_DOMAINS) {
        if (hostname === domain || hostname.endsWith('.' + domain)) return true;
      }
    } catch {}

    // Check tracker domains
    try {
      const hostname = new URL(url).hostname;
      for (const domain of TRACKER_DOMAINS) {
        if (hostname === domain || hostname.endsWith('.' + domain)) return true;
      }
    } catch {}

    // Check tracking pixels (1x1 images)
    if (resourceType === 'image' && (url.includes('pixel') || url.includes('/tr?') || url.includes('beacon'))) {
      return true;
    }

    // Check exception rules first
    for (const rule of this.exceptionRules) {
      if (rule.regex && rule.regex.test(url)) {
        if (this.matchesDomain(rule, pageUrl)) return false;
      }
    }

    // Check network rules
    for (const rule of this.networkRules) {
      if (!rule.regex) continue;
      if (rule.regex.test(url)) {
        if (this.matchesDomain(rule, pageUrl)) return true;
      }
    }

    return false;
  }

  private matchesDomain(rule: FilterRule, pageUrl: string): boolean {
    if (rule.domains.length === 0 && rule.excludedDomains.length === 0) return true;
    try {
      const hostname = new URL(pageUrl).hostname;
      if (rule.excludedDomains.some(d => hostname === d || hostname.endsWith('.' + d))) return false;
      if (rule.domains.length === 0) return true;
      return rule.domains.some(d => hostname === d || hostname.endsWith('.' + d));
    } catch { return true; }
  }

  private isWhitelisted(hostname: string): boolean {
    return this.state.whitelist.some(w => hostname === w || hostname.endsWith('.' + w));
  }

  private recordBlock(url: string, pageUrl: string) {
    const isTracker = (() => {
      try {
        const hostname = new URL(url).hostname;
        for (const d of TRACKER_DOMAINS) { if (hostname === d || hostname.endsWith('.' + d)) return true; }
      } catch {}
      return false;
    })();

    if (isTracker) {
      this.state.stats.totalTrackersBlocked++;
    } else {
      this.state.stats.totalAdsBlocked++;
    }

    // Estimate bandwidth saved (average ad ~50KB)
    this.state.stats.bandwidthSaved += 50000;

    // Daily blocks
    const today = new Date().toISOString().split('T')[0];
    this.state.stats.dailyBlocks[today] = (this.state.stats.dailyBlocks[today] || 0) + 1;

    // Per-site blocks
    try {
      const hostname = new URL(pageUrl).hostname;
      if (!this.state.stats.perSiteBlocks[hostname]) {
        this.state.stats.perSiteBlocks[hostname] = { ads: 0, trackers: 0 };
      }
      if (isTracker) {
        this.state.stats.perSiteBlocks[hostname].trackers++;
      } else {
        this.state.stats.perSiteBlocks[hostname].ads++;
      }
    } catch {}

    // Save stats periodically (every 50 blocks)
    if ((this.state.stats.totalAdsBlocked + this.state.stats.totalTrackersBlocked) % 50 === 0) {
      this.saveState();
    }
  }

  getCosmeticFiltersForDomain(hostname: string): string[] {
    const selectors: string[] = [];
    for (const rule of this.cosmeticRules) {
      if (rule.excludedDomains.some(d => hostname === d || hostname.endsWith('.' + d))) continue;
      if (rule.domains.length === 0 || rule.domains.some(d => hostname === d || hostname.endsWith('.' + d))) {
        selectors.push(rule.cosmeticSelector);
      }
    }
    return selectors;
  }

  injectCosmeticFilters(webContents: WebContents, hostname: string) {
    if (!this.state.enabled) return;
    if (this.isWhitelisted(hostname)) return;

    const selectors = this.getCosmeticFiltersForDomain(hostname);
    if (selectors.length === 0) return;

    // Inject CSS to hide elements (batch in chunks to avoid max length issues)
    const chunkSize = 500;
    for (let i = 0; i < selectors.length; i += chunkSize) {
      const chunk = selectors.slice(i, i + chunkSize);
      const css = chunk.map(s => `${s} { display: none !important; }`).join('\n');
      webContents.insertCSS(css).catch(() => {});
    }
  }

  private async downloadList(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const get = url.startsWith('https') ? https.get : http.get;
      get(url, { timeout: 30000 }, (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          if (res.headers.location) {
            this.downloadList(res.headers.location).then(resolve).catch(reject);
            return;
          }
        }
        if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}`)); return; }
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(data));
        res.on('error', reject);
      }).on('error', reject);
    });
  }

  async updateFilterListsIfNeeded() {
    const ONE_DAY = 24 * 60 * 60 * 1000;
    for (const list of this.state.filterLists) {
      if (!list.enabled) continue;
      if (Date.now() - list.lastUpdated < ONE_DAY) continue;
      try {
        const content = await this.downloadList(list.url);
        this.saveCachedList(list.id, content);
        list.lastUpdated = Date.now();
        // Re-parse (clear old rules for this list first)
        this.parseFilterList(content, list);
        console.log(`[AdBlocker] Updated ${list.name}: ${list.ruleCount} rules`);
      } catch (err) {
        console.error(`[AdBlocker] Failed to update ${list.name}:`, err);
      }
    }
    this.saveState();
  }

  // ============================================================
  // Public API for IPC
  // ============================================================
  getState() {
    return {
      enabled: this.state.enabled,
      filterLists: this.state.filterLists,
      whitelist: this.state.whitelist,
      customRules: this.state.customRules,
      stats: this.state.stats,
      totalRules: this.networkRules.length + this.cosmeticRules.length + this.exceptionRules.length,
    };
  }

  setEnabled(enabled: boolean) {
    this.state.enabled = enabled;
    this.saveState();
    if (enabled && !this.isInitialized) this.initialize();
  }

  toggleFilterList(listId: string, enabled: boolean) {
    const list = this.state.filterLists.find(l => l.id === listId);
    if (list) {
      list.enabled = enabled;
      this.saveState();
    }
  }

  addToWhitelist(hostname: string) {
    if (!this.state.whitelist.includes(hostname)) {
      this.state.whitelist.push(hostname);
      this.saveState();
    }
  }

  removeFromWhitelist(hostname: string) {
    this.state.whitelist = this.state.whitelist.filter(w => w !== hostname);
    this.saveState();
  }

  setCustomRules(rules: string[]) {
    this.state.customRules = rules;
    this.saveState();
  }

  getPageStats(hostname: string) {
    return this.state.stats.perSiteBlocks[hostname] || { ads: 0, trackers: 0 };
  }

  isHostnameWhitelisted(hostname: string) {
    return this.isWhitelisted(hostname);
  }

  async forceUpdateLists() {
    for (const list of this.state.filterLists) list.lastUpdated = 0;
    await this.updateFilterListsIfNeeded();
  }
}

let adBlockerInstance: AdBlockerEngine | null = null;

export function createAdBlocker(userDataPath: string): AdBlockerEngine {
  if (!adBlockerInstance) {
    adBlockerInstance = new AdBlockerEngine(userDataPath);
  }
  return adBlockerInstance;
}

export function getAdBlocker(): AdBlockerEngine | null {
  return adBlockerInstance;
}
