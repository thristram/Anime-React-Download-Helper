import fs from 'node:fs/promises';
import path from 'node:path';

export const VIDEO_EXTENSIONS = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.flv', '.webm'];

export function isValidPath(pathStr) {
  if (!pathStr || typeof pathStr !== 'string') return false;
  if (pathStr.includes('\0')) return false;
  if (/^[a-zA-Z]:[\\/]/.test(pathStr)) return false;
  if (pathStr.includes('\\')) return false;

  const normalized = path.posix.normalize(pathStr.trim());
  if (!normalized || normalized === '.') return false;

  const segments = normalized.split('/');
  for (const segment of segments) {
    if (segment.length > 255) return false;
  }

  return true;
}

export async function folderExists(dirPath) {
  if (!dirPath || typeof dirPath !== 'string') return false;
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return false;
    console.error(`folderExists: cannot stat ${dirPath}`, error.message);
    return false;
  }
}

export function appendZeroPadding(number, padding) {
  return String(number).padStart(padding, '0');
}

export function parseChineseNumber(str) {
  if (str === undefined || str === null) return null;
  const s = String(str).trim();
  if (!s) return null;

  if (/^\d+$/.test(s)) return parseInt(s, 10);

  const digitMap = {
    零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3,
    四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
  };

  let total = 0;
  let section = 0;
  let current = 0;
  let matched = false;

  for (const ch of s) {
    if (digitMap[ch] !== undefined) {
      current = digitMap[ch];
      matched = true;
    } else if (ch === '十') {
      section += (current || 1) * 10;
      current = 0;
      matched = true;
    } else if (ch === '百') {
      section += (current || 1) * 100;
      current = 0;
      matched = true;
    } else if (ch === '千') {
      section += (current || 1) * 1000;
      current = 0;
      matched = true;
    } else {
      return null;
    }
  }

  total += section + current;
  return matched ? total : null;
}

export function getEpisodeNumberFromFileName(filename) {
  if (!filename || typeof filename !== 'string') return null;

  const name = filename.replace(/\.[^.]+$/, '');

  // 1. SxxEyy (e.g. S01E07)
  let match = name.match(/[Ss]\d{1,2}[Ee](\d{1,3})/);
  if (match) return parseInt(match[1], 10);

  // 2. 第NN集 / 第NN话 / 第NN話 (supports Arabic digits and Chinese numerals)
  match = name.match(/第\s*([零〇一二三四五六七八九十百千两\d]+)\s*[集话話回]/);
  if (match) {
    const n = parseChineseNumber(match[1]);
    if (n !== null) return n;
  }

  // 3. Bracketed number like [05] / [05v2] / 【05】
  match = name.match(/[\[【]\s*(\d{1,3})(?:v\d+)?\s*[\]】]/);
  if (match) return parseInt(match[1], 10);

  // 4. Star/separator wrapped: ★06★
  match = name.match(/[★☆・‧]\s*(\d{1,3})(?:v\d+)?\s*[★☆・‧]/);
  if (match) return parseInt(match[1], 10);

  // 5. Dash separated: " - 09" / " - 09v2"
  match = name.match(/[-–—]\s*(\d{1,3})(?:v\d+)?(?=[\s\[\(【]|$)/);
  if (match) return parseInt(match[1], 10);

  // 6. EP / E / Ep prefix: EP07 / E07
  match = name.match(/\b(?:EP|Ep|ep|E)\s*(\d{1,3})\b/);
  if (match) return parseInt(match[1], 10);

  // 7. Trailing episode number (e.g. "标题 05", "标题 R 05")
  match = name.match(/[\s_\-](\d{1,3})(?:v\d+)?$/);
  if (match) return parseInt(match[1], 10);

  return null;
}

/**
 * Deterministic 64-bit FNV-1a key matching AnimeHostService uniqueIdHelper.generateKeyFromString.
 */
export function generateKeyFromString(str) {
  if (str === undefined || str === null) return 'k_0';
  const input = String(str);

  const FNV_OFFSET = 0xcbf29ce484222325n;
  const FNV_PRIME = 0x100000001b3n;
  const MASK_64 = 0xffffffffffffffffn;

  const bytes = new TextEncoder().encode(input);
  let hash = FNV_OFFSET;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= BigInt(bytes[i]);
    hash = (hash * FNV_PRIME) & MASK_64;
  }

  return `k_${hash.toString(36)}`;
}

export async function listVideoFiles(dirPath, { recursive = true } = {}) {
  if (!dirPath) {
    throw new Error('listVideoFiles: sourcePath is not set');
  }

  const videoExts = new Set(VIDEO_EXTENSIONS.map((ext) => ext.toLowerCase()));
  const files = [];

  const walk = async (currentDir) => {
    let entries;
    try {
      entries = await fs.readdir(currentDir, { withFileTypes: true });
    } catch (error) {
      console.error(`listVideoFiles: cannot read ${currentDir}`, error.message);
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        if (recursive) await walk(fullPath);
        continue;
      }

      if (!entry.isFile()) continue;

      const extension = path.extname(entry.name).toLowerCase();
      if (!videoExts.has(extension)) continue;

      try {
        const stat = await fs.stat(fullPath);
        files.push({
          name: entry.name,
          fullPath,
          extension,
          size: stat.size,
          modifiedAt: stat.mtime,
        });
      } catch (error) {
        console.error(`listVideoFiles: cannot stat ${fullPath}`, error.message);
      }
    }
  };

  await walk(dirPath);
  return files;
}
