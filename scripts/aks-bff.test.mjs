import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAksClient } from '../src/server/aks/aksClient.js';
import { mapAksSubjectWithPreference } from '../src/server/aks/animeMapper.js';

test('aksClient.batchSubjects chunks requests by 200 and merges redirects/missing', async () => {
  const calls = [];
  const mockHttp = {
    create() {
      return {
        async post(url, body) {
          calls.push({ url, count: body.ids.length, refresh: body.refresh });
          const items = {};
          for (const id of body.ids) {
            if (id === 'aks_subj_missing') continue;
            items[id] = { id, names: { original: id } };
          }
          return {
            data: {
              meta: { knowledgeVersion: '2026-12-27' },
              data: {
                items,
                missing: body.ids.includes('aks_subj_missing') ? ['aks_subj_missing'] : [],
                redirects: body.ids.includes('aks_subj_0') ? { aks_subj_old: 'aks_subj_0' } : {},
              },
            },
          };
        },
      };
    },
  };

  const client = createAksClient({ baseUrl: 'http://aks.test:4320', token: 'secret', http: mockHttp });
  const ids = Array.from({ length: 294 }, (_, i) => `aks_subj_${i}`);
  ids.push('aks_subj_missing');
  ids.push('aks_subj_0'); // duplicate should be deduped

  const resp = await client.batchSubjects(ids);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].count, 200);
  assert.equal(calls[1].count, 95);
  assert.equal(calls[0].refresh, 'snapshot');
  assert.equal(Object.keys(resp.data.items).length, 294);
  assert.deepEqual(resp.data.missing, ['aks_subj_missing']);
  assert.deepEqual(resp.data.redirects, { aks_subj_old: 'aks_subj_0' });
});

test('mapAksSubjectWithPreference merges Bangumi image fallback, externalRefs, and preferredSubtitle', () => {
  const mapped = mapAksSubjectWithPreference(
    {
      id: 'aks_subj_123',
      workId: 'aks_work_456',
      mediaType: 'ANIME',
      format: 'TV',
      names: { original: '葬送のフリーレン', zh: '葬送的芙莉莲', en: "Frieren: Beyond Journey's End", aliases: [] },
      airDate: '2023-09-29',
      totalEpisodes: 28,
      score: 8.6,
      images: null,
      externalRefs: [
        { provider: 'bangumi', entityType: 'subject', externalId: '400602', url: 'https://bgm.tv/subject/400602' },
        { provider: 'tmdb', entityType: 'tv', externalId: '209867', url: 'https://www.themoviedb.org/tv/209867', seasonNumber: 1, episodeOffset: 0, meta: { originalName: 'Frieren', startYear: 2023 } },
        { provider: 'mikanani', entityType: 'bangumi', externalId: '3143', url: 'https://mikanani.me/Home/Bangumi/3143' },
      ],
      episodes: [
        { id: 'aks_ep_1', episodeType: 'MAIN', sort: 1, epNumber: 1, names: { original: '冒険の終わり', zh: '冒险的终点' }, durationSec: 1440 },
      ],
    },
    {
      aksSubjectId: 'aks_subj_123',
      preferredFileName: 'Frieren',
      preferredFolderPath: '/anime/frieren/s1',
      nsfwFolder: false,
      preferredSubtitle: 'LoliHouse',
    }
  );

  assert.equal(mapped.images, 'https://api.bgm.tv/v0/subjects/400602/image?type=medium');
  assert.equal(mapped.tmdbId, '209867');
  assert.equal(mapped.mikananiId, '3143');
  assert.equal(mapped.preferredSubtitle, 'LoliHouse');
  assert.equal(mapped.subtitle, 'LoliHouse');
  assert.equal(mapped.preferredFolderPath, '/anime/frieren/s1');
  assert.equal(mapped.fullFileName, 'Frieren (2023) S01E');
  assert.equal(mapped.episodes[0].type, 0);
  assert.equal(mapped.episodes[0].duration, '24:00');
});
