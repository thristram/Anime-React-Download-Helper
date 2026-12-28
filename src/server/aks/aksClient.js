import axios from 'axios';

const DEFAULT_BATCH_SIZE = 200;

export function getAksConfig() {
  const baseUrl = (process.env.AKS_BASE_URL || 'http://192.168.1.253:4320').replace(/\/+$/, '');
  const token = (process.env.AKS_AUTH_TOKEN || '').trim();
  return { baseUrl, token };
}

export function createAksClient({ baseUrl, token, timeout = 30000, http = axios } = {}) {
  const resolved = getAksConfig();
  const root = (baseUrl || resolved.baseUrl).replace(/\/+$/, '');
  const defaultToken = token !== undefined ? String(token).trim() : resolved.token;

  const client = http.create
    ? http.create({ baseURL: root, headers: { 'Content-Type': 'application/json' }, timeout })
    : http;

  function reqConfig(bearerToken) {
    const activeToken = String(bearerToken || defaultToken || '').trim();
    if (!activeToken) return undefined;
    return { headers: { Authorization: `Bearer ${activeToken}` } };
  }

  return {
    baseUrl: root,

    async searchSubjects(query, { limit = 15, fallback = 'live', bearerToken } = {}) {
      const resp = await client.post(
        '/v1/search',
        {
          query,
          entityTypes: ['SUBJECT'],
          mediaTypes: ['ANIME'],
          fallback,
          limit,
        },
        reqConfig(bearerToken)
      );
      return resp.data;
    },

    async batchSubjects(ids, { include = ['episodes', 'work'], refresh, chunkSize = DEFAULT_BATCH_SIZE, bearerToken } = {}) {
      const uniqueIds = [...new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean))];
      if (uniqueIds.length === 0) {
        return {
          meta: null,
          data: { items: {}, missing: [], redirects: {} },
        };
      }

      const effectiveRefresh = refresh ?? (uniqueIds.length > 1 ? 'snapshot' : 'auto');
      const items = {};
      const missingSet = new Set();
      const redirects = {};
      let lastMeta = null;

      for (let i = 0; i < uniqueIds.length; i += chunkSize) {
        const chunk = uniqueIds.slice(i, i + chunkSize);
        const resp = await client.post(
          '/v1/subjects/batch',
          {
            ids: chunk,
            include,
            refresh: effectiveRefresh,
          },
          reqConfig(bearerToken)
        );
        lastMeta = resp.data?.meta || lastMeta;
        const payload = resp.data?.data || {};
        if (payload.items && typeof payload.items === 'object') {
          Object.assign(items, payload.items);
        }
        if (Array.isArray(payload.missing)) {
          for (const m of payload.missing) missingSet.add(m);
        }
        if (payload.redirects && typeof payload.redirects === 'object') {
          Object.assign(redirects, payload.redirects);
        }
      }

      return {
        meta: lastMeta,
        data: {
          items,
          missing: [...missingSet],
          redirects,
        },
      };
    },

    async getSubject(id, { include = ['episodes', 'work'], refresh = 'auto', bearerToken } = {}) {
      const params = {};
      if (Array.isArray(include) && include.length > 0) params.include = include.join(',');
      if (refresh) params.refresh = refresh;
      const resp = await client.get(`/v1/subjects/${encodeURIComponent(String(id))}`, {
        params,
        ...(reqConfig(bearerToken) || {}),
      });
      return resp.data;
    },

    async getEpisodes(id, { types = [], refresh = 'auto', bearerToken } = {}) {
      const params = {};
      if (Array.isArray(types) && types.length > 0) params.types = types.join(',');
      if (refresh) params.refresh = refresh;
      const resp = await client.get(`/v1/subjects/${encodeURIComponent(String(id))}/episodes`, {
        params,
        ...(reqConfig(bearerToken) || {}),
      });
      return resp.data;
    },

    async upsertMapping(id, mapping, { bearerToken } = {}) {
      const resp = await client.put(
        `/v1/subjects/${encodeURIComponent(String(id))}/mappings`,
        mapping,
        reqConfig(bearerToken)
      );
      return resp.data;
    },

    async syncSubject(id, options = {}, { bearerToken } = {}) {
      const resp = await client.post(
        `/v1/subjects/${encodeURIComponent(String(id))}/sync`,
        options,
        reqConfig(bearerToken)
      );
      return resp.data;
    },
  };
}

const aksClient = createAksClient();
export default aksClient;
