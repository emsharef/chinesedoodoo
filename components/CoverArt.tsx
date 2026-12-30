import type { Motif } from '@/lib/covers'

// Paper-cut scenes: a sky, a moon, and one silhouette. Every picture uses the
// same four tones: sky, mid, dark, light.
type Tones = { sky: string; mid: string; dark: string; light: string }

const PLUM: Tones = { sky: '#4a4166', mid: '#352e4e', dark: '#1d182e', light: '#f6dcb4' }
const RED: Tones = { sky: '#b3182a', mid: '#86101f', dark: '#430713', light: '#ffd7a1' }
const JADE: Tones = { sky: '#2a736b', mid: '#1b524e', dark: '#0c2c2d', light: '#f1ecc9' }
const SEA: Tones = { sky: '#2f5a93', mid: '#1f3f6c', dark: '#0f2140', light: '#f9e2b0' }
const OCHRE: Tones = { sky: '#d0912f', mid: '#9c5c1d', dark: '#4b2712', light: '#fff1cd' }
const ROSE: Tones = { sky: '#c65f78', mid: '#8d3a5d', dark: '#42204a', light: '#ffe4cf' }

const Hills = ({ t, y = 300 }: { t: Tones; y?: number }) => (
    <>
        <path d={`M0 ${y} Q60 ${y - 45} 130 ${y - 8} T300 ${y - 30} V400 H0Z`} fill={t.mid} />
        <path d={`M0 ${y + 50} Q90 ${y + 10} 170 ${y + 42} T300 ${y + 30} V400 H0Z`} fill={t.dark} />
    </>
)
const Waves = ({ t, y = 320 }: { t: Tones; y?: number }) => (
    <>
        {[0, 1, 2].map((i) => (
            <path key={i} d={`M${-40 + i * 14} ${y + i * 26} ${'q20 -20 40 0 t40 0 '.repeat(5)} V400 H-40Z`} fill={i === 1 ? t.dark : t.mid} />
        ))}
    </>
)
const Moon = ({ t, x = 200, y = 120, r = 62 }: { t: Tones; x?: number; y?: number; r?: number }) => <circle cx={x} cy={y} r={r} fill={t.light} />
const Bat = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) => (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 0 q-6 -9 -14 -6 q-14 -14 -30 -2 q12 0 14 11 q9 -5 14 4 q7 -4 16 6 q9 -10 16 -6 q5 -9 14 -4 q2 -11 14 -11 q-16 -12 -30 2 q-8 -3 -14 6z" fill={fill} />
)

// `drop` lowers a scene so a two-line title clears it.
const SCENES: Record<Motif, { tones: Tones; drop?: number; draw: (t: Tones) => React.ReactNode }> = {
    window: {
        tones: PLUM,
        draw: (t) => (
            <>
                <path d="M0 214 L150 150 L300 214 V232 H0Z" fill={t.dark} />
                <rect x="0" y="232" width="300" height="168" fill={t.mid} />
                <rect x="66" y="246" width="168" height="154" fill={t.dark} />
                <rect x="76" y="256" width="148" height="144" fill={t.light} />
                <path d="M150 284 q15 -17 26 -3 q9 3 3 13 q8 24 -9 33 v9 q46 9 48 64 h-124 q3 -55 46 -64 v-10 q-15 -12 -5 -32 q4 -8 15 -10z" fill={RED.sky} />
                <path d="M113 256 V400 M187 256 V400 M76 304 H224 M76 352 H224" stroke={t.dark} strokeWidth="6" />
            </>
        ),
    },
    snake: {
        tones: JADE,
        drop: 36,
        draw: (t) => (
            <>
                <Moon t={t} x={186} y={150} r={78} />
                <Waves t={t} y={330} />
                <path d="M60 356 C190 372 258 316 190 280 C120 246 72 232 116 190 C146 162 196 176 200 142" fill="none" stroke={t.dark} strokeWidth="27" strokeLinecap="round" />
                <path d="M60 356 C190 372 258 316 190 280 C120 246 72 232 116 190 C146 162 196 176 200 142" fill="none" stroke={t.light} strokeWidth="3" strokeDasharray="3 12" strokeLinecap="round" />
                <path d="M182 146 q-2 -32 24 -44 q24 12 18 40 q-20 22 -42 4z" fill={t.dark} />
                <circle cx="211" cy="124" r="4" fill={t.light} />
                <path d="M212 102 q4 -16 0 -24 m0 10 q7 -4 10 -12" stroke={RED.sky} strokeWidth="4" fill="none" strokeLinecap="round" />
            </>
        ),
    },
    mountain: {
        tones: RED,
        drop: 36,
        draw: (t) => (
            <>
                <Moon t={t} x={196} y={136} r={70} />
                <path d="M0 330 L66 220 L98 262 L166 158 L228 268 L256 236 L300 312 V400 H0Z" fill={t.mid} />
                <path d="M118 172 L236 86" stroke={t.dark} strokeWidth="6" strokeLinecap="round" />
                <path d="M160 172 q-10 -30 6 -44 q-12 -2 -13 -14 q-9 0 -8 -8 q2 -8 9 -5 q4 -13 17 -12 q14 0 16 14 q8 -2 9 5 q0 8 -9 8 q-3 10 -10 12 l22 -10 5 9 -22 16 q4 14 -4 31z M156 160 q-22 6 -26 -10 q-2 -14 -14 -10" fill={t.dark} />
                <path d="M156 160 q-22 6 -26 -10 q-2 -14 -14 -10" fill="none" stroke={t.dark} strokeWidth="5" strokeLinecap="round" />
                <path d="M158 96 h28 l-3 -8 h-22z" fill={RED.sky} />
                <path d="M0 400 V346 q20 -26 48 -10 q14 -28 46 -12 q18 -26 46 0 q30 -20 48 8 q28 -20 52 4 q26 -18 60 6 V400Z" fill={t.dark} />
                <path d="M40 374 q16 -18 30 -2 q-6 12 -16 6 M190 368 q16 -18 30 -2 q-6 12 -16 6" stroke={t.light} strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
        ),
    },
    ship: {
        tones: SEA,
        drop: 32,
        draw: (t) => (
            <>
                <Moon t={t} x={190} y={140} r={74} />
                <path d="M74 312 H238 L214 354 H96Z M152 312 V132" fill={t.dark} stroke={t.dark} strokeWidth="6" />
                <path d="M158 146 Q226 188 222 246 H158Z M146 166 Q92 204 88 246 H146Z M158 256 H232 Q234 284 222 300 H158Z M146 256 H82 Q78 282 86 300 H146Z" fill={t.dark} />
                <path d="M152 118 h30 l-9 8 9 8 h-30z" fill={RED.sky} />
                <Waves t={t} y={340} />
            </>
        ),
    },
    castle: {
        tones: PLUM,
        draw: (t) => (
            <>
                <Moon t={t} x={176} y={150} r={86} />
                <path d="M0 400 L52 326 L96 300 V244 h-6 l18 -38 18 38 h-6 v24 h20 v-74 h-8 l24 -52 24 52 h-8 v74 h18 v-46 h-6 l18 -40 18 40 h-6 v84 l40 28 L300 362 V400Z" fill={t.dark} />
                <rect x="150" y="212" width="10" height="17" rx="5" fill={RED.sky} />
                <rect x="104" y="258" width="7" height="13" rx="3" fill={t.light} />
                <Bat x={96} y={118} s={0.95} fill={t.dark} />
                <Bat x={214} y={94} s={0.6} fill={t.dark} />
                <Bat x={236} y={162} s={0.42} fill={t.light} />
            </>
        ),
    },
    island: {
        tones: SEA,
        drop: 36,
        draw: (t) => (
            <>
                <Moon t={t} x={206} y={120} r={46} />
                <path d="M52 344 L82 290 L98 286 V232 h12 v-10 h12 v10 h14 v-10 h12 v10 h14 v-10 h12 v10 h12 V262 h34 v26 L254 344Z" fill={t.dark} />
                <rect x="124" y="250" width="8" height="15" fill={t.light} />
                <Waves t={t} y={338} />
                <path d="M40 338 h50 l-10 16 h-30z" fill={RED.sky} />
                <path d="M62 338 v-22 m-6 0 a7 7 0 1 1 12 0" stroke={t.light} strokeWidth="7" fill="none" strokeLinecap="round" />
            </>
        ),
    },
    door: {
        tones: JADE,
        draw: (t) => (
            <>
                <rect x="0" y="0" width="300" height="400" fill={t.mid} />
                <rect x="70" y="140" width="160" height="260" fill={t.dark} />
                <rect x="84" y="154" width="132" height="246" fill={t.sky} />
                <path d="M150 226 a24 24 0 0 1 13 44 l11 56 h-48 l11 -56 a24 24 0 0 1 13 -44z" fill={t.light} />
                <path d="M126 326 h48 l72 74 h-192z" fill={t.light} opacity=".85" />
                <path d="M174 326 q30 10 14 28 q-24 14 0 26 q16 8 6 20" stroke={RED.sky} strokeWidth="8" fill="none" strokeLinecap="round" />
            </>
        ),
    },
    hat: {
        tones: OCHRE,
        draw: (t) => (
            <>
                <Moon t={t} x={170} y={196} r={98} />
                <path d="M110 220 L116 118 q54 -16 108 0 L230 220 q34 4 36 16 q-96 32 -192 0 q2 -12 36 -16z" fill={t.dark} />
                <path d="M111 206 q59 18 118 0 l1 18 q-60 18 -120 0z" fill={RED.sky} />
                <circle cx="198" cy="286" r="21" fill="none" stroke={t.dark} strokeWidth="7" />
                <path d="M214 302 Q232 344 216 400" stroke={t.dark} strokeWidth="3" fill="none" />
                <path d="M34 400 q18 -66 84 -72 l32 34 32 -34 q66 6 84 72z" fill={t.dark} />
            </>
        ),
    },
    shadow: {
        tones: PLUM,
        drop: 12,
        draw: (t) => (
            <>
                <rect x="0" y="0" width="300" height="400" fill={t.sky} />
                <path d="M0 344 H300 V400 H0Z" fill={t.dark} />
                <path d="M194 104 q36 2 36 42 q-2 20 -14 30 q58 14 60 90 v78 h-172 v-70 q2 -82 60 -98 q-12 -12 -12 -30 q0 -40 42 -42z M160 114 l-6 -26 22 16z M222 112 l12 -22 2 30z" fill={t.mid} />
                <circle cx="182" cy="146" r="5" fill={RED.sky} /><circle cx="208" cy="146" r="5" fill={RED.sky} />
                <path d="M80 238 a17 17 0 1 1 1 0 q30 6 28 44 v38 h-10 v52 h-37 v-52 h-10 v-38 q0 -38 28 -44z M58 200 h44 M66 198 v-20 h28 v20z" fill={t.light} stroke={t.light} strokeWidth="4" />
            </>
        ),
    },
    road: {
        tones: PLUM,
        draw: (t) => (
            <>
                <Moon t={t} x={214} y={112} r={42} />
                <path d="M0 270 V206 h34 v-34 h30 v50 h24 v-76 h38 v90 h26 v-46 h36 v30 h30 v-52 h34 v44 h48 V280 H0Z" fill={t.mid} />
                {[[44, 186], [100, 164], [108, 186], [166, 206], [232, 186], [16, 222], [270, 222]].map(([x, y]) => <rect key={x} x={x} y={y} width="8" height="11" fill={t.light} />)}
                <path d="M0 272 H300 V400 H0Z" fill={t.dark} />
                <path d="M136 272 h28 L270 400 H30Z" fill={t.mid} />
                <path d="M150 284 v14 M150 380 v20" stroke={t.light} strokeWidth="5" />
                <path d="M110 334 q2 -26 16 -28 h48 q14 2 16 28 q10 4 10 14 v22 h-100 v-22 q0 -10 10 -14z" fill={RED.sky} />
                <path d="M122 330 l8 -16 h40 l8 16z" fill={t.dark} /><rect x="134" y="294" width="32" height="12" rx="3" fill={t.light} />
                <circle cx="116" cy="350" r="8" fill={t.light} /><circle cx="184" cy="350" r="8" fill={t.light} />
            </>
        ),
    },
    forest: {
        tones: JADE,
        draw: (t) => (
            <>
                <Moon t={t} x={166} y={150} r={76} />
                <Hills t={t} y={320} />
                <path d="M96 0 V400 h20 V0Z M206 0 V400 h16 V0Z" fill={t.mid} />
                <path d="M18 0 q14 200 -6 400 h46 q-14 -200 -2 -400z M252 0 q-10 220 8 400 h40 V0z M46 130 q40 -14 52 -52 l6 4 q-10 48 -56 66z M256 176 q-42 -8 -56 -44 l6 -4 q18 30 52 34z" fill={t.dark} />
                <path d="M158 352 a9 9 0 1 1 1 0 q15 4 16 38 h-33 q1 -34 16 -38z" fill={RED.sky} />
            </>
        ),
    },
    sword: {
        tones: RED,
        drop: 24,
        draw: (t) => (
            <>
                <Moon t={t} x={166} y={176} r={92} />
                <Hills t={t} y={336} />
                <g transform="rotate(18 166 210)">
                    <path d="M158 80 q8 -22 16 0 V268 h-16z" fill={t.dark} /><path d="M166 84 V264" stroke={t.light} strokeWidth="2" />
                    <rect x="136" y="266" width="60" height="11" rx="5" fill={t.dark} /><rect x="159" y="276" width="14" height="50" rx="4" fill={t.mid} />
                    <circle cx="166" cy="332" r="9" fill={t.dark} />
                </g>
            </>
        ),
    },
    lute: {
        tones: SEA,
        drop: 34,
        draw: (t) => (
            <>
                <Moon t={t} x={160} y={196} r={102} />
                <Waves t={t} y={346} />
                <g transform="rotate(24 160 230)">
                    <path d="M150 96 h20 v84 q48 34 44 94 q-6 48 -54 48 t-54 -48 q-4 -60 44 -94z" fill={t.dark} />
                    <path d="M150 96 q-6 -26 18 -30 l6 10 q-12 4 -4 20z" fill={t.dark} />
                    <path d="M154 104 V298 M160 104 V298 M166 104 V298" stroke={t.light} strokeWidth="1.5" /><rect x="138" y="292" width="44" height="8" rx="3" fill={RED.sky} />
                    <path d="M126 240 q8 -14 14 0 M180 240 q8 -14 14 0" stroke={t.light} strokeWidth="3" fill="none" />
                </g>
            </>
        ),
    },
    puppet: {
        tones: OCHRE,
        draw: (t) => (
            <>
                <Moon t={t} x={170} y={190} r={96} />
                <path d="M108 0 V230 M150 0 V140 M206 0 V262" stroke={t.dark} strokeWidth="2" />
                <path d="M118 150 q32 -26 60 0 q8 16 6 28 h64 q8 6 0 13 h-64 q-2 34 -36 36 q-36 -2 -38 -40 q-2 -24 8 -37z" fill={t.dark} />
                <path d="M108 148 L156 82 L190 146 q-40 -16 -82 2z" fill={RED.sky} /><circle cx="166" cy="172" r="5" fill={t.light} />
                <path d="M110 236 h72 l22 26 -8 14 -18 -16 V336 h-56 V262 L96 240 l4 -12z" fill={t.dark} />
                <path d="M122 336 h18 V392 h-22z M154 336 h18 l4 56 h-20z" fill={t.mid} />
            </>
        ),
    },
    windmill: {
        tones: OCHRE,
        draw: (t) => (
            <>
                <Moon t={t} x={186} y={148} r={78} />
                <Hills t={t} y={322} />
                <path d="M152 184 h52 l20 158 h-92z M146 186 q32 -48 64 0z" fill={t.dark} /><path d="M170 342 v-30 a9 9 0 0 1 18 0 v30z" fill={t.light} />
                <g transform="rotate(20 178 182)" fill={t.mid} stroke={t.dark} strokeWidth="4">
                    <path d="M178 182 V72 h24 V160z M178 182 H288 v24 H200z M178 182 V292 h-24 V204z M178 182 H68 v-24 H156z" />
                </g>
                <path d="M40 366 l6 -30 h22 l12 -12 8 4 -4 12 -6 2 v24 h-6 v-16 h-18 l-4 16z M54 336 v-16 a5 5 0 1 1 6 0 v16z M60 326 L112 296" fill={RED.sky} stroke={RED.sky} strokeWidth="3" />
            </>
        ),
    },
    eye: {
        tones: RED,
        draw: (t) => (
            <>
                <path d="M16 226 Q150 100 284 226 Q150 352 16 226Z" fill={t.light} />
                <circle cx="150" cy="226" r="56" fill={t.mid} /><circle cx="150" cy="226" r="28" fill={t.dark} /><circle cx="168" cy="206" r="9" fill={t.light} />
                <path d="M40 188 L18 158 M84 156 L70 120 M150 140 V102 M216 156 L230 120 M260 188 L282 158" stroke={t.dark} strokeWidth="9" strokeLinecap="round" />
                {[[70, 340], [104, 366], [140, 348], [182, 372], [216, 344], [48, 380], [244, 378], [160, 390]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={t.light} />)}
            </>
        ),
    },
    lantern: {
        tones: PLUM,
        draw: (t) => (
            <>
                <circle cx="166" cy="216" r="126" fill={t.mid} />
                <path d="M0 40 Q150 66 300 24" stroke={t.dark} strokeWidth="6" fill="none" /><path d="M166 50 V136" stroke={t.dark} strokeWidth="4" />
                <path d="M136 136 h60 v12 h-60z M136 286 h60 v12 h-60z" fill={t.light} />
                <path d="M140 148 h52 q58 68 0 138 h-52 q-58 -70 0 -138z" fill={RED.sky} />
                <path d="M152 148 q-30 68 0 138 M180 148 q30 68 0 138 M166 148 v138" stroke={t.light} strokeWidth="2.5" fill="none" />
                <path d="M156 298 v44 M166 298 v58 M176 298 v44" stroke={RED.sky} strokeWidth="4" /><path d="M0 400 V372 Q150 340 300 376 V400Z" fill={t.dark} />
            </>
        ),
    },
    house: {
        tones: JADE,
        draw: (t) => (
            <>
                <Moon t={t} x={206} y={112} r={50} />
                <Hills t={t} y={310} />
                <path d="M86 326 V236 h-12 L146 176 L170 196 V176 h16 v34 L222 236 h-14 v92z" fill={t.dark} />
                <rect x="104" y="254" width="28" height="32" fill={t.light} /><path d="M118 254 v32 M104 270 h28" stroke={t.dark} strokeWidth="3" />
                <path d="M160 326 v-44 h26 v44z" fill={RED.sky} />
                <path d="M34 340 V236 m0 34 l-18 -22 m18 40 l20 -26 M34 246 l12 -18" stroke={t.dark} strokeWidth="7" strokeLinecap="round" />
            </>
        ),
    },
    blossom: {
        tones: ROSE,
        draw: (t) => (
            <>
                <Moon t={t} x={186} y={150} r={80} />
                <path d="M-6 372 Q92 334 126 262 T250 122 M112 288 Q168 300 214 268 M150 226 Q142 180 162 150 M60 350 Q50 306 70 276" stroke={t.dark} strokeWidth="12" fill="none" strokeLinecap="round" />
                {[[162, 146, 1], [250, 120, 1.15], [214, 266, 1.1], [126, 258, 0.9], [70, 272, 1], [200, 184, 0.8]].map(([x, y, s]) => (
                    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                        {[0, 72, 144, 216, 288].map((a) => <circle key={a} transform={`rotate(${a})`} cx="0" cy="-12" r="9.5" fill={RED.sky} />)}
                        <circle r="5" fill={t.light} />
                    </g>
                ))}
                <path d="M96 344 q8 -10 14 0 q-8 8 -14 0z M230 330 q8 -10 14 0 q-8 8 -14 0z M176 366 q8 -10 14 0 q-8 8 -14 0z" fill={RED.sky} />
            </>
        ),
    },
    lighthouse: {
        tones: SEA,
        drop: 20,
        draw: (t) => (
            <>
                <path d="M152 138 L-20 70 V196Z M176 138 L320 84 V186Z" fill={t.light} opacity=".85" />
                <path d="M138 160 h52 l16 172 h-84z" fill={t.dark} /><path d="M134 208 h60 l4 40 h-68z M126 290 h76 l3 34 h-82z" fill={RED.sky} />
                <rect x="128" y="152" width="72" height="11" rx="3" fill={t.dark} /><rect x="146" y="122" width="36" height="32" fill={t.light} /><path d="M164 122 v32 M146 122 h36 v32 h-36z" stroke={t.dark} strokeWidth="5" fill="none" /><path d="M138 122 q26 -40 52 0z" fill={t.dark} />
                <path d="M70 346 q30 -34 94 -26 q64 -8 92 26z" fill={t.dark} />
                <Waves t={t} y={340} />
            </>
        ),
    },
    letter: {
        tones: ROSE,
        draw: (t) => (
            <>
                <Moon t={t} x={186} y={150} r={70} />
                <g transform="rotate(-9 150 260)">
                    <rect x="44" y="190" width="212" height="146" rx="4" fill={t.light} /><path d="M44 334 L122 262 M256 334 L178 262" stroke={t.mid} strokeWidth="5" />
                    <path d="M46 192 L150 282 L254 192z" fill={t.light} stroke={t.mid} strokeWidth="5" strokeLinejoin="round" />
                    <circle cx="150" cy="274" r="23" fill={RED.sky} /><path d="M140 274 h20 M150 264 v20" stroke={t.light} strokeWidth="4" strokeLinecap="round" />
                </g>
                <path d="M0 400 V376 Q150 346 300 380 V400Z" fill={t.dark} />
            </>
        ),
    },
    train: {
        tones: SEA,
        draw: (t) => (
            <>
                <Moon t={t} x={206} y={116} r={48} />
                <path d="M0 290 L70 206 L120 262 L190 188 L300 296 V400 H0Z" fill={t.mid} />
                <path d="M0 366 H300 V400 H0Z" fill={t.dark} />
                <path d="M30 356 v-62 h84 v62z M120 356 v-62 h52 v-26 h40 v26 h10 v-22 h16 v22 q28 2 34 34 l10 28z" fill={t.dark} />
                {[42, 64, 86].map((x) => <rect key={x} x={x} y="306" width="14" height="18" fill={t.light} />)}
                <rect x="182" y="278" width="20" height="16" fill={RED.sky} />
                {[50, 92, 142, 184, 230].map((x) => <circle key={x} cx={x} cy="358" r="11" fill={t.sky} stroke={t.dark} strokeWidth="5" />)}
                <path d="M230 266 q-20 -14 -2 -28 q-34 0 -30 -26 q-40 6 -48 -20 q-20 28 14 38 q2 26 34 22 q4 16 32 14z" fill={t.light} opacity=".9" />
            </>
        ),
    },
}

export default function CoverArt({ motif, className }: { motif: Motif; className?: string }) {
    const { tones, drop = 0, draw } = SCENES[motif]
    return (
        <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
            <rect width="300" height="400" fill={tones.sky} />
            <g transform={`translate(0 ${drop})`}>{draw(tones)}</g>
        </svg>
    )
}
