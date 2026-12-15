import React from "react";
import { C, FONT, named } from "./theme";

// A library of flat illustrated objects and icons, each drawn in a 200 x 200 box centred on (100, 100).
// <Thing type="packet" label="NIRMA" x={540} y={900} size={420} /> draws it centred at x, y.
// `label` is printed on the object where it makes sense (packet, price tag, phone screen, calendar ...).

const O = { stroke: C.forest, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const Txt = ({ x, y, s, c = C.forest, w = 800, children, anchor = "middle", maxW }: any) => {
  const str = String(children ?? "");
  let size = s;
  if (maxW) size = Math.min(s, maxW / Math.max(1, str.length * 0.6));
  return <text x={x} y={y} fontFamily={FONT} fontWeight={w} fontSize={size} fill={c} textAnchor={anchor} dominantBaseline="middle">{str}</text>;
};

type P = { label?: string; sub?: string; color?: string; t?: number };

const D: Record<string, (p: P) => React.ReactNode> = {
  shop: ({ label, color }) => (<g>
    <rect x={30} y={70} width={140} height={110} fill={C.paper} {...O} />
    <path d="M22 70 L40 38 L160 38 L178 70 Z" fill={named(color, C.leaf)} {...O} />
    {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${40 + i * 24} 38 L${34 + i * 29} 70`} stroke={C.cream} strokeWidth={8} />)}
    <rect x={45} y={95} width={50} height={85} fill={C.deep} {...O} />
    <rect x={108} y={95} width={48} height={40} fill={C.sky} {...O} />
    {label && <><rect x={44} y={8} width={112} height={28} rx={6} fill={C.forest} /><Txt x={100} y={23} s={18} c={C.cream} maxW={104}>{label}</Txt></>}
  </g>),
  factory: () => (<g>
    <path d="M20 180 L20 90 L60 115 L60 90 L100 115 L100 90 L140 115 L140 60 L170 60 L170 180 Z" fill={C.paper} {...O} />
    <rect x={142} y={30} width={22} height={32} fill={C.mid} {...O} />
    {[40, 80, 120].map((x) => <rect key={x} x={x - 10} y={135} width={22} height={22} fill={C.sky} {...O} />)}
  </g>),
  house: () => (<g>
    <path d="M30 95 L100 35 L170 95" fill="none" {...O} strokeWidth={8} />
    <rect x={45} y={92} width={110} height={88} fill={C.paper} {...O} />
    <rect x={88} y={128} width={26} height={52} fill={C.deep} {...O} />
    <rect x={55} y={110} width={24} height={22} fill={C.sky} {...O} /><rect x={122} y={110} width={24} height={22} fill={C.sky} {...O} />
  </g>),
  office: () => (<g>
    <rect x={50} y={25} width={100} height={155} fill={C.paper} {...O} />
    {[0, 1, 2, 3, 4].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={62 + c * 28} y={38 + r * 26} width={18} height={16} fill={C.sky} stroke={C.forest} strokeWidth={3} />))}
    <rect x={88} y={160} width={24} height={20} fill={C.deep} {...O} />
  </g>),
  bank: ({ label }) => (<g>
    <path d="M20 70 L100 25 L180 70 Z" fill={C.paper} {...O} />
    {[40, 75, 110, 145].map((x) => <rect key={x} x={x} y={78} width={16} height={82} fill={C.cream} {...O} />)}
    <rect x={20} y={160} width={160} height={20} fill={C.deep} {...O} />
    <Txt x={100} y={55} s={22} maxW={70}>{label || "BANK"}</Txt>
  </g>),
  person: ({ color }) => (<g>
    <circle cx={100} cy={65} r={32} fill="#C98B5E" {...O} />
    <path d="M45 185 Q45 110 100 108 Q155 110 155 185 Z" fill={named(color, C.deep)} {...O} />
  </g>),
  chef: () => (<g>
    <circle cx={100} cy={78} r={30} fill="#C98B5E" {...O} />
    <path d="M65 52 Q60 18 85 25 Q100 5 115 25 Q140 18 135 52 Z" fill={C.white} {...O} />
    <path d="M45 185 Q45 118 100 116 Q155 118 155 185 Z" fill={C.white} {...O} />
  </g>),
  doctor: () => (<g>
    <circle cx={100} cy={65} r={32} fill="#B97C50" {...O} />
    <path d="M45 185 Q45 110 100 108 Q155 110 155 185 Z" fill={C.white} {...O} />
    <path d="M80 112 Q78 150 100 152 Q122 150 120 112" fill="none" stroke={C.mid} strokeWidth={6} />
    <rect x={118} y={140} width={22} height={22} fill={C.red} /><path d="M129 144 L129 158 M122 151 L136 151" stroke={C.white} strokeWidth={5} />
  </g>),
  phone: ({ label, sub }) => (<g>
    <rect x={55} y={10} width={90} height={180} rx={16} fill={C.ink} {...O} />
    <rect x={62} y={26} width={76} height={148} rx={6} fill={C.white} />
    {!label && <g>{[0, 1, 2, 3, 4, 5].map((r) => [0, 1, 2, 3, 4, 5].map((c) => ((r * 7 + c * 3 + r * c) % 3 !== 0 || (r < 2 && c < 2) || (r > 3 && c < 2) || (r < 2 && c > 3)) ?
      <rect key={`${r}${c}`} x={70 + c * 10} y={52 + r * 10} width={9} height={9} fill={C.forest} /> : null))}
      <Txt x={100} y={130} s={16}>UPI</Txt><Txt x={100} y={152} s={11} w={600}>{sub || "Scan & pay"}</Txt></g>}
    {label && <><Txt x={100} y={80} s={26} c={C.leaf} maxW={70}>{label}</Txt>{sub && <Txt x={100} y={120} s={13} w={600} maxW={70}>{sub}</Txt>}
      <circle cx={100} cy={150} r={12} fill={C.leaf} /><path d="M94 150 L99 155 L107 145" stroke={C.white} strokeWidth={4} fill="none" /></>}
  </g>),
  oldphone: () => (<g>
    <rect x={62} y={20} width={76} height={165} rx={22} fill="#3C4A57" {...O} />
    <rect x={74} y={38} width={52} height={44} rx={4} fill="#A9C7A0" stroke={C.forest} strokeWidth={3} />
    {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={76 + c * 17} y={98 + r * 19} width={13} height={12} rx={3} fill="#C9D1D8" />))}
  </g>),
  laptop: ({ label }) => (<g>
    <rect x={40} y={45} width={120} height={85} rx={6} fill={C.ink} {...O} />
    <rect x={48} y={53} width={104} height={69} fill={C.sky} />
    <path d="M20 140 L180 140 L168 158 L32 158 Z" fill={C.sand} {...O} />
    {label && <Txt x={100} y={88} s={20} maxW={96}>{label}</Txt>}
  </g>),
  coin: ({ label }) => (<g>
    <circle cx={100} cy={100} r={70} fill={C.gold} {...O} /><circle cx={100} cy={100} r={52} fill="none" stroke="#B9831A" strokeWidth={5} />
    <Txt x={100} y={104} s={label && label.length > 2 ? 34 : 54} c="#7A5410" maxW={90}>{label || "₹"}</Txt>
  </g>),
  note: ({ label }) => (<g>
    <rect x={15} y={60} width={170} height={84} rx={6} fill="#9FC79A" {...O} />
    <circle cx={60} cy={102} r={22} fill="none" stroke={C.mid} strokeWidth={4} />
    <Txt x={130} y={102} s={34} c={C.forest} maxW={90}>{label || "₹500"}</Txt>
  </g>),
  notes: ({ label }) => (<g>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={20 + i * 3} y={110 - i * 14} width={160} height={70} rx={6} fill={i % 2 ? "#A8CFA2" : "#93BE8D"} {...O} />)}
    <rect x={90} y={64} width={30} height={84} fill={C.cream} {...O} />
    <Txt x={105} y={170} s={22} maxW={160}>{label || ""}</Txt>
  </g>),
  cashbox: () => (<g>
    <rect x={30} y={80} width={140} height={90} rx={8} fill={C.mid} {...O} />
    <path d="M30 80 L50 50 L150 50 L170 80" fill={C.deep} {...O} />
    <rect x={88} y={110} width={24} height={20} rx={4} fill={C.gold} {...O} />
  </g>),
  cart: () => (<g>
    <path d="M20 45 L45 45 L65 130 L160 130 L175 70 L52 70" fill="none" {...O} strokeWidth={8} />
    <circle cx={75} cy={160} r={14} fill={C.forest} /><circle cx={150} cy={160} r={14} fill={C.forest} />
  </g>),
  truck: () => (<g>
    <rect x={15} y={60} width={110} height={85} fill={C.paper} {...O} />
    <path d="M125 85 L160 85 L185 115 L185 145 L125 145 Z" fill={C.leaf} {...O} />
    <circle cx={50} cy={152} r={16} fill={C.forest} /><circle cx={155} cy={152} r={16} fill={C.forest} />
  </g>),
  scooter: () => (<g>
    <circle cx={45} cy={150} r={22} fill="none" {...O} strokeWidth={9} /><circle cx={155} cy={150} r={22} fill="none" {...O} strokeWidth={9} />
    <path d="M45 150 L80 150 Q95 110 135 112 L155 150" fill={C.leaf} {...O} />
    <path d="M135 112 L125 55 L105 55" fill="none" {...O} strokeWidth={8} /><rect x={70} y={100} width={45} height={14} rx={6} fill={C.forest} />
  </g>),
  cycle: () => (<g>
    <circle cx={50} cy={140} r={34} fill="none" {...O} strokeWidth={7} /><circle cx={150} cy={140} r={34} fill="none" {...O} strokeWidth={7} />
    <path d="M50 140 L85 80 L135 80 L150 140 M85 80 L100 140 L135 80 M80 68 L98 68 M135 80 L128 58 L145 58" fill="none" {...O} strokeWidth={6} />
  </g>),
  plane: ({ color }) => (<g>
    <path d="M15 105 Q20 88 60 88 L165 88 Q190 92 190 100 Q190 108 165 112 L60 112 Q20 112 15 105 Z" fill={C.white} {...O} />
    <path d="M90 92 L120 40 L138 40 L125 92 Z M90 108 L120 160 L138 160 L125 108 Z M30 92 L22 60 L36 60 L52 90" fill={named(color, C.red)} {...O} />
  </g>),
  car: ({ color }) => (<g>
    <path d="M20 130 L20 105 Q22 92 40 90 L60 60 Q66 52 80 52 L130 52 Q142 52 150 62 L170 90 Q185 92 185 108 L185 130 Z" fill={named(color, C.white)} {...O} />
    <path d="M66 88 L82 62 L105 62 L105 88 Z M115 88 L115 62 L135 62 L152 88 Z" fill={C.sky} {...O} />
    <circle cx={55} cy={135} r={18} fill={C.forest} /><circle cx={150} cy={135} r={18} fill={C.forest} />
  </g>),
  camera: () => (<g>
    <rect x={20} y={60} width={160} height={105} rx={14} fill="#3C4A57" {...O} />
    <rect x={55} y={42} width={50} height={22} rx={5} fill="#3C4A57" {...O} />
    <circle cx={100} cy={112} r={36} fill={C.ink} {...O} /><circle cx={100} cy={112} r={20} fill="#5E7D9A" />
    <rect x={142} y={72} width={22} height={12} rx={3} fill={C.gold} />
  </g>),
  packet: ({ label, sub, color }) => (<g>
    <path d="M40 30 L160 30 L168 180 L32 180 Z" fill={named(color, C.white)} {...O} />
    <path d="M40 30 L160 30 L156 48 L44 48 Z" fill={C.forest} opacity={0.15} />
    <ellipse cx={100} cy={105} rx={52} ry={36} fill={C.leaf} opacity={0.18} />
    <Txt x={100} y={100} s={34} maxW={110}>{label || ""}</Txt>
    {sub && <Txt x={100} y={150} s={20} c={C.red} maxW={110}>{sub}</Txt>}
  </g>),
  sachet: ({ label, sub }) => (<g>
    <path d="M55 20 L145 20 L145 180 L55 180 Z" fill={C.leaf} {...O} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${55 + i * 11.25} 20 l5.6 -8 l5.6 8 M${55 + i * 11.25} 180 l5.6 8 l5.6 -8`} fill={C.leaf} stroke={C.forest} strokeWidth={3} />)}
    <Txt x={100} y={85} s={26} c={C.cream} maxW={80}>{label || ""}</Txt>
    <circle cx={100} cy={135} r={26} fill={C.cream} {...O} /><Txt x={100} y={137} s={22} maxW={44}>{sub || "₹1"}</Txt>
  </g>),
  receipt: ({ label, sub }) => (<g>
    <path d="M45 15 L155 15 L155 175 l-11 10 l-11 -10 l-11 10 l-11 -10 l-11 10 l-11 -10 l-11 10 l-11 -10 l-11 10 l-11 -10 Z" fill={C.white} {...O} />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={60} y={40 + i * 18} width={i % 2 ? 60 : 80} height={6} rx={3} fill={C.sand} />)}
    <line x1={60} y1={135} x2={140} y2={135} stroke={C.forest} strokeWidth={3} strokeDasharray="5 4" />
    <Txt x={100} y={155} s={22} maxW={84}>{label || "TOTAL"}</Txt>
    {sub && <Txt x={100} y={28} s={12} w={600} maxW={84}>{sub}</Txt>}
  </g>),
  calendar: ({ label, sub }) => (<g>
    <rect x={30} y={35} width={140} height={145} rx={12} fill={C.white} {...O} />
    <path d="M30 47 Q30 35 42 35 L158 35 Q170 35 170 47 L170 75 L30 75 Z" fill={C.red} {...O} />
    <rect x={60} y={20} width={10} height={30} rx={5} fill={C.forest} /><rect x={130} y={20} width={10} height={30} rx={5} fill={C.forest} />
    <Txt x={100} y={57} s={20} c={C.white} maxW={120}>{sub || ""}</Txt>
    <Txt x={100} y={128} s={56} maxW={120}>{label || "1"}</Txt>
  </g>),
  price_tag: ({ label, color }) => (<g>
    <path d="M25 70 L70 25 L180 25 L180 115 L70 115 Z" transform="rotate(-12 100 70) translate(0 30)" fill={named(color, C.gold)} {...O} />
    <circle cx={60} cy={92} r={8} fill={C.cream} {...O} transform="rotate(-12 100 70)" />
    <g transform="rotate(-12 100 70)"><Txt x={122} y={102} s={34} maxW={100}>{label || "₹"}</Txt></g>
  </g>),
  chai: () => (<g>
    <path d="M55 70 L145 70 L135 175 L65 175 Z" fill="#E9F3F0" opacity={0.9} {...O} />
    <path d="M60 95 L140 95 L134 172 L66 172 Z" fill="#C68A4E" />
    {[80, 100, 120].map((x, i) => <path key={x} d={`M${x} 60 q-10 -14 0 -26 q10 -12 0 -26`} fill="none" stroke={C.grey} strokeWidth={4} opacity={0.7} />)}
  </g>),
  plate: () => (<g>
    <ellipse cx={100} cy={115} rx={88} ry={60} fill="#D9DEE2" {...O} />
    <ellipse cx={100} cy={112} rx={70} ry={45} fill="#EEF1F3" />
    <circle cx={70} cy={100} r={16} fill="#E0A526" stroke={C.forest} strokeWidth={3} /><circle cx={110} cy={92} r={16} fill="#C0392B" stroke={C.forest} strokeWidth={3} />
    <circle cx={138} cy={118} r={16} fill={C.leaf} stroke={C.forest} strokeWidth={3} /><ellipse cx={95} cy={130} rx={26} ry={14} fill={C.white} stroke={C.forest} strokeWidth={3} />
  </g>),
  ledger: ({ label }) => (<g>
    <rect x={35} y={25} width={130} height={155} rx={8} fill="#5E211C" {...O} />
    <rect x={50} y={25} width={115} height={155} rx={6} fill="#7B2D26" {...O} />
    <rect x={70} y={60} width={75} height={40} rx={4} fill={C.cream} {...O} />
    <Txt x={107} y={81} s={18} maxW={66}>{label || "KHATA"}</Txt>
  </g>),
  box: ({ label }) => (<g>
    <path d="M30 70 L100 40 L170 70 L170 160 L100 190 L30 160 Z" fill="#C9A06B" {...O} />
    <path d="M30 70 L100 100 L170 70 M100 100 L100 190" fill="none" {...O} />
    <Txt x={65} y={130} s={18} maxW={60}>{label || ""}</Txt>
  </g>),
  sack: ({ label }) => (<g>
    <path d="M55 45 Q100 30 145 45 L160 170 Q100 190 40 170 Z" fill="#D9C79A" {...O} />
    <path d="M60 45 Q100 60 140 45" fill="none" {...O} />
    <Txt x={100} y={120} s={24} maxW={90}>{label || ""}</Txt>
  </g>),
  tiffin: () => (<g>
    {[0, 1, 2].map((i) => <rect key={i} x={50} y={70 + i * 36} width={100} height={34} rx={8} fill="#C9D1D8" {...O} />)}
    <path d="M60 70 Q60 25 100 25 Q140 25 140 70" fill="none" {...O} strokeWidth={8} />
  </g>),
  jar: ({ label }) => (<g>
    <rect x={60} y={25} width={80} height={22} rx={5} fill={C.red} {...O} />
    <path d="M55 50 L145 50 L150 175 L50 175 Z" fill="#F2E3C2" {...O} />
    <Txt x={100} y={115} s={22} maxW={80}>{label || ""}</Txt>
  </g>),
  shield: ({ label }) => (<g>
    <path d="M100 20 L170 45 Q170 140 100 185 Q30 140 30 45 Z" fill={C.leaf} {...O} />
    <path d="M70 100 L92 122 L135 75" fill="none" stroke={C.cream} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    {label && <Txt x={100} y={160} s={18} c={C.cream} maxW={70}>{label}</Txt>}
  </g>),
  doc: ({ label, sub }) => (<g>
    <path d="M45 15 L130 15 L160 45 L160 185 L45 185 Z" fill={C.white} {...O} />
    <path d="M130 15 L130 45 L160 45" fill="none" {...O} />
    <Txt x={100} y={70} s={24} maxW={100}>{label || ""}</Txt>
    {[0, 1, 2].map((i) => <rect key={i} x={62} y={95 + i * 18} width={80} height={6} rx={3} fill={C.sand} />)}
    {sub && <Txt x={100} y={165} s={14} w={700} c={C.red} maxW={100}>{sub}</Txt>}
  </g>),
  clock: () => (<g>
    <circle cx={100} cy={100} r={75} fill={C.white} {...O} strokeWidth={8} />
    <path d="M100 100 L100 50 M100 100 L135 118" stroke={C.forest} strokeWidth={8} strokeLinecap="round" />
  </g>),
  chart_up: () => (<g>
    <path d="M25 175 L25 25 M25 175 L180 175" {...O} fill="none" />
    <path d="M40 150 L80 115 L110 130 L165 55" fill="none" stroke={C.leaf} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M140 52 L168 50 L166 78" fill="none" stroke={C.leaf} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
  </g>),
  chart_down: () => (<g>
    <path d="M25 175 L25 25 M25 175 L180 175" {...O} fill="none" />
    <path d="M40 55 L80 90 L110 75 L165 150" fill="none" stroke={C.red} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M140 152 L168 154 L166 126" fill="none" stroke={C.red} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
  </g>),
  warning: () => (<g>
    <path d="M100 25 L180 170 L20 170 Z" fill={C.gold} {...O} strokeWidth={8} />
    <path d="M100 75 L100 125" stroke={C.forest} strokeWidth={14} strokeLinecap="round" /><circle cx={100} cy={148} r={8} fill={C.forest} />
  </g>),
  check: () => (<g><circle cx={100} cy={100} r={78} fill={C.leaf} {...O} />
    <path d="M62 102 L90 130 L142 72" fill="none" stroke={C.cream} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" /></g>),
  cross: () => (<g><circle cx={100} cy={100} r={78} fill={C.red} {...O} />
    <path d="M70 70 L130 130 M130 70 L70 130" stroke={C.cream} strokeWidth={16} strokeLinecap="round" /></g>),
  question: () => (<g><circle cx={100} cy={100} r={78} fill={C.gold} {...O} /><Txt x={100} y={106} s={100}>?</Txt></g>),
  handshake: () => (<g>
    <path d="M15 95 L60 70 L100 90 L140 70 L185 95 L150 135 Q125 150 100 135 Q75 150 50 135 Z" fill="#C98B5E" {...O} />
    <path d="M60 70 L95 110 M140 70 L105 110" fill="none" {...O} />
  </g>),
  bulb: () => (<g>
    <path d="M100 20 Q160 22 160 80 Q160 110 130 135 L130 155 L70 155 L70 135 Q40 110 40 80 Q40 22 100 20 Z" fill={C.gold} {...O} />
    <rect x={72} y={158} width={56} height={22} rx={6} fill={C.grey} {...O} />
  </g>),
  rupee: () => (<g><circle cx={100} cy={100} r={78} fill={C.leaf} {...O} /><Txt x={100} y={108} s={96} c={C.cream}>₹</Txt></g>),
  scissors: () => (<g>
    <circle cx={60} cy={150} r={22} fill="none" {...O} strokeWidth={8} /><circle cx={140} cy={150} r={22} fill="none" {...O} strokeWidth={8} />
    <path d="M72 132 L145 30 M128 132 L55 30" stroke={C.grey} strokeWidth={12} strokeLinecap="round" />
  </g>),
  printer: () => (<g>
    <rect x={60} y={20} width={80} height={50} fill={C.white} {...O} />
    <rect x={25} y={65} width={150} height={75} rx={10} fill="#C9D1D8" {...O} />
    <rect x={55} y={120} width={90} height={60} fill={C.white} {...O} />
    {[0, 1, 2].map((i) => <rect key={i} x={68} y={135 + i * 13} width={64} height={5} rx={2} fill={C.sand} />)}
  </g>),
  lpg: () => (<g>
    <rect x={70} y={20} width={60} height={30} rx={6} fill={C.grey} {...O} />
    <path d="M45 60 Q45 45 65 45 L135 45 Q155 45 155 60 L155 170 Q155 185 135 185 L65 185 Q45 185 45 170 Z" fill={C.red} {...O} />
    <rect x={45} y={95} width={110} height={18} fill={C.white} opacity={0.85} />
  </g>),
  milk: ({ label }) => (<g>
    <path d="M50 40 L150 40 L160 170 Q100 190 40 170 Z" fill={C.white} {...O} />
    <path d="M50 40 L150 40 L100 20 Z" fill={C.white} {...O} />
    <path d="M45 110 Q100 90 155 110 L158 150 Q100 170 42 150 Z" fill="#2F6FB0" />
    <Txt x={100} y={132} s={20} c={C.white} maxW={100}>{label || "MILK"}</Txt>
  </g>),
  star: () => (<path d="M100 18 L124 72 L182 76 L137 113 L152 170 L100 138 L48 170 L63 113 L18 76 L76 72 Z" fill={C.gold} {...O} />),
  lock: () => (<g><path d="M60 90 L60 60 Q60 25 100 25 Q140 25 140 60 L140 90" fill="none" {...O} strokeWidth={14} />
    <rect x={40} y={88} width={120} height={95} rx={14} fill={C.gold} {...O} /><circle cx={100} cy={130} r={12} fill={C.forest} /></g>),
  megaphone: () => (<g>
    <path d="M30 80 L80 80 L160 35 L160 165 L80 120 L30 120 Z" fill={C.leaf} {...O} />
    <path d="M60 120 L75 170 L95 170 L88 120" fill={C.forest} />
  </g>),
  fire: () => (<g>
    <path d="M100 15 Q130 60 145 80 Q175 125 150 160 Q130 188 100 188 Q70 188 50 160 Q25 125 60 85 Q65 115 85 120 Q75 70 100 15 Z" fill="#E8742A" {...O} />
    <path d="M100 95 Q125 130 118 155 Q110 175 100 175 Q85 175 80 158 Q76 135 100 95 Z" fill={C.gold} />
  </g>),
  trophy: () => (<g>
    <path d="M60 25 L140 25 L135 95 Q130 125 100 128 Q70 125 65 95 Z" fill={C.gold} {...O} />
    <path d="M62 40 Q25 40 30 70 Q35 95 66 95 M138 40 Q175 40 170 70 Q165 95 134 95" fill="none" {...O} />
    <rect x={90} y={128} width={20} height={30} fill={C.gold} {...O} /><rect x={60} y={158} width={80} height={22} rx={5} fill={C.deep} {...O} />
  </g>),
  heart: () => (<path d="M100 175 Q20 120 25 70 Q30 30 70 30 Q92 30 100 55 Q108 30 130 30 Q170 30 175 70 Q180 120 100 175 Z" fill={C.red} {...O} />),
  signboard: ({ label, sub }) => (<g>
    <rect x={10} y={45} width={180} height={80} rx={10} fill={C.forest} {...O} />
    <Txt x={100} y={sub ? 76 : 86} s={34} c={C.cream} maxW={160}>{label || ""}</Txt>
    {sub && <Txt x={100} y={108} s={16} c={C.lime} w={700} maxW={160}>{sub}</Txt>}
    <path d="M45 125 L45 185 M155 125 L155 185" stroke={C.forest} strokeWidth={9} />
  </g>),
  shutter: () => (<g>
    <rect x={25} y={30} width={150} height={150} fill="#9AA3A8" {...O} />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <line key={i} x1={25} y1={45 + i * 15} x2={175} y2={45 + i * 15} stroke="#6E777C" strokeWidth={4} />)}
    <rect x={85} y={160} width={30} height={12} rx={3} fill={C.forest} />
  </g>),
  gst: ({ label }) => (<g>
    <path d="M45 15 L130 15 L160 45 L160 185 L45 185 Z" fill={C.white} {...O} />
    <rect x={60} y={40} width={70} height={34} rx={6} fill={C.deep} /><Txt x={95} y={58} s={22} c={C.cream}>{label || "GST"}</Txt>
    {[0, 1, 2, 3].map((i) => <rect key={i} x={62} y={95 + i * 18} width={i === 3 ? 50 : 80} height={6} rx={3} fill={C.sand} />)}
  </g>),
  cup: () => D.chai({}),
  stall: () => (<g>
    <path d="M30 40 Q100 5 170 40 Z" fill={C.red} {...O} />
    <path d="M100 30 L100 120" stroke={C.forest} strokeWidth={6} />
    <rect x={30} y={110} width={140} height={45} rx={6} fill="#C9A06B" {...O} />
    <circle cx={55} cy={170} r={16} fill={C.forest} /><circle cx={145} cy={170} r={16} fill={C.forest} />
  </g>),
};

export const THING_TYPES = Object.keys(D);

export const Thing = ({ type, x, y, size = 200, label, sub, color, rot = 0, opacity = 1, t = 0 }:
  { type: string; x: number; y: number; size?: number; label?: string; sub?: string; color?: string; rot?: number; opacity?: number; t?: number }) => {
  const draw = D[type] || D.box;
  const k = size / 200;
  if (opacity <= 0.001) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(-100 -100)`} opacity={opacity}>
      {draw({ label, sub, color, t })}
    </g>
  );
};
