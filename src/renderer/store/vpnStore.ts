import { create } from 'zustand';

export interface ProxyServer {
  id: string;
  name: string;
  host: string;
  port: number;
  protocol: 'http' | 'https' | 'socks5';
  country: string;
  countryCode: string;
  username?: string;
  password?: string;
  ping?: number;
  isCustom?: boolean;
}

type VpnStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface VpnState {
  enabled: boolean;
  status: VpnStatus;
  activeServer: ProxyServer | null;
  servers: ProxyServer[];
  customServers: ProxyServer[];
  whitelist: string[];
  autoConnect: boolean;
  autoConnectIncognito: boolean;
  killSwitch: boolean;
  dnsProtection: boolean;
  dataTransferred: number;
  currentIp: string;
  errorMessage: string;

  // Actions
  connect: (server?: ProxyServer) => Promise<void>;
  disconnect: () => Promise<void>;
  setAutoConnect: (val: boolean) => void;
  setAutoConnectIncognito: (val: boolean) => void;
  setKillSwitch: (val: boolean) => void;
  setDnsProtection: (val: boolean) => void;
  addCustomServer: (server: Omit<ProxyServer, 'id' | 'isCustom'>) => void;
  removeCustomServer: (id: string) => void;
  addToWhitelist: (domain: string) => void;
  removeFromWhitelist: (domain: string) => void;
  testServer: (server: ProxyServer) => Promise<number>;
}

const BUILT_IN_SERVERS: ProxyServer[] = [
  { id: 'us1', name: 'United States', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'United States', countryCode: 'US' },
  { id: 'uk1', name: 'United Kingdom', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'United Kingdom', countryCode: 'GB' },
  { id: 'de1', name: 'Germany', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'Germany', countryCode: 'DE' },
  { id: 'nl1', name: 'Netherlands', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'Netherlands', countryCode: 'NL' },
  { id: 'jp1', name: 'Japan', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'Japan', countryCode: 'JP' },
  { id: 'sg1', name: 'Singapore', host: '0.0.0.0', port: 1080, protocol: 'socks5', country: 'Singapore', countryCode: 'SG' },
];

const FLAG_EMOJI: Record<string, string> = {
  US: '🇺🇸', GB: '🇬🇧', DE: '🇩🇪', NL: '🇳🇱', JP: '🇯🇵', SG: '🇸🇬',
  FR: '🇫🇷', CA: '🇨🇦', AU: '🇦🇺', BR: '🇧🇷', RU: '🇷🇺', IN: '🇮🇳',
};

export const getFlag = (code: string) => FLAG_EMOJI[code] || '🌐';

const loadSettings = () => {
  try {
    const data = localStorage.getItem('nova-vpn');
    return data ? JSON.parse(data) : null;
  } catch { return null; }
};

const saveSettings = (state: any) => {
  try {
    localStorage.setItem('nova-vpn', JSON.stringify({
      customServers: state.customServers,
      whitelist: state.whitelist,
      autoConnect: state.autoConnect,
      autoConnectIncognito: state.autoConnectIncognito,
      killSwitch: state.killSwitch,
      dnsProtection: state.dnsProtection,
    }));
  } catch {}
};

const saved = loadSettings();

export const useVpnStore = create<VpnState>((set, get) => ({
  enabled: false,
  status: 'disconnected',
  activeServer: null,
  servers: BUILT_IN_SERVERS,
  customServers: saved?.customServers ?? [],
  whitelist: saved?.whitelist ?? [],
  autoConnect: saved?.autoConnect ?? false,
  autoConnectIncognito: saved?.autoConnectIncognito ?? false,
  killSwitch: saved?.killSwitch ?? false,
  dnsProtection: saved?.dnsProtection ?? true,
  dataTransferred: 0,
  currentIp: '',
  errorMessage: '',

  connect: async (server) => {
    const target = server || get().servers[0];
    if (!target) return;

    set({ status: 'connecting', errorMessage: '' });

    try {
      if (window.electronAPI) {
        const proxyRule = target.protocol === 'socks5'
          ? `socks5://${target.host}:${target.port}`
          : `${target.protocol}://${target.host}:${target.port}`;

        await window.electronAPI.invoke('vpn:set-proxy', proxyRule);
      }

      // Try to get current IP
      try {
        const resp = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(5000) });
        const data = await resp.json();
        set({ currentIp: data.ip || '' });
      } catch {
        set({ currentIp: 'Unknown' });
      }

      set({ enabled: true, status: 'connected', activeServer: target });
    } catch (err: any) {
      set({ status: 'error', errorMessage: err.message || 'Connection failed' });
    }
  },

  disconnect: async () => {
    try {
      if (window.electronAPI) {
        await window.electronAPI.invoke('vpn:clear-proxy');
      }
    } catch {}
    set({ enabled: false, status: 'disconnected', activeServer: null, currentIp: '', dataTransferred: 0 });
  },

  setAutoConnect: (val) => { set({ autoConnect: val }); saveSettings(get()); },
  setAutoConnectIncognito: (val) => { set({ autoConnectIncognito: val }); saveSettings(get()); },
  setKillSwitch: (val) => { set({ killSwitch: val }); saveSettings(get()); },
  setDnsProtection: (val) => { set({ dnsProtection: val }); saveSettings(get()); },

  addCustomServer: (server) => {
    const id = Math.random().toString(36).substr(2, 8);
    const newServer: ProxyServer = { ...server, id, isCustom: true };
    const servers = [...get().customServers, newServer];
    set({ customServers: servers });
    saveSettings({ ...get(), customServers: servers });
  },

  removeCustomServer: (id) => {
    const servers = get().customServers.filter(s => s.id !== id);
    set({ customServers: servers });
    saveSettings({ ...get(), customServers: servers });
  },

  addToWhitelist: (domain) => {
    const wl = [...new Set([...get().whitelist, domain])];
    set({ whitelist: wl });
    saveSettings({ ...get(), whitelist: wl });
  },

  removeFromWhitelist: (domain) => {
    const wl = get().whitelist.filter(d => d !== domain);
    set({ whitelist: wl });
    saveSettings({ ...get(), whitelist: wl });
  },

  testServer: async (server) => {
    const start = Date.now();
    try {
      await fetch(`${server.protocol}://${server.host}:${server.port}`, {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      });
      return Date.now() - start;
    } catch {
      return -1;
    }
  },
}));
