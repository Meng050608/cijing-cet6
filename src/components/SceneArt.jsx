import React from 'react';

// 纯代码原创矢量情景插画库（46 套独立场景）：零生图额度消耗、无版权风险、矢量缩放不失真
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
  circuit_flow: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF3F2" />
      <path d="M44 80 H102 L126 52 H194 L218 80 H276" fill="none" stroke="#1E5B4C" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M102 80 L126 108 H194 L218 80" fill="none" stroke="#7BA89B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="142" y="38" width="36" height="28" rx="8" fill="#C86D3B" />
      <rect x="142" y="94" width="36" height="28" rx="8" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="3" />
      <circle cx="44" cy="80" r="8" fill="#1E5B4C" />
      <circle cx="276" cy="80" r="9" fill="#C86D3B" />
    </>
  ),
  orbit_core: (
    <>
      <rect width="320" height="160" rx="16" fill="#EFF4F5" />
      <ellipse cx="160" cy="80" rx="92" ry="36" fill="none" stroke="#8EB5AA" strokeWidth="3" strokeDasharray="6 6" />
      <ellipse cx="160" cy="80" rx="54" ry="54" fill="none" stroke="#1E5B4C" strokeWidth="3.5" opacity="0.55" />
      <circle cx="160" cy="80" r="22" fill="#1E5B4C" />
      <circle cx="160" cy="80" r="8" fill="#F7F5F0" />
      <circle cx="246" cy="68" r="10" fill="#C86D3B" />
      <circle cx="96" cy="108" r="7" fill="#4D8A78" />
    </>
  ),
  hourglass_fade: (
    <>
      <rect width="320" height="160" rx="16" fill="#F6F0E8" />
      <line x1="116" y1="30" x2="204" y2="30" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
      <line x1="116" y1="130" x2="204" y2="130" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
      <path d="M126 34 C126 68 154 74 160 80 C166 74 194 68 194 34 Z" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="3.5" />
      <path d="M126 126 C126 92 154 86 160 80 C166 86 194 92 194 126 Z" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="3.5" />
      <path d="M148 56 L172 56 L160 72 Z" fill="#E39D5C" />
      <path d="M138 122 Q160 100 182 122 Z" fill="#C86D3B" />
      <line x1="160" y1="78" x2="160" y2="108" stroke="#C86D3B" strokeWidth="3" strokeDasharray="3 4" />
    </>
  ),
  blueprint_cube: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF3F3" />
      <line x1="40" y1="50" x2="280" y2="50" stroke="#D3E4E0" strokeWidth="1.5" />
      <line x1="40" y1="80" x2="280" y2="80" stroke="#D3E4E0" strokeWidth="1.5" />
      <line x1="40" y1="110" x2="280" y2="110" stroke="#D3E4E0" strokeWidth="1.5" />
      <polygon points="160,28 220,58 160,88 100,58" fill="#D4E8E1" stroke="#1E5B4C" strokeWidth="3.5" strokeLinejoin="round" />
      <polygon points="100,58 160,88 160,136 100,106" fill="#1E5B4C" opacity="0.88" />
      <polygon points="220,58 160,88 160,136 220,106" fill="#C86D3B" opacity="0.85" />
    </>
  ),
  wave_grid: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF4F2" />
      <line x1="40" y1="120" x2="280" y2="120" stroke="#C7DCD5" strokeWidth="2" />
      <line x1="40" y1="80" x2="280" y2="80" stroke="#C7DCD5" strokeWidth="1.5" strokeDasharray="5 5" />
      <line x1="40" y1="40" x2="280" y2="40" stroke="#C7DCD5" strokeWidth="1.5" strokeDasharray="5 5" />
      <path d="M44 96 Q74 36 104 80 T164 80 T224 80 T276 62" fill="none" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <path d="M44 108 Q84 70 124 94 T204 72 T276 92" fill="none" stroke="#C86D3B" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="7 7" />
      <circle cx="104" cy="80" r="6" fill="#C86D3B" />
      <circle cx="224" cy="80" r="6" fill="#1E5B4C" />
    </>
  ),
  prism_burst: (
    <>
      <rect width="320" height="160" rx="16" fill="#F5F2E9" />
      <line x1="36" y1="90" x2="132" y2="82" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <polygon points="160,32 206,124 114,124" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4.5" strokeLinejoin="round" />
      <line x1="184" y1="74" x2="278" y2="48" stroke="#C86D3B" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="190" y1="86" x2="282" y2="82" stroke="#E39D5C" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="194" y1="98" x2="276" y2="116" stroke="#3D7B6B" strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
  balance_scale: (
    <>
      <rect width="320" height="160" rx="16" fill="#F4F0E8" />
      <line x1="160" y1="34" x2="160" y2="132" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
      <rect x="124" y="128" width="72" height="10" rx="5" fill="#1E5B4C" />
      <line x1="78" y1="62" x2="242" y2="46" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 98 Q78 114 96 98 Z" fill="#C86D3B" />
      <line x1="78" y1="62" x2="64" y2="98" stroke="#8C9E97" strokeWidth="2.5" />
      <line x1="78" y1="62" x2="92" y2="98" stroke="#8C9E97" strokeWidth="2.5" />
      <path d="M224 84 Q242 100 260 84 Z" fill="#3D7B6B" />
      <line x1="242" y1="46" x2="228" y2="84" stroke="#8C9E97" strokeWidth="2.5" />
      <line x1="242" y1="46" x2="256" y2="84" stroke="#8C9E97" strokeWidth="2.5" />
      <circle cx="160" cy="54" r="7" fill="#C86D3B" />
    </>
  ),
  linked_rings: (
    <>
      <rect width="320" height="160" rx="16" fill="#EEF4F1" />
      <circle cx="132" cy="80" r="40" fill="none" stroke="#1E5B4C" strokeWidth="9" />
      <circle cx="188" cy="80" r="40" fill="none" stroke="#C86D3B" strokeWidth="9" />
      <circle cx="160" cy="80" r="10" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="3.5" />
      <circle cx="72" cy="50" r="5" fill="#8AB8AA" />
      <circle cx="250" cy="112" r="5" fill="#E39D5C" />
    </>
  ),
  lightbulb_lens: (
    <>
      <rect width="320" height="160" rx="16" fill="#F7F3E9" />
      <circle cx="144" cy="70" r="30" fill="#FBE5C8" stroke="#C86D3B" strokeWidth="4" />
      <rect x="132" y="100" width="24" height="18" rx="4" fill="#1E5B4C" />
      <line x1="144" y1="24" x2="144" y2="34" stroke="#C86D3B" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="102" y1="46" x2="110" y2="52" stroke="#C86D3B" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="204" cy="84" r="24" fill="#FFFFFF" fillOpacity="0.82" stroke="#1E5B4C" strokeWidth="4.5" />
      <line x1="221" y1="101" x2="244" y2="124" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  mirror_frame: (
    <>
      <rect width="320" height="160" rx="16" fill="#F2F0EB" />
      <rect x="64" y="30" width="84" height="100" rx="12" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" />
      <rect x="172" y="30" width="84" height="100" rx="12" fill="#E6F0EC" stroke="#8AB8AA" strokeWidth="3.5" strokeDasharray="6 5" />
      <circle cx="106" cy="76" r="18" fill="#1E5B4C" />
      <circle cx="214" cy="76" r="18" fill="none" stroke="#C86D3B" strokeWidth="4" />
      <line x1="160" y1="24" x2="160" y2="136" stroke="#C86D3B" strokeWidth="2.5" strokeDasharray="4 4" />
    </>
  ),
  ripple_spread: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF4F3" />
      <circle cx="160" cy="80" r="64" fill="none" stroke="#BBD6CE" strokeWidth="3" />
      <circle cx="160" cy="80" r="44" fill="none" stroke="#76A99B" strokeWidth="3.5" />
      <circle cx="160" cy="80" r="24" fill="none" stroke="#1E5B4C" strokeWidth="4" />
      <circle cx="160" cy="80" r="9" fill="#C86D3B" />
      <circle cx="222" cy="58" r="5" fill="#1E5B4C" />
      <circle cx="102" cy="106" r="5" fill="#C86D3B" />
    </>
  ),
  leaf_cycle: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF5EE" />
      <path d="M114 54 A54 54 0 0 1 206 54" fill="none" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <path d="M206 106 A54 54 0 0 1 114 106" fill="none" stroke="#4D8A78" strokeWidth="5" strokeLinecap="round" />
      <polygon points="212,56 196,56 206,42" fill="#1E5B4C" />
      <polygon points="108,104 124,104 114,118" fill="#4D8A78" />
      <path d="M160 52 C184 58 188 86 160 108 C132 86 136 58 160 52 Z" fill="#C86D3B" opacity="0.88" />
      <line x1="160" y1="62" x2="160" y2="104" stroke="#F7F5F0" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  droplet_filter: (
    <>
      <rect width="320" height="160" rx="16" fill="#EEF4F4" />
      <path d="M160 28 C188 64 196 86 196 102 A36 36 0 1 1 124 102 C124 86 132 64 160 28 Z" fill="#2F7362" />
      <path d="M148 96 A14 14 0 0 0 162 114" fill="none" stroke="#E6F2EE" strokeWidth="4" strokeLinecap="round" />
      <line x1="76" y1="84" x2="244" y2="84" stroke="#C86D3B" strokeWidth="3.5" strokeDasharray="7 5" />
      <circle cx="96" cy="64" r="6" fill="#C86D3B" opacity="0.7" />
      <circle cx="228" cy="56" r="5" fill="#C86D3B" opacity="0.6" />
      <circle cx="242" cy="72" r="4" fill="#8C7E6A" opacity="0.7" />
    </>
  ),
  forest_canopy: (
    <>
      <rect width="320" height="160" rx="16" fill="#ECF4EC" />
      <circle cx="112" cy="76" r="34" fill="#3D7B6B" />
      <circle cx="164" cy="60" r="38" fill="#1E5B4C" />
      <circle cx="212" cy="80" r="30" fill="#77AA99" />
      <rect x="108" y="96" width="8" height="36" rx="4" fill="#8C6B4F" />
      <rect x="160" y="88" width="9" height="44" rx="4" fill="#6F533B" />
      <rect x="208" y="98" width="7" height="34" rx="3" fill="#8C6B4F" />
      <circle cx="144" cy="54" r="6" fill="#E39D5C" />
      <circle cx="188" cy="70" r="5" fill="#F4DEC3" />
    </>
  ),
  cloud_vent: (
    <>
      <rect width="320" height="160" rx="16" fill="#F2F4F2" />
      <rect x="96" y="96" width="44" height="42" rx="6" fill="#1E5B4C" />
      <rect x="150" y="108" width="66" height="30" rx="6" fill="#8AB8AA" />
      <circle cx="136" cy="62" r="18" fill="#D9E5E1" />
      <circle cx="164" cy="54" r="22" fill="#E6EFEA" />
      <circle cx="196" cy="58" r="16" fill="#D9E5E1" />
      <path d="M118 92 C118 76 132 76 132 66" fill="none" stroke="#C86D3B" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="5 5" />
      <path d="M236 62 l12 -12 l12 12" fill="none" stroke="#1E5B4C" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  glass_crack: (
    <>
      <rect width="320" height="160" rx="16" fill="#F5F3EF" />
      <polygon points="160,24 226,64 202,134 118,134 94,64" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" strokeLinejoin="round" />
      <polyline points="160,24 148,66 174,88 156,134" fill="none" stroke="#C86D3B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="148" y1="66" x2="112" y2="74" stroke="#C86D3B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="174" y1="88" x2="210" y2="82" stroke="#8AB8AA" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  wind_turbine: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF5F4" />
      <path d="M28 134 Q160 112 292 134 L292 160 L28 160 Z" fill="#C9E2D8" />
      <line x1="160" y1="66" x2="160" y2="134" stroke="#1E5B4C" strokeWidth="6" strokeLinecap="round" />
      <path d="M160 66 L160 24 L170 52 Z" fill="#1E5B4C" />
      <path d="M160 66 L202 86 L174 84 Z" fill="#3D7B6B" />
      <path d="M160 66 L120 88 L142 72 Z" fill="#C86D3B" />
      <circle cx="160" cy="66" r="7" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="3.5" />
      <path d="M56 54 H96" stroke="#8AB8AA" strokeWidth="3" strokeLinecap="round" />
      <path d="M224 44 H268" stroke="#8AB8AA" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  pie_blocks: (
    <>
      <rect width="320" height="160" rx="16" fill="#F2F4EE" />
      <circle cx="122" cy="82" r="44" fill="#D4E6DF" />
      <path d="M122 82 L122 38 A44 44 0 0 1 164 96 Z" fill="#1E5B4C" />
      <path d="M122 82 L164 96 A44 44 0 0 1 102 121 Z" fill="#C86D3B" />
      <rect x="192" y="44" width="66" height="16" rx="6" fill="#1E5B4C" />
      <rect x="192" y="72" width="52" height="16" rx="6" fill="#C86D3B" />
      <rect x="192" y="100" width="74" height="16" rx="6" fill="#8AB8AA" />
    </>
  ),
  coin_sprout: (
    <>
      <rect width="320" height="160" rx="16" fill="#F7F2E7" />
      <ellipse cx="160" cy="118" rx="46" ry="14" fill="#E39D5C" />
      <ellipse cx="160" cy="108" rx="46" ry="14" fill="#C86D3B" />
      <path d="M160 106 V58" stroke="#1E5B4C" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M160 72 C132 68 124 46 146 42 C160 44 160 62 160 72 Z" fill="#1E5B4C" />
      <path d="M160 64 C188 58 196 36 174 34 C160 36 160 54 160 64 Z" fill="#3D7B6B" />
    </>
  ),
  single_tower: (
    <>
      <rect width="320" height="160" rx="16" fill="#F4F1EC" />
      <rect x="134" y="28" width="52" height="106" rx="8" fill="#1E5B4C" />
      <rect x="146" y="44" width="10" height="12" rx="2" fill="#E39D5C" />
      <rect x="164" y="44" width="10" height="12" rx="2" fill="#E39D5C" />
      <rect x="146" y="66" width="10" height="12" rx="2" fill="#F7F5F0" />
      <rect x="164" y="66" width="10" height="12" rx="2" fill="#F7F5F0" />
      <rect x="74" y="104" width="38" height="30" rx="6" fill="#C7D7D1" />
      <rect x="208" y="110" width="38" height="24" rx="6" fill="#C7D7D1" />
      <line x1="48" y1="134" x2="272" y2="134" stroke="#8C9E97" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  tide_retreat: (
    <>
      <rect width="320" height="160" rx="16" fill="#F6F1EC" />
      <path d="M36 62 Q76 48 116 62 T196 62 T276 62" fill="none" stroke="#C5D5CF" strokeWidth="3.5" strokeDasharray="6 6" />
      <path d="M36 96 Q76 82 116 96 T196 96 T276 96" fill="none" stroke="#6E9D8F" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M36 126 Q76 114 116 126 T196 126 T276 126" fill="none" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <line x1="252" y1="44" x2="252" y2="96" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" />
      <polygon points="252,106 243,92 261,92" fill="#C86D3B" />
    </>
  ),
  port_gate: (
    <>
      <rect width="320" height="160" rx="16" fill="#EFF3F1" />
      <rect x="78" y="42" width="16" height="92" rx="4" fill="#1E5B4C" />
      <rect x="226" y="42" width="16" height="92" rx="4" fill="#1E5B4C" />
      <rect x="70" y="34" width="180" height="16" rx="6" fill="#3D7B6B" />
      <line x1="94" y1="86" x2="226" y2="86" stroke="#C86D3B" strokeWidth="6" strokeDasharray="14 8" />
      <rect x="134" y="102" width="52" height="32" rx="6" fill="#E39D5C" />
      <line x1="160" y1="102" x2="160" y2="134" stroke="#FFFFFF" strokeWidth="2.5" />
    </>
  ),
  dual_hearts: (
    <>
      <rect width="320" height="160" rx="16" fill="#F8F1EC" />
      <circle cx="122" cy="80" r="34" fill="#1E5B4C" opacity="0.86" />
      <circle cx="198" cy="80" r="34" fill="#C86D3B" opacity="0.84" />
      <path d="M148 80 Q160 64 172 80 Q160 96 148 80 Z" fill="#F7F5F0" />
      <path d="M74 62 A28 28 0 0 0 74 98" fill="none" stroke="#8AB8AA" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M246 62 A28 28 0 0 1 246 98" fill="none" stroke="#E39D5C" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  armchair_cloud: (
    <>
      <rect width="320" height="160" rx="16" fill="#F5F2EB" />
      <circle cx="126" cy="92" r="26" fill="#DCE9E4" />
      <circle cx="164" cy="82" r="34" fill="#EBF3F0" />
      <circle cx="204" cy="94" r="24" fill="#DCE9E4" />
      <rect x="108" y="96" width="112" height="22" rx="11" fill="#1E5B4C" />
      <circle cx="236" cy="48" r="14" fill="#FFFFFF" stroke="#C86D3B" strokeWidth="3.5" />
      <line x1="236" y1="48" x2="236" y2="40" stroke="#C86D3B" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="236" y1="48" x2="243" y2="52" stroke="#C86D3B" strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  low_battery: (
    <>
      <rect width="320" height="160" rx="16" fill="#F7F0EC" />
      <rect x="86" y="48" width="136" height="64" rx="12" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="5" />
      <rect x="226" y="68" width="12" height="24" rx="4" fill="#1E5B4C" />
      <rect x="98" y="60" width="28" height="40" rx="6" fill="#C86D3B" />
      <rect x="134" y="60" width="28" height="40" rx="6" fill="#F2E4DC" />
      <rect x="170" y="60" width="28" height="40" rx="6" fill="#F2E4DC" />
    </>
  ),
  spark_bolt: (
    <>
      <rect width="320" height="160" rx="16" fill="#F8F1E7" />
      <circle cx="160" cy="80" r="48" fill="#F4DEC3" opacity="0.7" />
      <polygon points="168,26 124,86 156,86 146,134 198,70 166,70" fill="#C86D3B" />
      <circle cx="96" cy="50" r="6" fill="#1E5B4C" />
      <circle cx="226" cy="112" r="5" fill="#1E5B4C" />
    </>
  ),
  sunset_window: (
    <>
      <rect width="320" height="160" rx="16" fill="#F7EFE5" />
      <rect x="98" y="28" width="124" height="104" rx="12" fill="#FCE5C5" stroke="#1E5B4C" strokeWidth="4.5" />
      <circle cx="160" cy="82" r="24" fill="#E39D5C" />
      <path d="M100 104 Q160 88 220 104 L220 130 L100 130 Z" fill="#C86D3B" opacity="0.75" />
      <line x1="160" y1="28" x2="160" y2="132" stroke="#1E5B4C" strokeWidth="3.5" />
      <line x1="98" y1="80" x2="222" y2="80" stroke="#1E5B4C" strokeWidth="3.5" />
    </>
  ),
  clock_snooze: (
    <>
      <rect width="320" height="160" rx="16" fill="#F3F0EA" />
      <circle cx="144" cy="84" r="44" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="5" />
      <line x1="144" y1="84" x2="144" y2="56" stroke="#1E5B4C" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="144" y1="84" x2="168" y2="94" stroke="#C86D3B" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="144" cy="84" r="5" fill="#1E5B4C" />
      <path d="M202 64 H238 L224 52" fill="none" stroke="#C86D3B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M202 92 H252 L238 80" fill="none" stroke="#8AB8AA" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  label_peel: (
    <>
      <rect width="320" height="160" rx="16" fill="#EFF4F1" />
      <rect x="84" y="42" width="152" height="76" rx="12" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" />
      <path d="M196 42 L236 42 L236 82 Z" fill="#F4DEC3" />
      <path d="M196 42 L196 82 L236 82 Z" fill="#C86D3B" />
      <line x1="106" y1="72" x2="176" y2="72" stroke="#8AB8AA" strokeWidth="5" strokeLinecap="round" />
      <line x1="106" y1="92" x2="156" y2="92" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  book_stairs: (
    <>
      <rect width="320" height="160" rx="16" fill="#EEF4EF" />
      <rect x="56" y="106" width="64" height="22" rx="6" fill="#8AB8AA" />
      <rect x="114" y="80" width="72" height="22" rx="6" fill="#3D7B6B" />
      <rect x="176" y="54" width="84" height="22" rx="6" fill="#1E5B4C" />
      <circle cx="238" cy="36" r="10" fill="#C86D3B" />
      <path d="M68 96 L124 70 L186 44" fill="none" stroke="#C86D3B" strokeWidth="3" strokeDasharray="5 5" />
    </>
  ),
  scroll_quill: (
    <>
      <rect width="320" height="160" rx="16" fill="#F5F2EA" />
      <rect x="84" y="34" width="114" height="92" rx="10" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" />
      <line x1="104" y1="58" x2="176" y2="58" stroke="#1E5B4C" strokeWidth="4" strokeLinecap="round" />
      <line x1="104" y1="76" x2="168" y2="76" stroke="#8AB8AA" strokeWidth="4" strokeLinecap="round" />
      <line x1="104" y1="94" x2="152" y2="94" stroke="#8AB8AA" strokeWidth="4" strokeLinecap="round" />
      <path d="M238 38 C216 44 202 64 198 92 L226 84 C238 70 244 52 238 38 Z" fill="#C86D3B" />
      <line x1="186" y1="108" x2="218" y2="62" stroke="#1E5B4C" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  ticket_check: (
    <>
      <rect width="320" height="160" rx="16" fill="#EDF4F0" />
      <rect x="66" y="42" width="188" height="76" rx="14" fill="#FFFFFF" stroke="#1E5B4C" strokeWidth="4" />
      <line x1="184" y1="42" x2="184" y2="118" stroke="#C7DCD5" strokeWidth="3" strokeDasharray="6 6" />
      <line x1="88" y1="68" x2="160" y2="68" stroke="#1E5B4C" strokeWidth="5" strokeLinecap="round" />
      <line x1="88" y1="90" x2="140" y2="90" stroke="#8AB8AA" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="218" cy="80" r="20" fill="#1E5B4C" />
      <path d="M209 80 l6 6 l13 -13" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  multi_tool: (
    <>
      <rect width="320" height="160" rx="16" fill="#EFF3F0" />
      <rect x="116" y="66" width="88" height="32" rx="14" fill="#1E5B4C" />
      <path d="M132 66 L96 34 L116 30 L146 66 Z" fill="#C86D3B" />
      <path d="M188 66 L224 36 L236 52 L196 74 Z" fill="#4D8A78" />
      <path d="M142 98 L108 128 L128 134 L158 98 Z" fill="#8AB8AA" />
      <circle cx="136" cy="82" r="5" fill="#F7F5F0" />
      <circle cx="184" cy="82" r="5" fill="#E39D5C" />
    </>
  ),
  mountain_path: (
    <>
      <rect width="320" height="160" rx="16" fill="#F3F5EE" />
      <circle cx="242" cy="40" r="18" fill="#F4DEC3" />
      <polygon points="48,136 146,42 232,136" fill="#3D7B6B" />
      <polygon points="146,42 184,84 128,84" fill="#EDF5F1" />
      <polygon points="154,136 226,64 292,136" fill="#1E5B4C" opacity="0.88" />
      <path d="M88 136 Q132 114 118 98 T146 68" fill="none" stroke="#E39D5C" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="6 5" />
      <circle cx="146" cy="42" r="6" fill="#C86D3B" />
    </>
  ),
};

export const SCENE_COUNT = Object.keys(SCENES).length;

export default function SceneArt({ sceneKey, caption, masked = false, onToggleMask }) {
  const artwork = SCENES[sceneKey] || SCENES.constellation;
  return (
    <figure className={`scene-art ${masked ? 'scene-art--masked' : ''}`}>
      <div className="scene-art__canvas">
        <svg viewBox="0 0 320 160" role="img" aria-label={masked ? '情景插画已遮罩自测中' : caption || '原创词境插画'}>
          {artwork}
        </svg>
        {masked ? (
          <div className="scene-art__mask">
            <span>已隐藏情景插画 · 专注检验单词本身</span>
            {onToggleMask ? (
              <button type="button" className="btn btn--subtle btn--sm" onClick={onToggleMask}>
                显示情景提示
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      {caption && !masked ? <figcaption className="scene-art__caption">{caption}</figcaption> : null}
    </figure>
  );
}
