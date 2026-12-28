import aksClient from '../aks/aksClient.js';
import { fetchAllKeywords, fetchPreferencesBulk } from '../aks/ahsServerClient.js';
import { mapAksSubjectWithPreference } from '../aks/animeMapper.js';
import keywordHelper from '../../lib/helpers/keywordHelper.js';
import {
  appendZeroPadding,
  folderExists,
  generateKeyFromString,
  getEpisodeNumberFromFileName,
  isValidPath,
  listVideoFiles,
} from './fileHelper.js';

const REQUIRED_PATH_KEYS = [
  'sourcePath',
  'remotePath',
  'storagePath',
  'archivePath',
  'storageNSFWPath',
  'remoteIncomingPath',
  'remoteTempPath',
  'archiveTempPath',
];

function getDefaultAhsBaseUrl() {
  return (process.env.AHS_API_BASE_URL || process.env.API_ENDPOINT || 'http://localhost:3008').replace(/\/+$/, '');
}

async function defaultFetchKeywords(ahsBaseUrl, authHeaders = {}) {
  return fetchAllKeywords({ ahsBaseUrl, authHeaders });
}

async function defaultFetchBulkAnime(ahsBaseUrl, animeIds, { bearerToken, authHeaders = {} } = {}) {
  const uniqueIds = [...new Set(animeIds.map((id) => String(id || '').trim()).filter(Boolean))];
  if (uniqueIds.length === 0) return [];

  const [batchResp, prefsById] = await Promise.all([
    aksClient.batchSubjects(uniqueIds, { include: ['episodes', 'work'], refresh: 'snapshot', bearerToken }),
    fetchPreferencesBulk(uniqueIds, { ahsBaseUrl, authHeaders }).catch((err) => {
      console.warn('Scan failed to fetch AHS preferences, continuing with defaults:', err.message);
      return new Map();
    }),
  ]);
  const items = batchResp?.data?.items || {};
  return Object.entries(items)
    .map(([canonicalId, subject]) => mapAksSubjectWithPreference(subject, prefsById.get(canonicalId) || null))
    .filter(Boolean);
}

function buildPreferredFileNamePrefix(anime) {
  if (anime.fullFileName) return anime.fullFileName;
  const prefix = anime.preferredFileName || anime.tmdbOriginalName || anime.englishName || anime.originalName || 'Unknown';
  const seasonId = Number(anime.tmdbSeasonId);
  const seasonStr = Number.isFinite(seasonId)
    ? String(seasonId).padStart(2, '0')
    : String(anime.tmdbSeasonId || '01');
  const year = anime.tmdbStartYear
    || (anime.date ? new Date(anime.date).getFullYear() : '');
  return year && Number.isFinite(Number(year))
    ? `${prefix} (${year}) S${seasonStr}E`
    : `${prefix} S${seasonStr}E`;
}

function resolveEpisodeId(episodes, tmdbEpNum, tmdbEpisodeOffset = 0) {
  if (!Array.isArray(episodes) || episodes.length === 0 || tmdbEpNum === null) return null;
  const targetSort = Number(tmdbEpNum) + Number(tmdbEpisodeOffset || 0);
  const found = episodes.find((ep) => Number(ep.type) === 0 && Number(ep.sort) === targetSort)
    || episodes.find((ep) => Number(ep.type) === 0 && Number(ep.epNumber) === Number(tmdbEpNum))
    || null;
  return found?.id ? String(found.id) : null;
}

async function resolveTargetDir(basePath, preferredFolderPath, { fullPath = false, deepCheck = true } = {}) {
  const cleanBase = String(basePath || '').replace(/\/+$/, '');
  const segments = String(preferredFolderPath || '').split('/').filter(Boolean);

  if (fullPath) {
    return segments.length > 0 ? `${cleanBase}/${segments.join('/')}` : cleanBase;
  }
  if (segments.length < 1) {
    return null;
  }
  if (segments.length < 2) {
    return `${cleanBase}/${segments.join('/')}`;
  }

  const withSeriesAndSeason = `${cleanBase}/${segments.join('/')}`;
  const withSeason = `${cleanBase}/${segments.slice(1).join('/')}`;

  if (deepCheck) {
    if (await folderExists(withSeason)) {
      return withSeason;
    }
    if (await folderExists(withSeriesAndSeason)) {
      return withSeriesAndSeason;
    }
  }
  return withSeason;
}

async function buildTask({ fileId, type, sourceDir, destinationDir, sourceName, destinationName }) {
  const sourcePath = sourceDir && sourceName ? `${sourceDir}/${sourceName}` : '';
  const destinationPath = destinationDir && destinationName ? `${destinationDir}/${destinationName}` : '';
  const initialized = Boolean(fileId && type && sourceDir && destinationDir && sourceName && destinationName);
  const pathExist = destinationDir ? await folderExists(destinationDir) : false;

  let command;
  if (type === 'storage') {
    command = `ditto '${sourcePath}' '${destinationPath}'`;
  } else if (type === 'archive' || type === 'remote') {
    command = `mv '${sourcePath}' '${destinationPath}'`;
  }

  return {
    id: `${fileId}-newanime-${type}`,
    type,
    initialized,
    pathExist,
    sourcePath,
    destinationPath,
    command,
  };
}

export async function scanDownloadFolder(rawPathConfig = {}, options = {}) {
  const pathConfig = {};
  for (const key of REQUIRED_PATH_KEYS) {
    const value = String(rawPathConfig[key] || '').trim();
    if (!value) {
      const err = new Error(`Path ${key} is required`);
      err.status = 400;
      throw err;
    }
    if (!isValidPath(value)) {
      const err = new Error(`Invalid path ${key}: ${value}`);
      err.status = 400;
      throw err;
    }
    pathConfig[key] = value;
  }

  const ahsBaseUrl = (options.ahsBaseUrl || getDefaultAhsBaseUrl()).replace(/\/+$/, '');
  const ahsAuthHeaders = options.ahsAuthHeaders || {};
  const bearerToken = options.bearerToken;
  const fetchKeywords = options.fetchKeywords || (() => defaultFetchKeywords(ahsBaseUrl, ahsAuthHeaders));
  const fetchBulkAnime = options.fetchBulkAnime || ((ids) => defaultFetchBulkAnime(ahsBaseUrl, ids, { bearerToken, authHeaders: ahsAuthHeaders }));

  const [videoFiles, rawKeywords, pathExist] = await Promise.all([
    listVideoFiles(pathConfig.sourcePath),
    fetchKeywords(),
    Promise.all(
      REQUIRED_PATH_KEYS.map(async (pathId) => ({
        pathId,
        path: pathConfig[pathId],
        exist: await folderExists(pathConfig[pathId]),
      }))
    ),
  ]);

  const sortedKeywords = [...rawKeywords]
    .filter((doc) => doc && doc.keyword && doc.animeId)
    .sort((a, b) => String(b.keyword).length - String(a.keyword).length);

  const matchedEntries = [];
  const matchedAnimeIds = new Set();

  for (const file of videoFiles) {
    const match = sortedKeywords.find((doc) => file.name.includes(doc.keyword));
    if (!match) continue;
    const animeId = String(match.animeId);
    matchedAnimeIds.add(animeId);
    matchedEntries.push({
      file,
      fileId: generateKeyFromString(file.name),
      animeId,
      offset: Number(match.offset) || 0,
      isPreferred: Boolean(match.isPreferred),
    });
  }

  const animeList = matchedAnimeIds.size > 0
    ? await fetchBulkAnime([...matchedAnimeIds])
    : [];
  const animeById = new Map(
    animeList
      .filter((item) => item && (item.aksSubjectId || item.id))
      .map((item) => [String(item.aksSubjectId || item.id), item])
  );

  const files = [];
  for (const entry of matchedEntries) {
    const anime = animeById.get(entry.animeId);
    if (!anime) continue;

    const { file, fileId, offset, isPreferred } = entry;
    const episodeNumber = getEpisodeNumberFromFileName(file.name);
    const tmdbEpNum = episodeNumber === null ? 0 : Number(episodeNumber) + offset;
    const seasonId = Number(anime.tmdbSeasonId);
    const seasonPad = appendZeroPadding(Number.isFinite(seasonId) ? seasonId : 1, 2);
    const epPad = appendZeroPadding(tmdbEpNum, 2);

    const preferredFileName = `${buildPreferredFileNamePrefix(anime)}${epPad}${file.extension}`;
    const preferredFolderPath = anime.preferredFolderPath || '';
    const displayName = `${keywordHelper.getKeywordFromName(anime.displayName || anime.originalName || '')} S${seasonPad}E${epPad}`;
    const episodeId = resolveEpisodeId(anime.episodes, tmdbEpNum, anime.tmdbEpisodeOffset);

    const originalDir = file.fullPath.split('/').slice(0, -1).join('/');
    const storageBase = anime.nsfwFolder ? pathConfig.storageNSFWPath : pathConfig.storagePath;
    const storageDest = await resolveTargetDir(storageBase, preferredFolderPath, {
      fullPath: true,
      deepCheck: false,
    });
    const archiveDest = isPreferred
      ? await resolveTargetDir(pathConfig.archivePath, preferredFolderPath, {
          fullPath: false,
          deepCheck: true,
        })
      : pathConfig.archiveTempPath;
    const remoteDest = isPreferred
      ? await resolveTargetDir(pathConfig.remotePath, preferredFolderPath, {
          fullPath: false,
          deepCheck: false,
        })
      : pathConfig.remoteTempPath;

    const tasks = await Promise.all([
      buildTask({
        fileId,
        type: 'storage',
        sourceDir: originalDir,
        destinationDir: storageDest,
        sourceName: file.name,
        destinationName: preferredFileName,
      }),
      buildTask({
        fileId,
        type: 'archive',
        sourceDir: originalDir,
        destinationDir: archiveDest,
        sourceName: file.name,
        destinationName: preferredFileName,
      }),
      buildTask({
        fileId,
        type: 'remote',
        sourceDir: pathConfig.remoteIncomingPath,
        destinationDir: remoteDest,
        sourceName: file.name,
        destinationName: preferredFileName,
      }),
    ]);

    files.push({
      id: fileId,
      name: file.name,
      displayName,
      fullPath: file.fullPath,
      extension: file.extension,
      size: file.size,
      modifiedAt: file.modifiedAt,
      episodeNumber,
      offset,
      animeId: entry.animeId,
      isPreferred,
      preferredFileName,
      preferredFolderPath,
      episodeId,
      tasks,
      commands: tasks.map((task) => task.command),
    });
  }

  return { pathExist, files };
}
