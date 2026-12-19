export const WORD_SYLLABLES = {
  alleviate: 'al·le·vi·ate',
  resilient: 're·sil·ient',
  empathy: 'em·pa·thy',
  complacent: 'com·pla·cent',
  fatigue: 'fa·tigue',
  impulsive: 'im·pul·sive',
  nostalgia: 'nos·tal·gia',
  procrastinate: 'pro·cras·ti·nate',
  stigma: 'stig·ma',
  tranquil: 'tran·quil',
  feasible: 'fea·si·ble',
  pragmatic: 'prag·mat·ic',
  curriculum: 'cur·ric·u·lum',
  dissertation: 'dis·ser·ta·tion',
  eligible: 'el·i·gi·ble',
  proficiency: 'pro·fi·cien·cy',
  rigorous: 'rig·or·ous',
  tuition: 'tu·i·tion',
  versatile: 'ver·sa·tile',
  perseverance: 'per·se·ver·ance',
  compatible: 'com·pat·i·ble',
  inevitable: 'in·ev·i·ta·ble',
  ubiquitous: 'u·biq·ui·tous',
  algorithm: 'al·go·rithm',
  autonomous: 'au·ton·o·mous',
  obsolete: 'ob·so·lete',
  prototype: 'pro·to·type',
  simulate: 'sim·u·late',
  breakthrough: 'break·through',
  deploy: 'de·ploy',
  ambiguous: 'am·big·u·ous',
  empirical: 'em·pir·i·cal',
  controversy: 'con·tro·ver·sy',
  correlate: 'cor·re·late',
  hypothesis: 'hy·poth·e·sis',
  plausible: 'plau·si·ble',
  prevalent: 'prev·a·lent',
  scrutinize: 'scru·ti·nize',
  consensus: 'con·sen·sus',
  paradigm: 'par·a·digm',
  deteriorate: 'de·te·ri·o·rate',
  mitigate: 'mit·i·gate',
  sustainable: 'sus·tain·a·ble',
  deplete: 'de·plete',
  contaminate: 'con·tam·i·nate',
  biodiversity: 'bi·o·di·ver·si·ty',
  emission: 'e·mis·sion',
  conserve: 'con·serve',
  fragile: 'frag·ile',
  renewable: 're·new·a·ble',
  incentive: 'in·cen·tive',
  allocate: 'al·lo·cate',
  fluctuate: 'fluc·tu·ate',
  deficit: 'def·i·cit',
  lucrative: 'lu·cra·tive',
  monopoly: 'mo·nop·o·ly',
  recession: 're·ces·sion',
  subsidy: 'sub·si·dy',
  tariff: 'tar·iff',
  prosperity: 'pros·per·i·ty',
  exacerbate: 'ex·ac·er·bate',
  meticulous: 'me·tic·u·lous',
  juxtapose: 'jux·ta·pose',
  ameliorate: 'a·me·lio·rate',
  ephemeral: 'e·phem·er·al',
  unprecedented: 'un·prec·e·dent·ed',
  dichotomy: 'di·chot·o·my',
  corroborate: 'cor·rob·o·rate',
  disseminate: 'dis·sem·i·nate',
  nuance: 'nu·ance',
  panacea: 'pan·a·ce·a',
  proliferation: 'pro·lif·er·a·tion',
  ramification: 'ram·i·fi·ca·tion',
  skepticism: 'skep·ti·cism',
  substantiate: 'sub·stan·ti·ate',
  viable: 'vi·a·ble',
  catalyst: 'cat·a·lyst',
  conundrum: 'co·nun·drum',
  disparity: 'dis·par·i·ty',
  jeopardize: 'jeop·ard·ize',
  pervasive: 'per·va·sive',
  profound: 'pro·found',
  stringent: 'strin·gent',
  volatile: 'vol·a·tile',
};

const BUILTIN_AUDIO_WORDS = new Set(Object.keys(WORD_SYLLABLES));

let activeAudio = null;
const audioPreloadCache = new Map();
const remoteAudioUrlCache = new Map();

export function getWordSyllables(word) {
  if (!word) return '';
  const key = String(word).trim().toLowerCase();
  if (WORD_SYLLABLES[key]) return WORD_SYLLABLES[key];
  // 对大纲词做轻量音节切分（仅多音节词展示，避免单音节重复显示）
  if (key.length < 6 || !/^[a-z]+$/.test(key)) return key;
  const rough = key
    .replace(/(tion|sion|ment|ness|able|ible|ious|eous|ally|ical|ity|ize|ise|ate|ful|less|ing|ous|ive)$/i, '·$1')
    .replace(/^(inter|trans|super|under|counter|over|anti|auto|multi|micro|extra|pre|pro|sub|dis|mis|non|un|re|de|ex|con|com|in|im)(?=[a-z]{3,})/i, '$1·')
    .replace(/·+/g, '·')
    .replace(/^·|·$/g, '');
  return rough || key;
}

export function hasBuiltInWordAudio(word) {
  if (!word) return false;
  return BUILTIN_AUDIO_WORDS.has(String(word).trim().toLowerCase());
}

function isWeChatOrRestrictedWebView() {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger|QQ\/|Weibo/i.test(navigator.userAgent || '');
}

function pickBestEnglishVoice(accent = 'us') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return null;

  const targetPrefix = accent === 'uk' ? 'en-gb' : 'en-us';
  const englishVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
  if (englishVoices.length === 0) return null;

  const scored = englishVoices
    .map((v) => {
      const lang = (v.lang || '').toLowerCase().replace('_', '-');
      const name = (v.name || '').toLowerCase();
      let score = 0;
      if (lang.startsWith(targetPrefix)) score += 30;
      else if (lang.startsWith('en')) score += 10;
      if (/natural|neural|aria|jenny|sonia|samantha|daniel|google/i.test(name)) score += 25;
      else if (/zira|david|hazel|george|karen|moira/i.test(name)) score += 15;
      if (!v.localService) score += 4;
      return { voice: v, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.voice || null;
}

/**
 * 检测当前浏览器是否具备可用的原生英语整句朗读能力（微信内置浏览器与纯中文语音环境返回 false）
 */
export function hasNativeEnglishTTS() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  if (isWeChatOrRestrictedWebView()) {
    return false;
  }
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) {
    // 部分桌面浏览器首次调用前 getVoices() 异步加载，非受限 WebView 默认允许尝试
    return !/Android|iPhone|iPad/i.test(navigator.userAgent || '');
  }
  return voices.some((v) => /^en([-_]|$)/i.test(v.lang || ''));
}

function resolveWordAudioSrc(slug, accent = 'us') {
  if (typeof window !== 'undefined' && window.__CIJING_OFFLINE_AUDIO__?.[slug]) {
    return `data:audio/mpeg;base64,${window.__CIJING_OFFLINE_AUDIO__[slug]}`;
  }
  const dir = accent === 'uk' ? 'uk' : 'us';
  return `./audio/${dir}/${slug}.mp3`;
}

export function preloadWordAudio(word, accent = 'us') {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || !hasBuiltInWordAudio(word)) {
    return;
  }
  const slug = String(word).trim().toLowerCase();
  const cacheKey = `${accent}:${slug}`;
  if (audioPreloadCache.has(cacheKey)) return;
  try {
    const audio = new Audio(resolveWordAudioSrc(slug, accent));
    audio.preload = 'auto';
    audioPreloadCache.set(cacheKey, audio);
  } catch {
    // 忽略预加载异常
  }
}

export function stopSpeaking() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

async function fetchRemoteDictionaryAudio(slug, accent = 'us') {
  const cacheKey = `${accent}:${slug}`;
  if (remoteAudioUrlCache.has(cacheKey)) {
    return remoteAudioUrlCache.get(cacheKey);
  }
  if (typeof window === 'undefined' || window.location?.protocol === 'file:' || typeof fetch !== 'function') {
    return '';
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 1800) : null;
  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(slug)}`,
      controller ? { signal: controller.signal } : undefined
    );
    if (!res.ok) {
      remoteAudioUrlCache.set(cacheKey, '');
      return '';
    }
    const json = await res.json();
    const phonetics = [];
    if (Array.isArray(json)) {
      for (const entry of json) {
        if (Array.isArray(entry?.phonetics)) {
          for (const ph of entry.phonetics) {
            if (ph?.audio && /^https?:\/\//i.test(ph.audio)) {
              phonetics.push(ph.audio);
            }
          }
        }
      }
    }
    const targetTag = accent === 'uk' ? '-uk' : '-us';
    const picked =
      phonetics.find((u) => u.toLowerCase().includes(targetTag)) ||
      phonetics[0] ||
      '';
    remoteAudioUrlCache.set(cacheKey, picked);
    return picked;
  } catch {
    return '';
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError }) {
  if (!hasNativeEnglishTTS()) {
    if (onEnd) onEnd();
    if (onError) onError('当前浏览器暂不支持清晰英文朗读，可切至高频精讲词听预置双口音原生音频');
    return false;
  }
  const utter = new SpeechSynthesisUtterance(trimmed);
  const voice = pickBestEnglishVoice(accent);
  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang;
  } else {
    utter.lang = accent === 'uk' ? 'en-GB' : 'en-US';
  }
  utter.rate = rate;
  utter.onstart = () => {
    if (onStart) onStart();
  };
  utter.onend = () => {
    if (onEnd) onEnd();
  };
  utter.onerror = () => {
    if (onEnd) onEnd();
  };
  window.speechSynthesis.speak(utter);
  return true;
}

function playAudioUrl(src, { onStart, onEnd, onError, onFallback }) {
  const audio = new Audio(src);
  activeAudio = audio;

  audio.onplay = () => {
    if (onStart) onStart();
  };
  audio.onended = () => {
    if (activeAudio === audio) activeAudio = null;
    if (onEnd) onEnd();
  };
  audio.onerror = () => {
    if (activeAudio === audio) activeAudio = null;
    if (onFallback) {
      onFallback();
      return;
    }
    if (onEnd) onEnd();
    if (onError) onError('音频加载失败，请稍后重试');
  };

  try {
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
        if (activeAudio === audio) activeAudio = null;
        if (onFallback) {
          onFallback();
          return;
        }
        if (onEnd) onEnd();
        if (onError) onError('请再次轻点朗读按钮以允许音频播放');
      });
    }
    return true;
  } catch {
    activeAudio = null;
    if (onFallback) {
      onFallback();
      return true;
    }
    if (onError) onError('当前环境无法播放音频');
    return false;
  }
}

/**
 * 分层统一语音播放入口：
 * 1. Tier 1（84 词高频精讲核心词 + 超纲精选词）：优先播放内置高清晰原生美音/英音 MP3（离线/微信秒播）；
 * 2. Tier 2（完整六级大纲 2,887 词与自建单词）：在线优先拉取开源词典真人原声 MP3（内存缓存），离线或无原声时平滑降级原生英文语音包；
 * 3. 例句严格匹配原生英文语音包，无原生英语语音时不强行吐模糊中文腔。
 */
export function speakText(text, accent = 'us', rateOrOptions = 0.92) {
  if (typeof window === 'undefined' || !text) {
    return false;
  }

  const opts =
    typeof rateOrOptions === 'object' && rateOrOptions !== null
      ? rateOrOptions
      : { rate: Number(rateOrOptions) || 0.92 };
  const rate = Number(opts.rate) || 0.92;
  const { onStart, onEnd, onError } = opts;

  stopSpeaking();

  const trimmed = String(text).trim();
  const slug = trimmed.toLowerCase();

  // Tier 1: 本地预置高清原生 MP3
  if (BUILTIN_AUDIO_WORDS.has(slug) && typeof Audio !== 'undefined') {
    return playAudioUrl(resolveWordAudioSrc(slug, accent), { onStart, onEnd, onError });
  }

  // Tier 2: 完整大纲单词在线拉取开源词典原声 MP3（带缓存），离线自动降级浏览器英文语音
  const isSingleWord = /^[a-z][a-z-]{1,28}$/.test(slug);
  if (
    isSingleWord &&
    typeof Audio !== 'undefined' &&
    window.location?.protocol !== 'file:' &&
    typeof fetch === 'function'
  ) {
    const cacheKey = `${accent}:${slug}`;
    if (remoteAudioUrlCache.has(cacheKey)) {
      const cachedUrl = remoteAudioUrlCache.get(cacheKey);
      if (cachedUrl) {
        return playAudioUrl(cachedUrl, {
          onStart,
          onEnd,
          onError,
          onFallback: () => speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError }),
        });
      }
      return speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError });
    }

    fetchRemoteDictionaryAudio(slug, accent).then((url) => {
      if (url) {
        playAudioUrl(url, {
          onStart,
          onEnd,
          onError,
          onFallback: () => speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError }),
        });
      } else {
        speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError });
      }
    });
    return true;
  }

  return speakViaBrowserTTS(trimmed, accent, rate, { onStart, onEnd, onError });
}

export const STATUS_META = {
  new: { label: '未学', tone: 'neutral' },
  learning: { label: '学习中', tone: 'sage' },
  fuzzy: { label: '模糊', tone: 'amber' },
  mastered: { label: '已掌握', tone: 'mastered' },
};

export function formatShortTime(dateStr) {
  if (!dateStr) return '尚未安排';
  const parts = String(dateStr).split(' ');
  if (parts.length !== 2) return dateStr;
  return `${parts[0].slice(5)} ${parts[1].slice(0, 5)}`;
}

/**
 * 将英文例句中的目标词（含常见屈折词形）拆分为高亮片段数组
 */
export function highlightWordParts(sentence, targetWord) {
  if (!sentence || !targetWord) return [{ key: 0, text: sentence || '', match: false }];
  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = escaped.length > 5 && escaped.endsWith('e') ? escaped.slice(0, -1) : escaped;
  const regex = new RegExp(`(\\b(?:${escaped}|${stem})(?:s|es|ed|d|ing|er|ly)?\\b)`, 'gi');
  const tokens = sentence.split(regex);
  return tokens
    .filter((t) => t.length > 0)
    .map((token, idx) => ({
      key: idx,
      text: token,
      match: regex.test(token) && ((regex.lastIndex = 0) || true),
    }));
}

/**
 * 从六级真题例句中提取包含目标词的精炼语境短语（用于一屏背词卡正面提示）
 */
export function extractContextPhrase(sentence, targetWord) {
  if (!sentence || !targetWord) return sentence || '';
  const words = String(sentence).trim().split(/\s+/);
  if (words.length <= 10) return sentence;

  const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const stem = escaped.length > 5 && escaped.endsWith('e') ? escaped.slice(0, -1) : escaped;
  const matcher = new RegExp(`^[^a-zA-Z]*(?:${escaped}|${stem})(?:s|es|ed|d|ing|er|ly)?[^a-zA-Z]*$`, 'i');
  const hitIndex = words.findIndex((w) => matcher.test(w));
  if (hitIndex === -1) {
    return `${words.slice(0, 9).join(' ')}...`;
  }

  const start = Math.max(0, hitIndex - 3);
  const end = Math.min(words.length, hitIndex + 5);
  const prefix = start > 0 ? '... ' : '';
  const suffix = end < words.length ? ' ...' : '';
  return `${prefix}${words.slice(start, end).join(' ')}${suffix}`;
}

/**
 * 在微短文段落中同时识别并高亮多个目标单词（含常见词尾变化），供点击划词查看释义
 */
export function tokenizePassageWithWords(paragraph, wordItems = []) {
  if (!paragraph || !Array.isArray(wordItems) || wordItems.length === 0) {
    return [{ key: 0, text: paragraph || '', wordItem: null }];
  }

  const entries = wordItems
    .filter((item) => item && item.word)
    .map((item) => {
      const raw = String(item.word).trim();
      const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stem =
        escaped.length > 5 && escaped.endsWith('e')
          ? escaped.slice(0, -1)
          : escaped.length > 5 && escaped.endsWith('y')
            ? escaped.slice(0, -1)
            : escaped;
      const pattern = `(?:${escaped}|${stem})(?:s|es|ies|ed|d|ing|er|ly)?`;
      return {
        item,
        rawLower: raw.toLowerCase(),
        pattern,
        matcher: new RegExp(`^${pattern}$`, 'i'),
      };
    })
    .sort((a, b) => b.rawLower.length - a.rawLower.length);

  if (entries.length === 0) {
    return [{ key: 0, text: paragraph, wordItem: null }];
  }

  const unionRegex = new RegExp(
    `(\\b(?:${entries.map((e) => e.pattern).join('|')})\\b)`,
    'gi'
  );

  return paragraph
    .split(unionRegex)
    .filter((seg) => seg.length > 0)
    .map((seg, idx) => {
      const hit = entries.find((e) => e.matcher.test(seg));
      return {
        key: idx,
        text: seg,
        wordItem: hit ? hit.item : null,
      };
    });
}
