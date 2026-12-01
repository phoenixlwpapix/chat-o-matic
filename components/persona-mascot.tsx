import { ADVENTURE_PERSONA_ID } from "@/lib/adventure";

const DROP_SHADOW_STYLE = {
  filter: "drop-shadow(0 6px 12px rgba(var(--shadow-color), 0.12))",
} as const;

function StudyBuddyMascot() {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      className="h-[98px] w-[138px] sm:h-[112px] sm:w-[158px]"
    >
      {/* 柔和云朵背景 */}
      <path
        d="M32 104C14 88 20 50 48 40C62 35 72 22 94 24C120 26 132 45 148 58C164 71 158 98 138 107C114 117 50 119 32 104Z"
        fill="var(--blob-bg)"
      />

      {/* 干净舒展的打招呼星芒与小星点 */}
      <path
        d="M128 24L134 16M136 31L146 26M139 40L148 40"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.88"
      />
      <path
        d="M37 31L39 36L44 38L39 40L37 45L35 40L30 38L35 36Z"
        fill="var(--qp-3-icon)"
        opacity="0.85"
      />
      <circle cx="33" cy="55" r="2.6" fill="var(--qp-2-icon)" opacity="0.55" />

      {/* 机身与头部 */}
      <g style={DROP_SHADOW_STYLE}>
        <path
          d="M90 36C90 27 90 23 90 19"
          stroke="var(--mascot-ear)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <circle cx="90" cy="15" r="8" fill="var(--accent-soft)" opacity="0.7" />
        <circle cx="90" cy="15" r="5.5" fill="var(--mascot-ear)" />
        <circle cx="88.3" cy="13.3" r="1.6" fill="#ffffff" opacity="0.75" />

        <rect x="43" y="52" width="15" height="30" rx="7.5" fill="var(--mascot-ear)" />
        <rect x="122" y="52" width="15" height="30" rx="7.5" fill="var(--mascot-ear)" />
        <line x1="47.5" y1="60" x2="47.5" y2="70" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
        <line x1="132.5" y1="60" x2="132.5" y2="70" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />

        <rect x="52" y="34" width="76" height="64" rx="28" fill="var(--mascot-shell)" />
        <path
          d="M52 72C52 86.36 63.64 98 78 98H102C116.36 98 128 86.36 128 72V76C128 90.36 116.36 100 102 100H78C63.64 100 52 90.36 52 76V72Z"
          fill="var(--mascot-shade)"
        />
        <path
          d="M68 41C73 39 81 38.5 88 38.5"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
        />

        <rect x="62" y="47" width="56" height="39" rx="17" fill="var(--mascot-face)" />
        <path
          d="M69 54C73 51.2 78.5 50.5 83 51"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.18"
        />
        <circle cx="88" cy="52" r="1.2" fill="#ffffff" opacity="0.18" />

        <path
          d="M74 66.5C74 61.5 82 61.5 82 66.5"
          stroke="var(--mascot-eye)"
          strokeWidth="3.1"
          strokeLinecap="round"
        />
        <path
          d="M98 66.5C98 61.5 106 61.5 106 66.5"
          stroke="var(--mascot-eye)"
          strokeWidth="3.1"
          strokeLinecap="round"
        />

        <ellipse cx="72" cy="73.5" rx="4.2" ry="2.4" fill="var(--mascot-cheek)" opacity="0.55" />
        <ellipse cx="108" cy="73.5" rx="4.2" ry="2.4" fill="var(--mascot-cheek)" opacity="0.55" />
        <path
          d="M86.5 73.5C88.5 76.2 91.5 76.2 93.5 73.5"
          stroke="var(--mascot-eye)"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.9"
        />

        <ellipse cx="62" cy="99" rx="13.5" ry="9.5" fill="var(--mascot-shell)" />
        <path
          d="M50 101C52.5 105.8 57.5 108 62.5 108C67.5 108 72 105.8 74.5 101C71.5 104 67 105.5 62.5 105.5C58 105.5 53 104 50 101Z"
          fill="var(--mascot-shade)"
        />
        <ellipse cx="118" cy="99" rx="13.5" ry="9.5" fill="var(--mascot-shell)" />
        <path
          d="M106 101C108.5 105.8 113.5 108 118.5 108C123.5 108 128 105.8 130.5 101C127.5 104 123 105.5 118.5 105.5C114 105.5 109 104 106 101Z"
          fill="var(--mascot-shade)"
        />
      </g>
    </svg>
  );
}

function MadScientistMascot() {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      className="h-[98px] w-[138px] sm:h-[112px] sm:w-[158px]"
    >
      {/* 实验薄荷雾云背景 */}
      <path
        d="M28 104C12 87 20 48 48 39C62 34 74 20 96 23C122 26 135 45 150 59C165 73 158 99 136 108C112 118 46 119 28 104Z"
        fill="var(--qp-2)"
      />

      {/* 漂浮原子环与气泡 */}
      <ellipse cx="36" cy="36" rx="11" ry="4.5" transform="rotate(-28 36 36)" stroke="var(--qp-2-icon)" strokeWidth="1.8" opacity="0.65" />
      <ellipse cx="36" cy="36" rx="11" ry="4.5" transform="rotate(32 36 36)" stroke="var(--qp-2-icon)" strokeWidth="1.8" opacity="0.65" />
      <circle cx="36" cy="36" r="2.4" fill="var(--accent)" />
      <circle cx="145" cy="68" r="4" fill="var(--qp-2-icon)" opacity="0.4" />
      <circle cx="151" cy="58" r="2.5" fill="var(--qp-2-icon)" opacity="0.6" />
      <circle cx="140" cy="59" r="2" fill="var(--qp-3-icon)" opacity="0.7" />

      <g style={DROP_SHADOW_STYLE}>
        {/* 双曲螺旋天线（灵感放电） */}
        <path
          d="M78 36C74 28 69 25 65 18"
          stroke="var(--qp-2-icon)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M102 36C106 28 111 25 115 18"
          stroke="var(--qp-2-icon)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <circle cx="64" cy="16" r="4.8" fill="var(--qp-3-icon)" />
        <circle cx="116" cy="16" r="4.8" fill="var(--accent)" />
        <path d="M84 19L88 15L92 19L96 15" stroke="var(--qp-3-icon)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />

        {/* 耳罩 */}
        <rect x="43" y="54" width="14" height="28" rx="7" fill="var(--qp-2-icon)" />
        <rect x="123" y="54" width="14" height="28" rx="7" fill="var(--qp-2-icon)" />

        {/* 头壳主体 */}
        <rect x="52" y="36" width="76" height="62" rx="27" fill="var(--mascot-shell)" />
        <path
          d="M52 72C52 86.36 63.64 98 78 98H102C116.36 98 128 86.36 128 72V76C128 90.36 116.36 100 102 100H78C63.64 100 52 90.36 52 76V72Z"
          fill="var(--mascot-shade)"
        />

        {/* 面罩屏 */}
        <rect x="62" y="49" width="56" height="37" rx="16" fill="var(--mascot-face)" />

        {/* 兴奋“灵光一闪”不对称大眼 + 星星眼 */}
        <circle cx="77" cy="66.5" r="5.2" fill="var(--mascot-eye)" />
        <circle cx="78.5" cy="65" r="2" fill="var(--mascot-face)" />
        <circle cx="75.5" cy="64.5" r="1.4" fill="#ffffff" />
        <path
          d="M103 61.5L104.8 65.2L108.8 66.8L104.8 68.4L103 72.2L101.2 68.4L97.2 66.8L101.2 65.2Z"
          fill="var(--qp-3-icon)"
        />
        <path
          d="M86 75.5C88.5 78.5 91.5 78.5 94 75.5"
          stroke="var(--mascot-eye)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* 额头大圆护目镜 */}
        <rect x="55" y="35" width="70" height="6" rx="3" fill="var(--qp-2-icon)" opacity="0.85" />
        <circle cx="76" cy="39" r="12" fill="var(--mascot-shell)" stroke="var(--qp-2-icon)" strokeWidth="3" />
        <circle cx="104" cy="39" r="12" fill="var(--mascot-shell)" stroke="var(--qp-2-icon)" strokeWidth="3" />
        <circle cx="76" cy="39" r="8.2" fill="var(--qp-2)" />
        <circle cx="104" cy="39" r="8.2" fill="var(--qp-3)" />
        <path d="M72 35.5L76.5 34" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <path d="M100 35.5L104.5 34" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />

        {/* 左手趴边 + 右手冒泡锥形瓶 */}
        <ellipse cx="60" cy="99" rx="13" ry="9" fill="var(--mascot-shell)" />
        <path
          d="M49 101C51.5 105.5 56 107.5 60.5 107.5C65 107.5 69.5 105.5 72 101C69 103.8 65 105 60.5 105C56 105 52 103.8 49 101Z"
          fill="var(--mascot-shade)"
        />

        {/* 冒泡实验锥形瓶 */}
        <path
          d="M126 76H134V83L142 98C143.5 101 141.4 105 138 105H122C118.6 105 116.5 101 118 98L126 83V76Z"
          fill="var(--mascot-shell)"
          stroke="var(--qp-2-icon)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M121.5 94H138.5L140.8 98.5C141.7 100.5 140.3 103 138 103H122C119.7 103 118.3 100.5 119.2 98.5L121.5 94Z"
          fill="var(--qp-2-icon)"
          opacity="0.82"
        />
        <rect x="124.5" y="74.5" width="11" height="3" rx="1.5" fill="var(--qp-2-icon)" />
        <circle cx="130" cy="99" r="1.6" fill="#ffffff" opacity="0.8" />
        <circle cx="134" cy="96.5" r="1.2" fill="#ffffff" opacity="0.8" />

        <ellipse cx="116" cy="99" rx="12" ry="8.5" fill="var(--mascot-shell)" />
      </g>
    </svg>
  );
}

function AdventureMascot() {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      className="h-[98px] w-[138px] sm:h-[112px] sm:w-[158px]"
    >
      {/* 晨星暖金云朵背景 */}
      <path
        d="M30 105C14 88 21 51 49 41C63 36 74 23 96 25C121 27 134 45 149 58C164 71 157 98 136 107C112 117 48 119 30 105Z"
        fill="var(--qp-3)"
      />

      {/* 弯月与星辰 */}
      <path
        d="M39 29C34.5 31 32 36 33.8 40.8C35.5 45.2 40.2 47.4 44.6 46C40.5 45.2 38.2 41.8 38.4 37.8C38.6 34.4 40.6 31.3 43.4 29.8C41.9 29.1 40.4 28.8 39 29Z"
        fill="var(--qp-3-icon)"
        opacity="0.9"
      />
      <path
        d="M143 26L145 31L150 33L145 35L143 40L141 35L136 33L141 31Z"
        fill="var(--qp-3-icon)"
        opacity="0.9"
      />
      <circle cx="151" cy="54" r="2.8" fill="var(--accent)" opacity="0.7" />
      <circle cx="31" cy="64" r="2.6" fill="var(--qp-3-icon)" opacity="0.6" />

      <g style={DROP_SHADOW_STYLE}>
        {/* 耳罩 */}
        <rect x="44" y="55" width="14" height="27" rx="7" fill="var(--qp-3-icon)" />
        <rect x="122" y="55" width="14" height="27" rx="7" fill="var(--qp-3-icon)" />

        {/* 头壳主体 */}
        <rect x="52" y="38" width="76" height="60" rx="27" fill="var(--mascot-shell)" />
        <path
          d="M52 72C52 86.36 63.64 98 78 98H102C116.36 98 128 86.36 128 72V76C128 90.36 116.36 100 102 100H78C63.64 100 52 90.36 52 76V72Z"
          fill="var(--mascot-shade)"
        />

        {/* 尖顶冒险家小帽 + 羽毛 + 星章 */}
        <path
          d="M49 46C61 39 119 39 131 46C133 47.2 132 50 129 50C115 45.5 65 45.5 51 50C48 50 47 47.2 49 46Z"
          fill="var(--qp-3-icon)"
        />
        <path
          d="M62 44C66 26 83 14 103 16C106 16.5 105 20.5 101 23C109 27 115 35 118 44Z"
          fill="var(--qp-3-icon)"
        />
        {/* 帽上小羽毛 */}
        <path
          d="M112 37C121 29 128 24 134 25C132 32 124 38 114 41Z"
          fill="var(--accent)"
        />
        {/* 帽带与星星徽章 */}
        <path d="M62 42C75 39 105 39 118 42" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
        <circle cx="90" cy="39" r="4" fill="var(--mascot-shell)" />

        {/* 面罩屏 */}
        <rect x="62" y="51" width="56" height="36" rx="16" fill="var(--mascot-face)" />

        {/* 亮晶晶充满好奇的探险眼神 */}
        <circle cx="78" cy="68" r="4.8" fill="var(--mascot-eye)" />
        <circle cx="102" cy="68" r="4.8" fill="var(--mascot-eye)" />
        <circle cx="79.5" cy="66.5" r="1.8" fill="var(--mascot-face)" />
        <circle cx="103.5" cy="66.5" r="1.8" fill="var(--mascot-face)" />
        <circle cx="76.3" cy="66" r="1.3" fill="#ffffff" />
        <circle cx="100.3" cy="66" r="1.3" fill="#ffffff" />
        <ellipse cx="71" cy="75" rx="3.8" ry="2.2" fill="var(--mascot-cheek)" opacity="0.55" />
        <ellipse cx="109" cy="75" rx="3.8" ry="2.2" fill="var(--mascot-cheek)" opacity="0.55" />
        <path
          d="M86.5 75C88.5 77.6 91.5 77.6 93.5 75"
          stroke="var(--mascot-eye)"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* 冒险小围巾 */}
        <path
          d="M66 93C75 98 105 98 114 93C117 95 117 101 112 103C102 106 78 106 68 103C63 101 63 95 66 93Z"
          fill="var(--accent)"
        />
        <path
          d="M95 100L103 111C104 112.5 101.5 114.5 99.5 113.5L90 104Z"
          fill="var(--accent)"
        />

        {/* 小手 + 金色小指南针 */}
        <ellipse cx="60" cy="100" rx="13" ry="8.8" fill="var(--mascot-shell)" />
        <ellipse cx="120" cy="100" rx="13" ry="8.8" fill="var(--mascot-shell)" />
        <circle cx="136" cy="95" r="9.5" fill="var(--mascot-shell)" stroke="var(--qp-3-icon)" strokeWidth="2.5" />
        <path d="M136 89.5L138.5 95L136 100.5L133.5 95Z" fill="var(--accent)" />
        <circle cx="136" cy="95" r="1.6" fill="var(--mascot-shell)" />
      </g>
    </svg>
  );
}

function PhilosophicalCatMascot() {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      className="h-[98px] w-[138px] sm:h-[112px] sm:w-[158px]"
    >
      {/* 柔紫思想云朵背景 */}
      <path
        d="M30 105C14 89 20 51 48 41C62 36 73 22 95 24C121 26 133 45 148 58C164 71 157 98 136 107C113 117 48 119 30 105Z"
        fill="var(--qp-4)"
      />

      {/* 哲学思考小泡泡 */}
      <circle cx="134" cy="40" r="3.5" fill="var(--qp-4-icon)" opacity="0.5" />
      <circle cx="143" cy="31" r="5.5" fill="var(--qp-4-icon)" opacity="0.38" />
      <path
        d="M148 16C144 16 141 18.8 141 22C141 25.2 144 28 148 28H156C159.5 28 162 25.5 162 22.5C162 19.8 160 17.6 157.3 17.2C156.2 14.5 153.5 13 150.5 13.5C149.4 13.7 148.5 14.6 148 16Z"
        fill="var(--mascot-shell)"
        opacity="0.9"
      />
      <circle cx="148.5" cy="22" r="1.4" fill="var(--qp-4-icon)" />
      <circle cx="153" cy="22" r="1.4" fill="var(--qp-4-icon)" />
      <circle cx="157.5" cy="22" r="1.4" fill="var(--qp-4-icon)" />

      <g style={DROP_SHADOW_STYLE}>
        {/* 翘起的一截可爱猫尾巴 */}
        <path
          d="M126 98C139 95 147 84 144 73C142 66 136 65 134 70"
          stroke="var(--mascot-shell)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M143.5 72.5C142 67 137 66 135 69.5"
          stroke="var(--qp-4-icon)"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* 圆润三角猫耳 */}
        <path
          d="M54 54L58 26C59 22 64 21 67 24L83 41Z"
          fill="var(--mascot-shell)"
        />
        <path
          d="M126 54L122 26C121 22 116 21 113 24L97 41Z"
          fill="var(--mascot-shell)"
        />
        {/* 粉橘内耳 */}
        <path d="M59 47L62 30L75 42Z" fill="var(--mascot-cheek)" opacity="0.55" />
        <path d="M121 47L118 30L105 42Z" fill="var(--mascot-cheek)" opacity="0.55" />

        {/* 圆润猫咪头部 */}
        <rect x="49" y="36" width="82" height="64" rx="32" fill="var(--mascot-shell)" />
        <path
          d="M49 72C49 87.5 61.5 100 77 100H103C118.5 100 131 87.5 131 72V76C131 91.5 118.5 102 103 102H77C61.5 102 49 91.5 49 76V72Z"
          fill="var(--mascot-shade)"
        />

        {/* 额头三道萌猫纹 */}
        <path d="M90 38V45M83 39.5L84.5 45M97 39.5L95.5 45" stroke="var(--qp-4-icon)" strokeWidth="2.4" strokeLinecap="round" opacity="0.45" />

        {/* 学者圆框眼镜 */}
        <circle cx="75" cy="67" r="11.5" fill="var(--qp-4)" fillOpacity="0.35" stroke="var(--qp-4-icon)" strokeWidth="2.4" />
        <circle cx="105" cy="67" r="11.5" fill="var(--qp-4)" fillOpacity="0.35" stroke="var(--qp-4-icon)" strokeWidth="2.4" />
        <path d="M86.5 67C88.5 65.5 91.5 65.5 93.5 67" stroke="var(--qp-4-icon)" strokeWidth="2.4" strokeLinecap="round" />

        {/* 慵懒睿智笑眼 */}
        <path d="M70 67.5C72.5 64 77.5 64 80 67.5" stroke="var(--mascot-face)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M100 67.5C102.5 64 107.5 64 110 67.5" stroke="var(--mascot-face)" strokeWidth="2.8" strokeLinecap="round" />

        {/* 小粉鼻、猫嘴与胡须 */}
        <path d="M88 73.5H92L90 76.2Z" fill="var(--mascot-cheek)" />
        <path
          d="M84 78.5C86 81 89 80 90 77.5C91 80 94 81 96 78.5"
          stroke="var(--mascot-face)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="67" cy="76" rx="4.2" ry="2.4" fill="var(--mascot-cheek)" opacity="0.45" />
        <ellipse cx="113" cy="76" rx="4.2" ry="2.4" fill="var(--mascot-cheek)" opacity="0.45" />
        <path d="M44 71L55 72.5M45 78L55 77" stroke="var(--mascot-face)" strokeWidth="1.9" strokeLinecap="round" opacity="0.45" />
        <path d="M136 71L125 72.5M135 78L125 77" stroke="var(--mascot-face)" strokeWidth="1.9" strokeLinecap="round" opacity="0.45" />

        {/* 两只软糯猫爪 */}
        <ellipse cx="64" cy="100" rx="13" ry="9" fill="var(--mascot-shell)" />
        <path d="M61 101V105M67 101V105" stroke="var(--mascot-shade)" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="116" cy="100" rx="13" ry="9" fill="var(--mascot-shell)" />
        <path d="M113 101V105M119 101V105" stroke="var(--mascot-shade)" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

function RoastMasterMascot() {
  return (
    <svg
      viewBox="0 0 180 128"
      fill="none"
      className="h-[98px] w-[138px] sm:h-[112px] sm:w-[158px]"
    >
      {/* 珊瑚暖橘活力云朵背景 */}
      <path
        d="M30 105C14 88 20 50 48 40C62 35 73 22 95 24C121 26 133 45 148 58C164 71 157 98 136 107C112 117 48 119 30 105Z"
        fill="var(--qp-1)"
      />

      {/* 俏皮吐槽感叹火花 */}
      <path
        d="M35 28L39 39M39.5 44.5L40 46"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M135 24L142 17M142 33L152 30"
        stroke="var(--accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.88"
      />
      <circle cx="151" cy="66" r="3" fill="var(--qp-3-icon)" opacity="0.7" />

      <g style={DROP_SHADOW_STYLE}>
        {/* 潮流耳机 */}
        <path
          d="M49 62C49 34 66 22 90 22C114 22 131 34 131 62"
          stroke="var(--accent)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <rect x="42" y="53" width="15" height="30" rx="7.5" fill="var(--accent)" />
        <rect x="123" y="53" width="15" height="30" rx="7.5" fill="var(--accent)" />
        <line x1="47" y1="61" x2="47" y2="73" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
        <line x1="133" y1="61" x2="133" y2="73" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />

        {/* 头壳主体 */}
        <rect x="52" y="36" width="76" height="62" rx="28" fill="var(--mascot-shell)" />
        <path
          d="M52 72C52 86.36 63.64 98 78 98H102C116.36 98 128 86.36 128 72V76C128 90.36 116.36 100 102 100H78C63.64 100 52 90.36 52 76V72Z"
          fill="var(--mascot-shade)"
        />

        {/* 面罩屏 */}
        <rect x="62" y="48" width="56" height="38" rx="17" fill="var(--mascot-face)" />

        {/* 酷酷半架墨镜 + 机灵歪嘴笑（嘴硬心软感） */}
        <rect x="66" y="57" width="21" height="14" rx="5.5" fill="var(--accent)" opacity="0.92" />
        <rect x="93" y="57" width="21" height="14" rx="5.5" fill="var(--accent)" opacity="0.92" />
        <line x1="87" y1="62" x2="93" y2="62" stroke="var(--accent)" strokeWidth="2.6" />
        {/* 镜片斜反光 */}
        <path d="M70 66L75 60M97 66L102 60" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        {/* 镜框上方挑起的俏皮眉眼 */}
        <path d="M71 53.5L81 55" stroke="var(--mascot-eye)" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M98 55L108 52.5" stroke="var(--mascot-eye)" strokeWidth="2.3" strokeLinecap="round" />
        {/* 嘴硬暖心歪嘴笑 */}
        <path
          d="M84 77C88.5 79.2 94.5 78.2 98 74.8"
          stroke="var(--mascot-eye)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* 左手趴边 + 右手复古脱口秀小话筒 */}
        <ellipse cx="62" cy="99" rx="13" ry="9" fill="var(--mascot-shell)" />
        <path
          d="M51 101C53.5 105.5 58 107.5 62.5 107.5C67 107.5 71.5 105.5 74 101C71 103.8 67 105 62.5 105C58 105 54 103.8 51 101Z"
          fill="var(--mascot-shade)"
        />

        {/* 迷你脱口秀话筒 */}
        <g transform="rotate(14 134 90)">
          <rect x="131.5" y="90" width="5" height="15" rx="2.5" fill="var(--mascot-face)" />
          <rect x="128" y="75" width="12" height="17" rx="6" fill="var(--qp-3-icon)" />
          <line x1="130.5" y1="80" x2="137.5" y2="80" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
          <line x1="130.5" y1="84" x2="137.5" y2="84" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        </g>

        <ellipse cx="118" cy="99" rx="12.5" ry="8.8" fill="var(--mascot-shell)" />
      </g>
    </svg>
  );
}

export function PersonaMascot({ personaId }: { personaId: string }) {
  return (
    <div
      className="inline-flex items-center justify-center transition-transform duration-300 ease-out hover:-translate-y-0.5"
      aria-hidden="true"
    >
      {personaId === "mad-scientist" ? (
        <MadScientistMascot />
      ) : personaId === ADVENTURE_PERSONA_ID ? (
        <AdventureMascot />
      ) : personaId === "philosophical-cat" ? (
        <PhilosophicalCatMascot />
      ) : personaId === "roast-master" ? (
        <RoastMasterMascot />
      ) : (
        <StudyBuddyMascot />
      )}
    </div>
  );
}
