import React from 'react';

// 纯代码原创矢量情景插画组件：零生图额度消耗、无版权风险、缩放不失真
const SCENES = {
  calm_breeze: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF5F1" />
      <circle cx="248" cy="44" r="24" fill="#F4DEC3" />
      <path d="M24 126 Q96 86 164 108 T300 94 L300 160 L24 160 Z" fill="#C9E2D8" />
      <path d="M56 58 C96 42, 134 44, 174 58" fill="none" stroke="#1E5B4C" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 76 C120 62, 162 66, 204 78" fill="none" stroke="#3F8271" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="8 8" />
      <path d="M96 96 C132 88, 168 90, 198 98" fill="none" stroke="#C86D3B" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  crossroads: (
    <>
      <rect width="320" height="160" rx="16" fill="#F4EFE6" />
      <path d="M160 150 L160 88 L88 46" fill="none" stroke="#1E5B4C" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M160 88 L234 46" fill="none" stroke="#C86D3B" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="82,42 104,38 94,58" fill="#1E5B4C" />
      <polygon points="240,42 218,38 228,58" fill="#C86D3B" />
      <circle cx="160" cy="88" r="10" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" />
      <text x="155" y="132" fontSize="22" fontWeight="700" fill="#8C7E6A">?</text>
    </>
  ),
  puzzle_fit: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF3F1" />
      <path d="M68 46 h64 v22 a14 14 0 1 1 0 28 v22 h-64 z" fill="#1E5B4C" />
      <path d="M150 46 h66 v72 h-66 v-22 a14 14 0 1 0 0 -28 z" fill="#D58350" />
      <circle cx="248" cy="48" r="7" fill="#1E5B4C" opacity="0.35" />
      <circle cx="264" cy="68" r="4" fill="#C86D3B" opacity="0.55" />
    </>
  ),
  downward_trend: (
    <>
      <rect width="320" height="160" rx="16" fill="#F8EFEA" />
      <line x1="42" y1="128" x2="278" y2="128" stroke="#D9C8BC" strokeWidth="2" />
      <polyline points="54,48 112,62 154,54 206,96 258,116" fill="none" stroke="#C86D3B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="266,119 246,120 255,103" fill="#C86D3B" />
      <circle cx="112" cy="62" r="5" fill="#1E5B4C" />
      <circle cx="206" cy="96" r="5" fill="#C86D3B" />
    </>
  ),
  lab_data: (
    <>
      <rect width="320" height="160" rx="16" fill="#EEF4F2" />
      <rect x="64" y="88" width="24" height="42" rx="6" fill="#8AB8AA" />
      <rect x="102" y="62" width="24" height="68" rx="6" fill="#3D7B6B" />
      <rect x="140" y="40" width="24" height="90" rx="6" fill="#1E5B4C" />
      <circle cx="222" cy="74" r="28" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="5" />
      <line x1="242" y1="94" x2="266" y2="118" stroke="#C86D3B" strokeWidth="7" strokeLinecap="round" />
      <path d="M210 74 l8 8 l16 -16" fill="none" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  bridge_path: (
    <>
      <rect width="320" height="160" rx="16" fill="#EFF4F0" />
      <rect x="28" y="106" width="76" height="36" rx="8" fill="#BBD4C9" />
      <rect x="216" y="106" width="76" height="36" rx="8" fill="#BBD4C9" />
      <path d="M88 106 Q160 54 232 106" fill="none" stroke="#1E5B4C" strokeWidth="7" strokeLinecap="round" />
      <line x1="88" y1="90" x2="232" y2="90" stroke="#C86D3B" strokeWidth="4" strokeDasharray="6 6" />
      <circle cx="246" cy="70" r="14" fill="#C86D3B" />
      <path d="M240 70 l4 4 l9 -9" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  spark_flag: (
    <>
      <rect width="320" height="160" rx="16" fill="#F6F1E7" />
      <line x1="126" y1="34" x2="126" y2="132" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
      <path d="M129 38 L224 58 L129 84 Z" fill="#C86D3B" />
      <path d="M62 128 L126 106 L190 128" fill="none" stroke="#8AB8AA" strokeWidth="4" strokeLinecap="round" />
      <circle cx="242" cy="48" r="6" fill="#E39D5C" />
      <circle cx="258" cy="72" r="4" fill="#1E5B4C" />
    </>
  ),
  rising_sun: (
    <>
      <rect width="320" height="160" rx="16" fill="#F8F2E8" />
      <path d="M104 116 A56 56 0 0 1 216 116 Z" fill="#E39D5C" />
      <line x1="40" y1="116" x2="280" y2="116" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <line x1="160" y1="34" x2="160" y2="50" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" />
      <line x1="94" y1="62" x2="106" y2="74" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" />
      <line x1="226" y1="62" x2="214" y2="74" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  shield_wave: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF4F3" />
      <path d="M160 28 L214 48 V86 C214 114 188 132 160 140 C132 132 106 114 106 86 V48 Z" fill="#1E5B4C" />
      <path d="M132 86 Q146 74 160 86 T188 86" fill="none" stroke="#F7F5F0" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 122 Q62 110 88 122" fill="none" stroke="#9AC2B8" strokeWidth="4" strokeLinecap="round" />
      <path d="M232 122 Q258 110 284 122" fill="none" stroke="#9AC2B8" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  compass_ruler: (
    <>
      <rect width="320" height="160" rx="16" fill="#F2F4EE" />
      <rect x="64" y="96" width="192" height="28" rx="6" fill="#1E5B4C" />
      <line x1="96" y1="96" x2="96" y2="110" stroke="#F7F5F0" strokeWidth="3" />
      <line x1="128" y1="96" x2="128" y2="114" stroke="#F7F5F0" strokeWidth="3" />
      <line x1="160" y1="96" x2="160" y2="110" stroke="#F7F5F0" strokeWidth="3" />
      <line x1="192" y1="96" x2="192" y2="114" stroke="#F7F5F0" strokeWidth="3" />
      <line x1="224" y1="96" x2="224" y2="110" stroke="#F7F5F0" strokeWidth="3" />
      <polygon points="160,30 198,86 122,86" fill="none" stroke="#C86D3B" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="160" cy="64" r="6" fill="#C86D3B" />
    </>
  ),
  bamboo_spring: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF5EE" />
      <path d="M138 140 Q130 88 158 34" fill="none" stroke="#1E5B4C" strokeWidth="8" strokeLinecap="round" />
      <path d="M182 140 Q176 96 196 48" fill="none" stroke="#4D8A78" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="122" cy="64" rx="16" ry="7" transform="rotate(-24 122 64)" fill="#6FA795" />
      <ellipse cx="214" cy="70" rx="16" ry="7" transform="rotate(20 214 70)" fill="#C86D3B" />
      <path d="M72 102 C86 92, 98 92, 112 102" fill="none" stroke="#9FC5B8" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  constellation: (
    <>
      <rect width="320" height="160" rx="16" fill="#EEF3F5" />
      <line x1="68" y1="108" x2="124" y2="54" stroke="#9CBAB3" strokeWidth="2.5" />
      <line x1="124" y1="54" x2="196" y2="80" stroke="#9CBAB3" strokeWidth="2.5" />
      <line x1="196" y1="80" x2="254" y2="46" stroke="#9CBAB3" strokeWidth="2.5" />
      <line x1="124" y1="54" x2="156" y2="118" stroke="#9CBAB3" strokeWidth="2.5" />
      <line x1="156" y1="118" x2="246" y2="112" stroke="#9CBAB3" strokeWidth="2.5" />
      <circle cx="68" cy="108" r="8" fill="#1E5B4C" />
      <circle cx="124" cy="54" r="10" fill="#C86D3B" />
      <circle cx="196" cy="80" r="9" fill="#1E5B4C" />
      <circle cx="254" cy="46" r="7" fill="#4D8A78" />
      <circle cx="156" cy="118" r="8" fill="#4D8A78" />
      <circle cx="246" cy="112" r="9" fill="#C86D3B" />
    </>
  ),
};

export default function SceneArt({ sceneKey, caption }) {
  const artwork = SCENES[sceneKey] || SCENES.constellation;
  return (
    <figure className="scene-art">
      <svg viewBox="0 0 320 160" role="img" aria-label={caption || '原创词境插画'}>
        {artwork}
      </svg>
      {caption ? <figcaption className="scene-art__caption">{caption}</figcaption> : null}
    </figure>
  );
}
