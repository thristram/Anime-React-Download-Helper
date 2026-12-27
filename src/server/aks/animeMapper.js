const EPISODE_TYPE_TO_NUMERIC = {
  MAIN: 0,
  SP: 1,
  OP: 2,
  ED: 3,
  PV: 4,
  MAD: 5,
  OTHER: 6,
};

export function episodeTypeToNumeric(epType) {
  return EPISODE_TYPE_TO_NUMERIC[String(epType || 'OTHER').toUpperCase()] ?? 6;
}

export function formatDurationSeconds(durationSec) {
  if (durationSec === null || durationSec === undefined || Number.isNaN(Number(durationSec))) {
    return '';
  }
  const total = Math.max(0, Math.floor(Number(durationSec)));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function mapAksEpisode(episode) {
  const id = String(episode.id);
  const episodeType = episode.episodeType || 'MAIN';
  const type = typeof episode.type === 'number' ? episode.type : episodeTypeToNumeric(episodeType);
  const rawDuration = episode.durationSec ?? episode.duration ?? null;
  let duration = '';
  let durationSec = null;
  if (typeof rawDuration === 'number' && Number.isFinite(rawDuration)) {
    durationSec = rawDuration;
    duration = formatDurationSeconds(rawDuration);
  } else if (typeof rawDuration === 'string') {
    duration = rawDuration;
  }
  const sort = Number(episode.sort ?? 0);
  const epNumber = episode.epNumber ?? null;
  return {
    id,
    subjectId: episode.subjectId || null,
    episodeType,
    type,
    name: episode.names?.original ?? episode.name ?? '',
    localizedName: episode.names?.zh ?? episode.localizedName ?? episode.name_cn ?? '',
    description: episode.description || '',
    airdate: episode.airDate ? new Date(episode.airDate).toISOString() : (episode.airdate ? new Date(episode.airdate).toISOString() : null),
    durationSec,
    duration,
    sort,
    epNumber,
    episodeNumber: epNumber != null ? `EP${epNumber}` : (sort > 0 ? `EP${sort}` : `EP${id}`),
    externalRefs: Array.isArray(episode.externalRefs) ? episode.externalRefs : [],
  };
}

function resolveImageUrl(images, externalRefs) {
  if (typeof images === 'string' && images) return images;
  if (images && typeof images === 'object') {
    const url = images.large || images.medium || images.small;
    if (url) return url;
  }
  const bgmRef = (externalRefs || []).find(
    (ref) => ref && ref.provider === 'bangumi' && ref.entityType === 'subject' && ref.externalId
  );
  if (bgmRef) {
    return `https://api.bgm.tv/v0/subjects/${encodeURIComponent(String(bgmRef.externalId))}/image?type=medium`;
  }
  return null;
}

function formatAirDate(dateObj) {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function buildFullFileName({ preferredFileName, tmdbOriginalName, englishName, originalName, tmdbSeasonId, tmdbStartYear, dateObj }) {
  const prefix = preferredFileName || tmdbOriginalName || englishName || originalName || '';
  const seasonNum = Number(tmdbSeasonId);
  const seasonStr = Number.isFinite(seasonNum)
    ? String(seasonNum).padStart(2, '0')
    : String(tmdbSeasonId || '01');
  const year = tmdbStartYear || (dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj.getFullYear() : '');
  return year ? `${prefix} (${year}) S${seasonStr}E` : `${prefix} S${seasonStr}E`;
}

export function mapAksSubjectWithPreference(aksSubject, preference = null) {
  if (!aksSubject || !aksSubject.id) return null;

  const originalName = aksSubject.names?.original || '';
  const localizedName = aksSubject.names?.zh || '';
  const englishName = aksSubject.names?.en || '';
  const nameAlias = Array.isArray(aksSubject.names?.aliases) ? aksSubject.names.aliases : [];
  const displayName = localizedName || englishName || originalName || 'Unknown';

  const airDateIso = aksSubject.airDate || '';
  const dateObj = airDateIso ? new Date(airDateIso) : null;
  const externalRefs = Array.isArray(aksSubject.externalRefs) ? aksSubject.externalRefs : [];

  const externalLinks = {
    bangumi: null,
    tmdb: null,
    mikanani: null,
    mal: null,
    anilist: null,
  };
  let tmdbId = '';
  let tmdbSeasonId = 1;
  let tmdbEpisodeOffset = 0;
  let tmdbStartYear = 0;
  let tmdbOriginalName = '';
  let mikananiId = '';

  for (const ref of externalRefs) {
    if (!ref || !ref.provider) continue;
    if (ref.provider in externalLinks && ref.url) {
      externalLinks[ref.provider] = ref.url;
    }
    if (ref.provider === 'tmdb') {
      tmdbId = ref.externalId || '';
      tmdbSeasonId = ref.seasonNumber ?? tmdbSeasonId ?? 1;
      tmdbEpisodeOffset = ref.episodeOffset ?? tmdbEpisodeOffset ?? 0;
      if (ref.meta?.originalName) tmdbOriginalName = ref.meta.originalName;
      if (ref.meta?.startYear) tmdbStartYear = ref.meta.startYear;
    }
    if (ref.provider === 'mikanani') {
      mikananiId = ref.externalId || '';
    }
  }

  const preferredFileName = preference?.preferredFileName || '';
  const preferredFolderPath = preference?.preferredFolderPath || '';
  const nsfwFolder = Boolean(preference?.nsfwFolder);
  const preferredSubtitle = preference?.preferredSubtitle || '';

  const episodes = Array.isArray(aksSubject.episodes)
    ? aksSubject.episodes.map(mapAksEpisode).filter((ep) => [0, 1, 2, 3, 4, 5, 6].includes(ep.type))
    : [];

  return {
    id: aksSubject.id,
    aksSubjectId: aksSubject.id,
    workId: aksSubject.workId || null,
    mediaType: aksSubject.mediaType || 'ANIME',
    format: aksSubject.format || 'OTHER',
    originalName,
    localizedName,
    englishName,
    displayName,
    nameAlias,
    airDate: formatAirDate(dateObj),
    airDateIso,
    date: dateObj && !Number.isNaN(dateObj.getTime()) ? dateObj.toISOString() : null,
    duration: aksSubject.duration || '',
    officialWebsite: aksSubject.officialWebsite || '',
    totalEpisodes: Number(aksSubject.totalEpisodes || 0),
    score: Number(aksSubject.score || 0),
    rank: aksSubject.rank ?? null,
    nsfw: Boolean(aksSubject.nsfw),
    summary: aksSubject.summary || '',
    tags: Array.isArray(aksSubject.tags) ? aksSubject.tags : [],
    images: resolveImageUrl(aksSubject.images, externalRefs),
    imageSet: aksSubject.images || null,
    externalRefs,
    externalLinks,
    episodes,
    tmdbId,
    tmdbStartYear,
    tmdbEpisodeOffset,
    tmdbSeasonId,
    tmdbOriginalName,
    mikananiId,
    preferredFileName,
    preferredFolderPath,
    nsfwFolder,
    preferredSubtitle,
    subtitle: preferredSubtitle,
    fullFileName: buildFullFileName({
      preferredFileName,
      tmdbOriginalName,
      englishName,
      originalName,
      tmdbSeasonId,
      tmdbStartYear,
      dateObj,
    }),
  };
}
