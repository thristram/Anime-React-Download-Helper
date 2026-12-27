import axios from 'axios';

export function getAhsBaseUrl() {
  return (process.env.AHS_API_BASE_URL || process.env.API_ENDPOINT || 'http://localhost:3008').replace(/\/+$/, '');
}

export async function fetchPreferencesBulk(ids, { ahsBaseUrl, timeout = 15000 } = {}) {
  const uniqueIds = [...new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean))];
  if (uniqueIds.length === 0) return new Map();

  const base = (ahsBaseUrl || getAhsBaseUrl()).replace(/\/+$/, '');
  const response = await axios.post(
    `${base}/api/anime/preferences/bulk`,
    { ids: uniqueIds },
    { timeout }
  );
  const rows = response.data?.success && Array.isArray(response.data.data) ? response.data.data : [];
  return new Map(rows.map((doc) => [String(doc.aksSubjectId), doc]));
}

export async function fetchPreference(id, { ahsBaseUrl, timeout = 15000 } = {}) {
  const base = (ahsBaseUrl || getAhsBaseUrl()).replace(/\/+$/, '');
  const response = await axios.get(
    `${base}/api/anime/${encodeURIComponent(String(id))}/preferences`,
    { timeout }
  );
  return response.data?.success ? response.data.data : null;
}

export async function fetchAllKeywords({ ahsBaseUrl, timeout = 15000 } = {}) {
  const base = (ahsBaseUrl || getAhsBaseUrl()).replace(/\/+$/, '');
  const response = await axios.get(`${base}/api/anime/keywords`, { timeout });
  return response.data?.success && Array.isArray(response.data.data) ? response.data.data : [];
}
