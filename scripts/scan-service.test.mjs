import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { scanDownloadFolder } from '../src/server/downloads/scanService.js';

test('scanDownloadFolder matches longest keyword, routes NSFW/temp, and emits AnimeDownloadFile-compatible DTOs', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dh-scan-test-'));
  try {
    const dirs = {
      sourcePath: path.join(root, 'incoming'),
      storagePath: path.join(root, 'storage'),
      storageNSFWPath: path.join(root, 'storage-nsfw'),
      archivePath: path.join(root, 'archive'),
      archiveTempPath: path.join(root, 'archive-temp'),
      remotePath: path.join(root, 'remote'),
      remoteIncomingPath: path.join(root, 'remote-incoming'),
      remoteTempPath: path.join(root, 'remote-temp'),
    };
    await Promise.all(Object.values(dirs).map((d) => fs.mkdir(d, { recursive: true })));
    await fs.mkdir(path.join(dirs.storagePath, 'Slime', 'Slime S4'), { recursive: true });
    await fs.mkdir(path.join(dirs.archivePath, 'Slime S4'), { recursive: true });
    await fs.mkdir(path.join(dirs.remotePath, 'Slime S4'), { recursive: true });
    await fs.mkdir(path.join(dirs.storageNSFWPath, 'Secret S1'), { recursive: true });

    const videoA = '[SubGroup] Tensei Shitara Slime S4 - 03 [1080p].mkv';
    const videoB = '[Other] Secret Show [02][1080p].mp4';
    await fs.writeFile(path.join(dirs.sourcePath, videoA), 'video-a');
    await fs.writeFile(path.join(dirs.sourcePath, videoB), 'video-b');
    await fs.writeFile(path.join(dirs.sourcePath, 'readme.txt'), 'ignore-me');

    const result = await scanDownloadFolder(dirs, {
      fetchKeywords: async () => [
        { keyword: 'Slime', animeId: 'aks_subj_wrong_short', offset: 0, isPreferred: false },
        { keyword: 'Tensei Shitara Slime S4', animeId: 'aks_subj_slime4', offset: 1, isPreferred: true },
        { keyword: 'Secret Show', animeId: 'aks_subj_secret', offset: 0, isPreferred: false },
      ],
      fetchBulkAnime: async (ids) => {
        assert.deepEqual([...ids].sort(), ['aks_subj_secret', 'aks_subj_slime4']);
        return [
          {
            id: 'aks_subj_slime4',
            aksSubjectId: 'aks_subj_slime4',
            displayName: '关于我转生变成史莱姆这档事 第四季',
            originalName: 'Tensei Shitara Slime Datta Ken S4',
            fullFileName: 'Tensei Shitara Slime Datta Ken (2026) S04E',
            preferredFolderPath: '/Slime/Slime S4',
            nsfwFolder: false,
            tmdbSeasonId: 4,
            tmdbEpisodeOffset: 72,
            episodes: [
              { id: 'aks_ep_76', type: 0, sort: 76, epNumber: 4 },
            ],
          },
          {
            id: 'aks_subj_secret',
            aksSubjectId: 'aks_subj_secret',
            displayName: 'Secret Show',
            originalName: 'Secret Show',
            fullFileName: 'Secret Show (2026) S01E',
            preferredFolderPath: '/Secret S1',
            nsfwFolder: true,
            tmdbSeasonId: 1,
            tmdbEpisodeOffset: 0,
            episodes: [
              { id: 'aks_ep_2', type: 0, sort: 2, epNumber: 2 },
            ],
          },
        ];
      },
    });

    assert.equal(result.pathExist.length, 8);
    assert.ok(result.pathExist.every((p) => p.exist === true));
    assert.equal(result.files.length, 2);

    const byAnime = new Map(result.files.map((f) => [f.animeId, f]));

    // Slime S4: longest keyword won, offset applied (3 + 1 = 4), sort 76 resolved (4 + 72), deepCheck matched Slime S4
    const slime = byAnime.get('aks_subj_slime4');
    assert.equal(slime.episodeNumber, 3);
    assert.equal(slime.offset, 1);
    assert.equal(slime.episodeId, 'aks_ep_76');
    assert.equal(slime.preferredFileName, 'Tensei Shitara Slime Datta Ken (2026) S04E04.mkv');
    assert.equal(slime.tasks.length, 3);
    assert.ok(slime.tasks[0].command.startsWith('ditto '));
    assert.ok(slime.tasks[1].destinationPath.includes('/archive/Slime S4/'));
    assert.ok(slime.tasks.every((t) => t.initialized && t.pathExist));

    // Secret Show: NSFW storage + non-preferred routed to temp folders
    const secret = byAnime.get('aks_subj_secret');
    assert.equal(secret.episodeId, 'aks_ep_2');
    assert.ok(secret.tasks[0].destinationPath.includes('/storage-nsfw/Secret S1/'));
    assert.ok(secret.tasks[1].destinationPath.includes('/archive-temp/'));
    assert.ok(secret.tasks[2].destinationPath.includes('/remote-temp/'));

    // Verify exact DTO keys consumed by AnimeDownloadFile.initFromRemoteData()
    for (const key of [
      'id', 'name', 'displayName', 'fullPath', 'extension', 'size', 'modifiedAt',
      'episodeNumber', 'animeId', 'isPreferred', 'preferredFileName',
      'preferredFolderPath', 'offset', 'tasks', 'episodeId', 'commands',
    ]) {
      assert.ok(key in slime, `Missing DTO field: ${key}`);
    }
    assert.ok(slime.tasks.every((t) => t.initialized && t.pathExist));
    assert.equal(slime.animeId, 'aks_subj_slime4');
    assert.equal(slime.episodeId, 'aks_ep_76');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
