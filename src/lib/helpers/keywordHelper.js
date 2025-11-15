class KeywordHelper {
    constructor() {
        this.keywords = [];
    }
    getBgmIdFromUrl(url){
        //lain.bgm.tv/r/400/pic/cover/l/11/05/498378_Gohth.jpg
        //https://bgm.tv/subject/498378
        if(url){
            const match = url.match(/(?:subject\/|\/)(\d+)(?:_[^\/]*)?(?:\.\w+)?$/)
            if(match){
                return match[1]
            }
        }
        return ''
    }
    getMikananiIdFromUrl(url){
        //https://mikanani.me/Home/Bangumi/3777
        if(url){
            const match = url.match(/\/Bangumi\/(\d+)/)
            if(match){
                return match[1]
            }
        }
        return ''
    }
    getKeywardFromName(name){
        return this.normalizeAnimeTitle(name)   
    }
    normalizeAnimeTitle(title) {
        if (!title || typeof title !== 'string') return '';
      
        let s = title.trim();
      
        // 1) Remove content inside any common brackets (including nested-ish by repeating)
        const bracketPattern = /[\(\[\{（【『「〈《＜].*?[\)\]\}）】』」〉》＞]/gu;
        while (bracketPattern.test(s)) {
          s = s.replace(bracketPattern, '').trim();
        }
      
        // 2) Normalize fullwidth punctuation to ASCII equivalents for easier matching
        s = s
          .replace(/：/g, ':')
          .replace(/　/g, ' ')   // fullwidth space
          .replace(/〜|～/g, '') // decorative wave marks often used in titles
          .replace(/【|】/g, '') // already removed by bracket step but safe
      
        // 3) Remove common season/part/version tokens (suffixes, anywhere but mainly at end)
        //    - Handles: 第X季/第 X 季, 第X部分, 第X部, 第X期, X期, 第Xパート, Season X, Part X, TV剪辑版, TV版, 最终季/最終季, 最终章, Special, OVA, SP, 完结/最终季/最终章
        const seasonPatterns = [
          /第\s*\d+\s*季/iu,
          /第\s*\d+\s*部分/iu,
          /第\s*\d+\s*部/iu,
          /第\s*\d+\s*期/iu,
          /\bSeason\s*\d+\b/iu,
          /\bPart\s*\d+\b/iu,
          /\bPart\s*\d+部分\b/iu,
          /\b第\s*\d+\s*パート\b/iu,
          /\b第\s*\d+\b(?!\p{L})/iu, // loose "第2" etc.
          /\b第\s*X\b/iu, // placeholder - harmless if not matched
          /\bTV剪辑版\b/iu,
          /\bTV版\b/iu,
          /\bTV\b/iu,
          /\b最終季\b/iu,
          /\b最终季\b/iu,
          /\b最終章\b/iu,
          /\b最终章\b/iu,
          /\b第\d+部分\b/iu,
          /\b第\d+部\b/iu,
          /\bSP\b/iu,
          /\bOVA\b/iu,
          /\bオンエア\b/iu,
          /\b再放送\b/iu,
          /\b完結\b/iu,
          /\b最終\b/iu,
          /\b最终\b/iu,
          /\b第\d+話\b/iu
        ];
      
        for (const pat of seasonPatterns) {
          s = s.replace(pat, '').trim();
        }
      
        // 4) Remove trailing "第X部分" style with parentheses leftover etc (repeat)
        s = s.replace(/\s+(第\s*\d+\s*(季|部分|部|期|話)|Season\s*\d+|Part\s*\d+)\s*$/iu, '').trim();
      
        // 5) Remove trailing version words like "第2部分", "第2部分 第2部" etc (more general)
        s = s.replace(/\b(第\s*\d+.*|最終.*|最终.*|TV.*|OVA.*|SP.*)\s*$/iu, '').trim();
      
        // 6) If title contains a separator indicating a subtitle and the left side is short,
        //    prefer left side (e.g. "正义使者 -我的英雄学院之非法英雄-" -> "正义使者")
        //    but be conservative: only cut at separators if the left chunk is <= 40 chars (rough heuristic)
        const separators = [' - ', ' — ', ' — ', ' —', ' -', ' : ', ' :', '：', ' -', ' – ', ' — '];
        // Generic split by common separators (hyphen, long dash, colon)
        const sepSplit = s.split(/[\u2013\u2014\-:：]/).map(p => p.trim()).filter(Boolean);
        if (sepSplit.length > 1) {
          // keep the first segment if it's reasonably short (heuristic)
          if (sepSplit[0].length <= 40) {
            s = sepSplit[0];
          } else {
            // otherwise keep the whole string (avoid chopping real titles)
            s = s;
          }
        }
      
        // 7) Remove trailing punctuation and leftover multi spaces
        s = s.replace(/^[\s\-\–\—\:、\u3000]+|[\s\-\–\—\:、\u3000]+$/g, '').replace(/\s{2,}/g, ' ').trim();
      
        // 8) If the cleaned title becomes empty (or too short nonsense), fall back to original trimmed title
        if (!s || s.length < 1) {
          s = title.trim();
          // but still strip purely numeric/season tokens:
          s = s.replace(/^(第\s*\d+\s*(季|部|部分|期)|Season\s*\d+|Part\s*\d+)$/iu, '').trim();
        }
        s = s.replace(/\s+$/u, '');
        return s;
      }
      // Get filename extension from URL
    getFileExtensionFromUrl(url) {
        const filename = this.getFilenameFromUrl(url);
        if (!filename) return '';
        
        const lastDotIndex = filename.lastIndexOf('.');
        if (lastDotIndex !== -1 && lastDotIndex < filename.length - 1) {
            return filename.substring(lastDotIndex + 1).toLowerCase();
        }
        return '';
    }
    // Utility method to extract filename from URL
    getFilenameFromUrl(url) {
        if (!url || typeof url !== 'string') {
            return '';
        }
        
        try {
            // Handle URLs with query parameters or fragments
            const urlObj = new URL(url);
            const pathname = urlObj.pathname;
            
            // Split by '/' and get the last part (filename)
            const pathParts = pathname.split('/');
            const filename = pathParts[pathParts.length - 1];
            
            // Remove any URL encoding
            return decodeURIComponent(filename);
        } catch (error) {
            // If URL parsing fails, try simple string manipulation
            const lastSlashIndex = url.lastIndexOf('/');
            if (lastSlashIndex !== -1) {
                const filename = url.substring(lastSlashIndex + 1);
                // Remove query parameters and fragments
                const cleanFilename = filename.split('?')[0].split('#')[0];
                return decodeURIComponent(cleanFilename);
            }
            return '';
        }
    }

    
}

let keywordHelper = new KeywordHelper();
export default keywordHelper;