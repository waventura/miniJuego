import {
  CHARACTERS,
  CharacterId,
  GAME_HEIGHT,
  GAME_WIDTH,
  InputSnapshot,
  MiniGame,
  Rect,
  VictoryData,
} from '../types';
import { drawStar, fillRoundRect } from '../art/props';
import {
  drawTactileButton,
  isPointInRect,
  isRectHeld,
  isRectJustPressed,
} from '../ui/buttons';
import { sound } from '../audio/sound';

const WORLD_W = 3600;
const WORLD_H = 2600;
const ROAD_HALF_W = 86;

type ForzaMode = 'hub' | 'race' | 'openworld';
type SurfaceKind = 'asphalt' | 'dirt' | 'sand' | 'grass';

interface Vec2 {
  x: number;
  y: number;
}

interface CarSpec {
  id: string;
  name: string;
  subtitle: string;
  bodyColor: string;
  stripeColor: string;
  accentColor: string;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  offroadGrip: number;
  driftBoost: number;
  statSpeed: number;
  statAccel: number;
  statOffroad: number;
}

const CAR_SPECS: CarSpec[] = [
  {
    id: 'veloce',
    name: 'VELOCE GT',
    subtitle: 'Equilibrado',
    bodyColor: '#EF4444',
    stripeColor: '#FFFFFF',
    accentColor: '#991B1B',
    maxSpeed: 560,
    accel: 470,
    turnRate: 3.15,
    offroadGrip: 0.78,
    driftBoost: 1.05,
    statSpeed: 0.9,
    statAccel: 0.88,
    statOffroad: 0.72,
  },
  {
    id: 'rayo',
    name: 'RAYO V12',
    subtitle: '¡Velocidad Máx!',
    bodyColor: '#FACC15',
    stripeColor: '#0F172A',
    accentColor: '#A16207',
    maxSpeed: 605,
    accel: 455,
    turnRate: 3.05,
    offroadGrip: 0.72,
    driftBoost: 1.15,
    statSpeed: 1.0,
    statAccel: 0.85,
    statOffroad: 0.65,
  },
  {
    id: 'azure',
    name: 'AZURE TURBO',
    subtitle: '¡Súper Nitro!',
    bodyColor: '#2563EB',
    stripeColor: '#38BDF8',
    accentColor: '#1E3A8A',
    maxSpeed: 575,
    accel: 525,
    turnRate: 3.3,
    offroadGrip: 0.78,
    driftBoost: 1.35,
    statSpeed: 0.94,
    statAccel: 1.0,
    statOffroad: 0.74,
  },
  {
    id: 'titan',
    name: 'TITAN 4x4',
    subtitle: 'Todo Terreno',
    bodyColor: '#10B981',
    stripeColor: '#FB923C',
    accentColor: '#065F46',
    maxSpeed: 535,
    accel: 495,
    turnRate: 3.25,
    offroadGrip: 0.98,
    driftBoost: 1.1,
    statSpeed: 0.84,
    statAccel: 0.92,
    statOffroad: 1.0,
  },
];

interface TrackDef {
  level: number;
  name: string;
  biomeLabel: string;
  laps: number;
  rivals: number;
  surface: 'asphalt' | 'dirt';
  accent: string;
  points: Vec2[];
}

const TRACKS: TrackDef[] = [
  {
    level: 1,
    name: 'CIRCUITO FESTIVAL',
    biomeLabel: 'Asfalto • 2 Vueltas',
    laps: 2,
    rivals: 3,
    surface: 'asphalt',
    accent: '#EC4899',
    points: [
      { x: 1500, y: 1260 },
      { x: 2050, y: 1260 },
      { x: 2220, y: 1420 },
      { x: 2150, y: 1700 },
      { x: 1750, y: 1800 },
      { x: 1360, y: 1700 },
      { x: 1260, y: 1450 },
    ],
  },
  {
    level: 2,
    name: 'COSTA DEL SOL',
    biomeLabel: 'Playa • 2 Vueltas',
    laps: 2,
    rivals: 3,
    surface: 'asphalt',
    accent: '#0EA5E9',
    points: [
      { x: 960, y: 1960 },
      { x: 1620, y: 2040 },
      { x: 2280, y: 1980 },
      { x: 2440, y: 1760 },
      { x: 2120, y: 1560 },
      { x: 1420, y: 1600 },
      { x: 820, y: 1680 },
      { x: 660, y: 1860 },
    ],
  },
  {
    level: 3,
    name: 'CAÑÓN DORADO',
    biomeLabel: 'Rally Tierra • 2 Vueltas',
    laps: 2,
    rivals: 4,
    surface: 'dirt',
    accent: '#F97316',
    points: [
      { x: 2350, y: 980 },
      { x: 2880, y: 820 },
      { x: 3200, y: 1120 },
      { x: 3140, y: 1680 },
      { x: 2740, y: 1920 },
      { x: 2360, y: 1640 },
      { x: 2460, y: 1300 },
    ],
  },
  {
    level: 4,
    name: 'BOSQUE ALPINO',
    biomeLabel: 'Montaña • 3 Vueltas',
    laps: 3,
    rivals: 4,
    surface: 'asphalt',
    accent: '#22C55E',
    points: [
      { x: 660, y: 980 },
      { x: 1180, y: 920 },
      { x: 1620, y: 660 },
      { x: 1520, y: 360 },
      { x: 920, y: 280 },
      { x: 460, y: 460 },
      { x: 440, y: 820 },
    ],
  },
  {
    level: 5,
    name: 'GRAN COPA HORIZON',
    biomeLabel: 'Isla Completa • 3 Vueltas',
    laps: 3,
    rivals: 5,
    surface: 'asphalt',
    accent: '#FACC15',
    points: [
      { x: 1520, y: 1260 },
      { x: 2220, y: 1220 },
      { x: 2860, y: 920 },
      { x: 3180, y: 1380 },
      { x: 2840, y: 1940 },
      { x: 2040, y: 2060 },
      { x: 1080, y: 2020 },
      { x: 560, y: 1680 },
      { x: 520, y: 1020 },
      { x: 640, y: 460 },
      { x: 1340, y: 420 },
      { x: 1520, y: 860 },
    ],
  },
];

interface JumpRamp {
  x: number;
  y: number;
  angle: number;
  w: number;
  h: number;
  power: number;
  label: string;
}

interface SpeedTrap {
  x: number;
  y: number;
  angle: number;
  width: number;
  bestKmh: number;
  cooldown: number;
  flash: number;
  name: string;
}

interface WorldStar {
  x: number;
  y: number;
  collected: boolean;
  pulse: number;
}

interface PropTree {
  x: number;
  y: number;
  r: number;
  kind: 'pine' | 'palm' | 'cactus' | 'rock';
}

interface CarState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  z: number;
  vz: number;
  speed: number;
  steerAngle: number;
  nitro: number;
  nitroActive: boolean;
  drifting: boolean;
  driftTime: number;
  spec: CarSpec;
  // Race progress
  lap: number;
  nextWp: number;
  totalProgress: number;
  finished: boolean;
  finishTime: number;
  // AI fields
  isPlayer: boolean;
  aiName: string;
  aiSkill: number;
  aiLaneOffset: number;
  aiTargetWp: number;
}

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface BannerPopup {
  text: string;
  subtext: string;
  color: string;
  timer: number;
  maxTimer: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return distSq(px, py, ax, ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return distSq(px, py, bx, by);
  const t = c1 / c2;
  return distSq(px, py, ax + t * vx, ay + t * vy);
}

/** Smooth a closed loop of control points using Catmull-Rom subdivision */
function buildSmoothLoop(controlPts: Vec2[], subdivisions = 8): Vec2[] {
  const n = controlPts.length;
  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPts[(i - 1 + n) % n];
    const p1 = controlPts[i];
    const p2 = controlPts[(i + 1) % n];
    const p3 = controlPts[(i + 2) % n];
    for (let s = 0; s < subdivisions; s++) {
      const t = s / subdivisions;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      out.push({ x, y });
    }
  }
  return out;
}

export class ForzaGame implements MiniGame {
  private time = 0;
  private mode: ForzaMode = 'hub';
  private selectedCarIndex = 0;
  private selectedLevel = 1;

  // Smoothed tracks precomputed once
  private smoothTracks: Vec2[][] = [];
  private activeTrackPoints: Vec2[] = [];
  private activeTrackDef: TrackDef = TRACKS[0];

  // World entities
  private player!: CarState;
  private aiCars: CarState[] = [];
  private ramps: JumpRamp[] = [];
  private speedTraps: SpeedTrap[] = [];
  private stars: WorldStar[] = [];
  private props: PropTree[] = [];

  // Visual FX
  private skids: SkidMark[] = [];
  private particles: Particle[] = [];
  private banners: BannerPopup[] = [];

  // Camera
  private camX = 1800;
  private camY = 1300;
  private camZoom = 1.0;

  // Race state
  private countdown = 0;
  private lastCountdownStep = 4;
  private raceElapsed = 0;
  private finishDelay = 0;
  private pendingVictory: VictoryData | null = null;

  // Open world & Skill Chain
  private skillPoints = 0;
  private chainPoints = 0;
  private chainMultiplier = 1;
  private chainTimer = 0;
  private starsCollected = 0;
  private bestRadarKmh = 0;
  private jumpStartX = 0;
  private jumpStartY = 0;
  private wasAirborne = false;

  // Touch / UI button rects (for 1340x800 tablet)
  private leftBtn: Rect = { x: 28, y: 626, w: 170, h: 146 };
  private rightBtn: Rect = { x: 214, y: 626, w: 170, h: 146 };
  private brakeBtn: Rect = { x: GAME_WIDTH - 394, y: 644, w: 162, h: 128 };
  private gasBtn: Rect = { x: GAME_WIDTH - 214, y: 616, w: 186, h: 156 };
  private nitroBtn: Rect = { x: GAME_WIDTH - 214, y: 492, w: 186, h: 108 };

  private hubModeBtn: Rect = { x: 108, y: 20, w: 210, h: 62 };
  private finishExploreBtn: Rect = { x: 912, y: 20, w: 204, h: 62 };

  // Hub UI buttons
  private hubRaceBtn: Rect = { x: 130, y: 632, w: 510, h: 120 };
  private hubOpenWorldBtn: Rect = { x: 700, y: 632, w: 510, h: 120 };

  // Input visual states
  private leftHeld = false;
  private rightHeld = false;
  private gasHeld = false;
  private brakeHeld = false;
  private nitroHeld = false;

  constructor(private playerId: CharacterId, private level = 1) {
    this.selectedLevel = clamp(level, 1, TRACKS.length);
    this.smoothTracks = TRACKS.map((t) => buildSmoothLoop(t.points, 8));
    this.initOpenWorldFeatures();

    // If launched at level > 1 (e.g. "Siguiente Nivel" from Victory screen), jump right into that race!
    if (level > 1) {
      this.startRace(this.selectedLevel);
    } else {
      this.mode = 'hub';
      this.initPlayerAt(1800, 1300, 0);
    }
  }

  private initOpenWorldFeatures(): void {
    // 8 scenic stunt ramps across all 4 biomes
    this.ramps = [
      { x: 1800, y: 1260, angle: 0, w: 72, h: 110, power: 250, label: 'FESTIVAL' },
      { x: 1620, y: 2040, angle: 0, w: 72, h: 110, power: 270, label: 'PLAYA' },
      { x: 2840, y: 1220, angle: Math.PI / 2, w: 72, h: 110, power: 280, label: 'CAÑÓN' },
      { x: 2680, y: 1780, angle: -Math.PI * 0.75, w: 72, h: 110, power: 265, label: 'DUNAS' },
      { x: 1200, y: 920, angle: -0.25, w: 72, h: 110, power: 260, label: 'BOSQUE' },
      { x: 640, y: 620, angle: Math.PI / 2, w: 72, h: 110, power: 255, label: 'LAGO' },
      { x: 1120, y: 1720, angle: 0.2, w: 72, h: 110, power: 255, label: 'COSTA' },
      { x: 2380, y: 1450, angle: -Math.PI / 2, w: 72, h: 110, power: 265, label: 'DESIERTO' },
    ];

    // 6 Forza Speed Traps on long straightaways
    this.speedTraps = [
      { x: 1860, y: 1260, angle: 0, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'RECTA FESTIVAL' },
      { x: 1920, y: 2020, angle: 0, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'PASEO PLAYA' },
      { x: 3150, y: 1440, angle: Math.PI / 2, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'CAÑÓN EXPRÉS' },
      { x: 960, y: 285, angle: 0, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'CUMBRE NORTE' },
      { x: 520, y: 1320, angle: Math.PI / 2, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'ACANTILADO' },
      { x: 2560, y: 1020, angle: -0.4, width: 170, bestKmh: 0, cooldown: 0, flash: 0, name: 'RUTA DORADA' },
    ];

    // 20 collectible Horizon Stars scattered across the island
    const starSpots: Vec2[] = [
      { x: 1800, y: 1480 },
      { x: 2100, y: 1360 },
      { x: 1480, y: 1580 },
      { x: 960, y: 2020 },
      { x: 1420, y: 2140 },
      { x: 2180, y: 2080 },
      { x: 720, y: 1840 },
      { x: 560, y: 1420 },
      { x: 640, y: 980 },
      { x: 520, y: 520 },
      { x: 940, y: 310 },
      { x: 1480, y: 440 },
      { x: 1360, y: 760 },
      { x: 2060, y: 740 },
      { x: 2620, y: 840 },
      { x: 3140, y: 1060 },
      { x: 3180, y: 1620 },
      { x: 2780, y: 1940 },
      { x: 2520, y: 1520 },
      { x: 2820, y: 1380 },
    ];
    this.stars = starSpots.map((p, i) => ({
      x: p.x,
      y: p.y,
      collected: false,
      pulse: i * 0.7,
    }));

    // Decorative scenery props placed safely off roads
    this.props = [];
    const rng = (seed: number) => {
      const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < 150; i++) {
      const x = 220 + rng(i * 3 + 1) * (WORLD_W - 440);
      const y = 180 + rng(i * 3 + 2) * (WORLD_H - 420);
      // Keep away from roads, festival center, and lake
      if (distSq(x, y, 1800, 1360) < 260 * 260) continue;
      if (distSq(x, y, 940, 560) < 270 * 270) continue;
      if (this.isNearAnyRoad(x, y, ROAD_HALF_W + 42)) continue;

      let kind: PropTree['kind'] = 'pine';
      if (y > 1920 || x < 420) {
        kind = 'palm';
      } else if (x > 2240) {
        kind = rng(i * 7) < 0.65 ? 'cactus' : 'rock';
      } else {
        kind = rng(i * 5) < 0.8 ? 'pine' : 'rock';
      }
      this.props.push({
        x,
        y,
        r: kind === 'rock' ? 28 + rng(i * 9) * 20 : 22 + rng(i * 9) * 14,
        kind,
      });
    }
  }

  private isNearAnyRoad(x: number, y: number, threshold: number): boolean {
    const tSq = threshold * threshold;
    for (const pts of this.smoothTracks) {
      const n = pts.length;
      for (let i = 0; i < n; i += 2) {
        const a = pts[i];
        const b = pts[(i + 2) % n];
        if (pointToSegmentDistSq(x, y, a.x, a.y, b.x, b.y) < tSq) {
          return true;
        }
      }
    }
    return false;
  }

  private initPlayerAt(x: number, y: number, angle: number): void {
    const spec = CAR_SPECS[this.selectedCarIndex] ?? CAR_SPECS[0];
    this.player = {
      x,
      y,
      vx: 0,
      vy: 0,
      angle,
      z: 0,
      vz: 0,
      speed: 0,
      steerAngle: 0,
      nitro: 100,
      nitroActive: false,
      drifting: false,
      driftTime: 0,
      spec,
      lap: 1,
      nextWp: 1,
      totalProgress: 0,
      finished: false,
      finishTime: 0,
      isPlayer: true,
      aiName:
        CHARACTERS.find((c) => c.id === this.playerId)?.name ?? 'Jugador',
      aiSkill: 1,
      aiLaneOffset: 0,
      aiTargetWp: 1,
    };
    this.camX = x;
    this.camY = y;
    this.camZoom = 1.0;
    this.wasAirborne = false;
  }

  private startRace(levelNum: number): void {
    this.selectedLevel = clamp(levelNum, 1, TRACKS.length);
    this.activeTrackDef = TRACKS[this.selectedLevel - 1];
    this.activeTrackPoints = this.smoothTracks[this.selectedLevel - 1];
    this.mode = 'race';
    this.countdown = 2.6;
    this.lastCountdownStep = 4;
    this.raceElapsed = 0;
    this.finishDelay = 0;
    this.pendingVictory = null;
    this.skids = [];
    this.particles = [];
    this.banners = [];
    this.chainPoints = 0;
    this.chainMultiplier = 1;
    this.chainTimer = 0;

    const p0 = this.activeTrackPoints[0];
    const p1 = this.activeTrackPoints[1];
    const startAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    const nx = -Math.sin(startAngle);
    const ny = Math.cos(startAngle);
    const fx = Math.cos(startAngle);
    const fy = Math.sin(startAngle);

    // Place player on grid
    this.initPlayerAt(p0.x - fx * 30 - nx * 24, p0.y - fy * 30 - ny * 24, startAngle);

    // Spawn AI rivals on grid
    this.aiCars = [];
    const rivalCount = this.activeTrackDef.rivals;
    const rivalColors = ['#3B82F6', '#A855F7', '#F97316', '#EC4899', '#14B8A6'];
    const otherChars = CHARACTERS.filter((c) => c.id !== this.playerId);

    for (let i = 0; i < rivalCount; i++) {
      const row = Math.floor((i + 1) / 2);
      const side = (i + 1) % 2 === 0 ? -1 : 1;
      const gx = p0.x - fx * (30 + row * 72) + nx * side * 28;
      const gy = p0.y - fy * (30 + row * 72) + ny * side * 28;
      const baseSpec = CAR_SPECS[(this.selectedCarIndex + i + 1) % CAR_SPECS.length];
      const aiSpec: CarSpec = {
        ...baseSpec,
        bodyColor: rivalColors[i % rivalColors.length],
        // Balanced AI speed that scales gently with level so kids can win with good driving & nitro!
        maxSpeed: 430 + this.selectedLevel * 24 + (i % 3) * 16,
        accel: 390 + this.selectedLevel * 20,
      };
      this.aiCars.push({
        x: gx,
        y: gy,
        vx: 0,
        vy: 0,
        angle: startAngle,
        z: 0,
        vz: 0,
        speed: 0,
        steerAngle: 0,
        nitro: 100,
        nitroActive: false,
        drifting: false,
        driftTime: 0,
        spec: aiSpec,
        lap: 1,
        nextWp: 1,
        totalProgress: -0.02 * (i + 1),
        finished: false,
        finishTime: 0,
        isPlayer: false,
        aiName: otherChars[i % otherChars.length]?.name ?? `Rival ${i + 1}`,
        aiSkill: 0.86 + (i % 3) * 0.05 + this.selectedLevel * 0.02,
        aiLaneOffset: (i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 10),
        aiTargetWp: 2,
      });
    }

    this.pushBanner(
      this.activeTrackDef.name,
      `${this.activeTrackDef.laps} VUELTAS • ¡A CORRER!`,
      this.activeTrackDef.accent
    );
  }

  private startOpenWorld(): void {
    this.mode = 'openworld';
    this.activeTrackPoints = this.smoothTracks[4]; // Grand island loop for cruising Drivatars
    this.countdown = 0;
    this.pendingVictory = null;
    this.skids = [];
    this.particles = [];
    this.banners = [];
    this.chainPoints = 0;
    this.chainMultiplier = 1;
    this.chainTimer = 0;

    this.initPlayerAt(1740, 1260, 0);

    // Spawn 4 friendly free-roam Drivatar cruisers around the island loop
    this.aiCars = [];
    const loopPts = this.smoothTracks[4];
    const cruiserColors = ['#38BDF8', '#F472B6', '#A78BFA', '#FB923C'];
    const otherChars = CHARACTERS.filter((c) => c.id !== this.playerId);

    for (let i = 0; i < 4; i++) {
      const wpIdx = Math.floor((loopPts.length / 4) * i);
      const p0 = loopPts[wpIdx];
      const p1 = loopPts[(wpIdx + 1) % loopPts.length];
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const baseSpec = CAR_SPECS[(i + 1) % CAR_SPECS.length];
      this.aiCars.push({
        x: p0.x,
        y: p0.y,
        vx: 0,
        vy: 0,
        angle: ang,
        z: 0,
        vz: 0,
        speed: 260,
        steerAngle: 0,
        nitro: 100,
        nitroActive: false,
        drifting: false,
        driftTime: 0,
        spec: {
          ...baseSpec,
          bodyColor: cruiserColors[i],
          maxSpeed: 340 + i * 22,
          accel: 320,
        },
        lap: 1,
        nextWp: (wpIdx + 1) % loopPts.length,
        totalProgress: 0,
        finished: false,
        finishTime: 0,
        isPlayer: false,
        aiName: otherChars[i % otherChars.length]?.name ?? `Cruiser ${i + 1}`,
        aiSkill: 0.8,
        aiLaneOffset: i % 2 === 0 ? 28 : -28,
        aiTargetWp: (wpIdx + 2) % loopPts.length,
      });
    }

    this.pushBanner(
      '🌍 MUNDO ABIERTO HORIZON',
      '¡Salta rampas, rompe estrellas y bate radares!',
      '#0EA5E9'
    );
  }

  private pushBanner(text: string, subtext: string, color: string): void {
    this.banners.unshift({
      text,
      subtext,
      color,
      timer: 2.3,
      maxTimer: 2.3,
    });
    if (this.banners.length > 2) {
      this.banners.pop();
    }
  }

  private getSurfaceAt(x: number, y: number): SurfaceKind {
    // Festival plaza is always smooth asphalt
    if (distSq(x, y, 1800, 1360) < 220 * 220) return 'asphalt';

    if (this.mode === 'race') {
      const pts = this.activeTrackPoints;
      const n = pts.length;
      const rSq = (ROAD_HALF_W + 10) * (ROAD_HALF_W + 10);
      for (let i = 0; i < n; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % n];
        if (pointToSegmentDistSq(x, y, a.x, a.y, b.x, b.y) <= rSq) {
          return this.activeTrackDef.surface;
        }
      }
    } else {
      // Open world: check all island roads
      const rSq = (ROAD_HALF_W + 8) * (ROAD_HALF_W + 8);
      for (let t = 0; t < this.smoothTracks.length; t++) {
        const pts = this.smoothTracks[t];
        const n = pts.length;
        for (let i = 0; i < n; i += 2) {
          const a = pts[i];
          const b = pts[(i + 2) % n];
          if (pointToSegmentDistSq(x, y, a.x, a.y, b.x, b.y) <= rSq) {
            return TRACKS[t].surface;
          }
        }
      }
    }

    if (y > 1920 || x < 420 || x > 2240) return 'sand';
    return 'grass';
  }

  public update(dt: number, input: InputSnapshot): VictoryData | null {
    this.time += dt;

    if (this.mode === 'hub') {
      this.updateHub(input);
      return null;
    }

    // Top HUD buttons (Switch Mode / Garage, or Finish Open World)
    if (isRectJustPressed(input, this.hubModeBtn)) {
      sound.playTap();
      this.mode = 'hub';
      return null;
    }
    if (
      this.mode === 'openworld' &&
      isRectJustPressed(input, this.finishExploreBtn)
    ) {
      sound.playVictory();
      return {
        gameId: 'forza',
        gameTitle: 'Forza Horizon — Mundo Abierto',
        characterId: this.playerId,
        level: this.selectedLevel,
        maxLevel: TRACKS.length,
        headline: '¡SÚPER EXPLORADOR HORIZON!',
        statLabel: `⭐ ${this.starsCollected}/${this.stars.length} Estrellas • 🔥 ${Math.round(this.skillPoints)} pts`,
        medalTitle:
          this.starsCollected >= 10 ? 'LEYENDA HORIZON' : 'PILOTO LIBRE',
        medalColor: this.starsCollected >= 10 ? 'rainbow' : 'gold',
      };
    }

    // Countdown in race mode
    if (this.mode === 'race' && this.countdown > 0) {
      this.countdown -= dt;
      const step = Math.ceil(this.countdown);
      if (step < this.lastCountdownStep && step >= 1 && step <= 3) {
        this.lastCountdownStep = step;
        sound.playCountdown(false);
      }
      if (this.countdown <= 0) {
        this.countdown = 0;
        sound.playCountdown(true);
      }
    } else if (this.mode === 'race' && !this.player.finished) {
      this.raceElapsed += dt;
    }

    // Read driving controls (touch + keyboard)
    const keys = input.keysDown;
    this.leftHeld =
      isRectHeld(input, this.leftBtn) ||
      keys.has('ArrowLeft') ||
      keys.has('KeyA');
    this.rightHeld =
      isRectHeld(input, this.rightBtn) ||
      keys.has('ArrowRight') ||
      keys.has('KeyD');
    this.gasHeld =
      isRectHeld(input, this.gasBtn) ||
      keys.has('ArrowUp') ||
      keys.has('KeyW');
    this.brakeHeld =
      isRectHeld(input, this.brakeBtn) ||
      keys.has('ArrowDown') ||
      keys.has('KeyS') ||
      keys.has('KeyX');
    this.nitroHeld =
      isRectHeld(input, this.nitroBtn) ||
      keys.has('Space') ||
      keys.has('ShiftLeft') ||
      keys.has('ShiftRight');

    const steerInput = (this.rightHeld ? 1 : 0) - (this.leftHeld ? 1 : 0);
    const canDrive = this.mode === 'openworld' || this.countdown <= 0;

    if (canDrive) {
      this.updateCarPhysics(
        this.player,
        dt,
        this.player.finished ? 0.35 : this.gasHeld ? 1 : 0,
        this.player.finished ? 0 : this.brakeHeld ? 1 : 0,
        this.player.finished ? 0 : steerInput,
        this.player.finished ? false : this.nitroHeld
      );

      for (const ai of this.aiCars) {
        this.updateAiCar(ai, dt);
      }

      this.resolveCarCollisions();
    }

    // Update race progress or open world activities
    if (this.mode === 'race') {
      this.updateRaceProgress(this.player);
      for (const ai of this.aiCars) {
        this.updateRaceProgress(ai);
      }
      if (this.player.finished) {
        this.finishDelay += dt;
        if (this.finishDelay > 1.35 && this.pendingVictory) {
          return this.pendingVictory;
        }
      }
    } else {
      const allStarsWin = this.updateOpenWorldActivities(dt);
      if (allStarsWin) return allStarsWin;
    }

    // Skill chain banking
    if (this.chainTimer > 0) {
      this.chainTimer -= dt;
      if (this.chainTimer <= 0 && this.chainPoints > 0) {
        const gained = Math.round(this.chainPoints * this.chainMultiplier);
        this.skillPoints += gained;
        this.chainPoints = 0;
        this.chainMultiplier = 1;
      }
    }

    // Update banners & particles
    for (const b of this.banners) b.timer -= dt;
    this.banners = this.banners.filter((b) => b.timer > 0);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // Smooth dynamic camera with velocity lookahead & speed zoom
    const lookAhead = 0.24;
    const targetCamX = this.player.x + this.player.vx * lookAhead;
    const targetCamY = this.player.y + this.player.vy * lookAhead;
    const camLerp = 1 - Math.exp(-6.5 * dt);
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;

    const speedRatio = clamp(this.player.speed / 650, 0, 1);
    const targetZoom = 1.06 - speedRatio * 0.2 - (this.player.z > 5 ? 0.08 : 0);
    this.camZoom += (targetZoom - this.camZoom) * (1 - Math.exp(-4 * dt));

    return null;
  }

  private updateHub(input: InputSnapshot): void {
    // Car selection cards
    const cardW = 282;
    const cardH = 228;
    const gap = 22;
    const startX = (GAME_WIDTH - (cardW * 4 + gap * 3)) / 2;
    const cardY = 176;
    for (let i = 0; i < CAR_SPECS.length; i++) {
      const r: Rect = {
        x: startX + i * (cardW + gap),
        y: cardY,
        w: cardW,
        h: cardH,
      };
      if (isRectJustPressed(input, r)) {
        this.selectedCarIndex = i;
        sound.playSelect();
      }
    }

    // Circuit selector pills (1..5)
    const pillW = 222;
    const pillH = 82;
    const pillGap = 16;
    const pillStartX = (GAME_WIDTH - (pillW * 5 + pillGap * 4)) / 2;
    const pillY = 486;
    for (let i = 0; i < TRACKS.length; i++) {
      const r: Rect = {
        x: pillStartX + i * (pillW + pillGap),
        y: pillY,
        w: pillW,
        h: pillH,
      };
      if (isRectJustPressed(input, r)) {
        this.selectedLevel = i + 1;
        sound.playTap();
      }
    }

    // Launch Race or Open World
    if (isRectJustPressed(input, this.hubRaceBtn)) {
      sound.playBonus();
      this.startRace(this.selectedLevel);
    } else if (isRectJustPressed(input, this.hubOpenWorldBtn)) {
      sound.playBonus();
      this.startOpenWorld();
    }
  }

  private updateCarPhysics(
    car: CarState,
    dt: number,
    gas: number,
    brake: number,
    steer: number,
    nitroPressed: boolean
  ): void {
    const surface = this.getSurfaceAt(car.x, car.y);
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const rx = -fy;
    const ry = fx;

    let forwardVel = car.vx * fx + car.vy * fy;
    let lateralVel = car.vx * rx + car.vy * ry;

    // Nitro logic
    const wantsNitro = nitroPressed && car.nitro > 4 && car.z <= 2;
    if (wantsNitro && !car.nitroActive && car.isPlayer) {
      sound.playNitro();
    }
    car.nitroActive = wantsNitro;
    if (car.nitroActive) {
      car.nitro = Math.max(0, car.nitro - 36 * dt);
    } else {
      car.nitro = Math.min(100, car.nitro + 9 * dt);
    }

    const surfaceSpeedMult =
      surface === 'asphalt'
        ? 1.0
        : surface === 'dirt'
        ? 0.9 + 0.1 * car.spec.offroadGrip
        : 0.72 + 0.26 * car.spec.offroadGrip;

    const maxSpd =
      car.spec.maxSpeed * surfaceSpeedMult * (car.nitroActive ? 1.32 : 1.0);

    // Acceleration / Braking / Reverse
    if (car.z <= 2) {
      if (gas > 0) {
        const boostAccel = car.nitroActive ? 1.65 : 1.0;
        forwardVel += car.spec.accel * boostAccel * gas * dt;
      }
      if (brake > 0) {
        if (forwardVel > 35) {
          forwardVel -= 560 * brake * dt;
        } else {
          forwardVel -= 260 * brake * dt;
        }
      }
      // Natural drag
      const drag = gas > 0 ? 0.55 : 1.75;
      forwardVel *= Math.exp(-drag * dt);
      forwardVel = clamp(forwardVel, -190, maxSpd);
    }

    // Steering & Drift
    const speedFactor = clamp(Math.abs(forwardVel) / 170, 0.25, 1.0);
    const reverseSign = forwardVel >= -10 ? 1 : -1;
    const isDrifting =
      car.z <= 2 &&
      Math.abs(forwardVel) > 220 &&
      Math.abs(steer) > 0.2 &&
      (brake > 0 || Math.abs(lateralVel) > 75 || Math.abs(forwardVel) > 360);

    car.drifting = isDrifting;
    car.steerAngle = steer * 0.45;

    if (car.z <= 2 && Math.abs(forwardVel) > 12) {
      const driftTurnBonus = isDrifting ? 1.22 : 1.0;
      car.angle +=
        steer * car.spec.turnRate * driftTurnBonus * speedFactor * reverseSign * dt;
    }

    // Recompute heading basis after turning
    const nfx = Math.cos(car.angle);
    const nfy = Math.sin(car.angle);
    const nrx = -nfy;
    const nry = nfx;

    // Lateral grip (lower when drifting -> Forza slide!)
    const lateralGrip =
      car.z > 2
        ? 0.5
        : isDrifting
        ? surface === 'asphalt'
          ? 2.8
          : 2.2
        : surface === 'asphalt'
        ? 8.5
        : 5.5;
    lateralVel *= Math.exp(-lateralGrip * dt);

    // Reconstruct world velocity
    car.vx = nfx * forwardVel + nrx * lateralVel;
    car.vy = nfy * forwardVel + nry * lateralVel;
    car.speed = Math.hypot(car.vx, car.vy);

    const prevX = car.x;
    const prevY = car.y;
    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Vertical jump physics
    if (car.z > 0 || car.vz > 0) {
      car.z += car.vz * dt;
      car.vz -= 620 * dt;
      if (car.z <= 0) {
        car.z = 0;
        car.vz = 0;
        // Landing dust burst
        this.spawnBurst(car.x, car.y, '#FDE68A', 12, 160);
        if (car.isPlayer && this.wasAirborne) {
          this.wasAirborne = false;
          const jumpDist = Math.round(
            Math.hypot(car.x - this.jumpStartX, car.y - this.jumpStartY) * 0.35
          );
          if (jumpDist >= 25) {
            const pts = jumpDist * 5;
            this.addSkillChain(pts, `🚀 ¡SALTO ${jumpDist}m!`, '#FACC15');
            sound.playBonus();
          }
        }
      }
    }

    // World boundaries (beach / mountain rim)
    const margin = 120;
    const maxY = WORLD_H - 270; // keep out of deep ocean
    if (car.x < margin) {
      car.x = margin;
      car.vx = Math.abs(car.vx) * 0.45;
    } else if (car.x > WORLD_W - margin) {
      car.x = WORLD_W - margin;
      car.vx = -Math.abs(car.vx) * 0.45;
    }
    if (car.y < margin) {
      car.y = margin;
      car.vy = Math.abs(car.vy) * 0.45;
    } else if (car.y > maxY) {
      car.y = maxY;
      car.vy = -Math.abs(car.vy) * 0.45;
      if (car.isPlayer && Math.random() < 0.2) {
        sound.playSplash();
        this.spawnBurst(car.x, car.y + 18, '#BAE6FD', 8, 120);
      }
    }

    // Alpine lake soft bounce
    const lakeDx = (car.x - 940) / 220;
    const lakeDy = (car.y - 560) / 125;
    const lakeDist = Math.hypot(lakeDx, lakeDy);
    if (lakeDist < 1.0 && car.z < 20) {
      const push = 1.02 / Math.max(0.01, lakeDist);
      car.x = 940 + lakeDx * push * 220;
      car.y = 560 + lakeDy * push * 125;
      car.vx *= 0.65;
      car.vy *= 0.65;
    }

    // Skid marks & Drift rewards & Nitro flames
    if (car.z <= 2) {
      const rearX = car.x - nfx * 22;
      const rearY = car.y - nfy * 22;
      const prevRearX = prevX - nfx * 22;
      const prevRearY = prevY - nfy * 22;

      if (isDrifting || Math.abs(lateralVel) > 95) {
        for (const side of [-12, 12]) {
          this.skids.push({
            x1: prevRearX + nrx * side,
            y1: prevRearY + nry * side,
            x2: rearX + nrx * side,
            y2: rearY + nry * side,
            color:
              surface === 'asphalt'
                ? '#0F172A'
                : surface === 'dirt' || surface === 'sand'
                ? '#9A3412'
                : '#166534',
            alpha: 0.34,
          });
        }
        if (this.skids.length > 260) {
          this.skids.splice(0, this.skids.length - 260);
        }

        // Tire smoke / dust
        if (Math.random() < 0.65) {
          this.particles.push({
            x: rearX + (Math.random() - 0.5) * 20,
            y: rearY + (Math.random() - 0.5) * 20,
            vx: -car.vx * 0.15 + (Math.random() - 0.5) * 40,
            vy: -car.vy * 0.15 + (Math.random() - 0.5) * 40,
            size: 7 + Math.random() * 7,
            color:
              surface === 'asphalt'
                ? 'rgba(241,245,249,0.75)'
                : surface === 'sand' || surface === 'dirt'
                ? 'rgba(253,186,116,0.75)'
                : 'rgba(134,239,172,0.75)',
            life: 0.42,
            maxLife: 0.42,
          });
        }

        if (car.isPlayer) {
          car.driftTime += dt;
          car.nitro = Math.min(100, car.nitro + 18 * car.spec.driftBoost * dt);
          if (car.driftTime > 0.35) {
            this.chainPoints += 140 * dt;
            this.chainTimer = 2.4;
            if (this.chainPoints > 250 && this.chainMultiplier < 2) {
              this.chainMultiplier = 2;
              this.pushBanner('🔥 ¡DERRAPE x2!', '+NITRO EXTRA', '#FB923C');
            } else if (this.chainPoints > 650 && this.chainMultiplier < 3) {
              this.chainMultiplier = 3;
              this.pushBanner('⚡ ¡MAESTRO DEL DRIFT x3!', '¡INCREÍBLE!', '#FACC15');
            }
          }
        }
      } else if (car.isPlayer) {
        car.driftTime = 0;
      }

      // Nitro exhaust flames
      if (car.nitroActive) {
        for (let k = 0; k < 2; k++) {
          this.particles.push({
            x: rearX + (Math.random() - 0.5) * 10,
            y: rearY + (Math.random() - 0.5) * 10,
            vx: -nfx * (180 + Math.random() * 100) + (Math.random() - 0.5) * 40,
            vy: -nfy * (180 + Math.random() * 100) + (Math.random() - 0.5) * 40,
            size: 7 + Math.random() * 6,
            color: Math.random() < 0.5 ? '#38BDF8' : '#FACC15',
            life: 0.24,
            maxLife: 0.24,
          });
        }
      }
    }
  }

  private updateAiCar(ai: CarState, dt: number): void {
    const pts = this.activeTrackPoints;
    if (!pts.length) return;

    const target = pts[ai.aiTargetWp % pts.length];
    const next = pts[(ai.aiTargetWp + 1) % pts.length];
    const segAngle = Math.atan2(next.y - target.y, next.x - target.x);
    const tx = target.x - Math.sin(segAngle) * ai.aiLaneOffset;
    const ty = target.y + Math.cos(segAngle) * ai.aiLaneOffset;

    if (distSq(ai.x, ai.y, tx, ty) < 130 * 130) {
      ai.aiTargetWp = (ai.aiTargetWp + 1) % pts.length;
    }

    const desiredAngle = Math.atan2(ty - ai.y, tx - ai.x);
    const diff = normalizeAngle(desiredAngle - ai.angle);
    const steer = clamp(diff * 2.4, -1, 1);

    // Gentle rubber-banding in race mode so races stay thrilling
    let gas = 1;
    let nitro = false;
    if (this.mode === 'race') {
      const gap = this.player.totalProgress - ai.totalProgress;
      if (gap > 0.35) {
        nitro = ai.nitro > 35 && Math.abs(diff) < 0.25;
      } else if (gap < -0.45) {
        gas = 0.82;
      }
      if (Math.abs(diff) > 0.75) {
        gas = 0.7;
      }
    } else {
      gas = 0.75;
    }

    this.updateCarPhysics(ai, dt, gas, 0, steer, nitro);
  }

  private resolveCarCollisions(): void {
    const all = [this.player, ...this.aiCars];
    const minDist = 42;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i];
        const b = all[j];
        if (Math.abs(a.z - b.z) > 25) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < minDist) {
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minDist - d) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const relVx = b.vx - a.vx;
          const relVy = b.vy - a.vy;
          const sep = relVx * nx + relVy * ny;
          if (sep < 0) {
            const impulse = -sep * 0.55;
            a.vx -= nx * impulse;
            a.vy -= ny * impulse;
            b.vx += nx * impulse;
            b.vy += ny * impulse;
            if ((a.isPlayer || b.isPlayer) && impulse > 75) {
              sound.playBonk();
              this.spawnBurst(
                (a.x + b.x) / 2,
                (a.y + b.y) / 2,
                '#FACC15',
                6,
                140
              );
            }
          }
        }
      }
    }
  }

  private updateRaceProgress(car: CarState): void {
    const pts = this.activeTrackPoints;
    const n = pts.length;
    const cp = pts[car.nextWp % n];
    const d = Math.hypot(car.x - cp.x, car.y - cp.y);

    if (d < 155) {
      car.nextWp++;
      if (car.nextWp >= n) {
        car.nextWp = 0;
        car.lap++;
        if (car.isPlayer) {
          if (car.lap > this.activeTrackDef.laps && !car.finished) {
            car.finished = true;
            car.finishTime = this.raceElapsed;
            const place = this.getPlayerRacePosition();
            sound.playVictory();
            this.pushBanner(
              place === 1 ? '🏆 ¡1° LUGAR!' : `🏁 ¡${place}° LUGAR!`,
              `${this.activeTrackDef.name} COMPLETADO`,
              '#FACC15'
            );
            this.pendingVictory = {
              gameId: 'forza',
              gameTitle: `Forza Horizon — ${this.activeTrackDef.name}`,
              characterId: this.playerId,
              level: this.selectedLevel,
              maxLevel: TRACKS.length,
              headline:
                place === 1
                  ? '¡CAMPEÓN HORIZON!'
                  : `¡GENIAL! Llegaste ${place}°`,
              statLabel: `Posición: ${place}°/${this.aiCars.length + 1} • Tiempo: ${this.raceElapsed.toFixed(1)}s`,
              medalTitle:
                place === 1 ? 'TROFEO HORIZON' : 'PILOTO VELOZ',
              medalColor: place === 1 ? 'rainbow' : 'gold',
            };
          } else if (!car.finished) {
            sound.playBonus();
            this.pushBanner(
              `🏁 VUELTA ${car.lap} / ${this.activeTrackDef.laps}`,
              car.lap === this.activeTrackDef.laps
                ? '¡ÚLTIMA VUELTA! ¡USA EL NITRO!'
                : '¡SIGUE ASÍ!',
              '#38BDF8'
            );
          }
        }
      } else if (car.isPlayer && car.nextWp % 8 === 0) {
        sound.playCheckpoint();
      }
    }

    // Continuous progress score for accurate live leaderboard
    const nextPt = pts[car.nextWp % n];
    const distToNext = Math.hypot(car.x - nextPt.x, car.y - nextPt.y);
    car.totalProgress =
      (car.lap - 1) + (car.nextWp + clamp(1 - distToNext / 350, 0, 0.99)) / n;
  }

  private getPlayerRacePosition(): number {
    let pos = 1;
    for (const ai of this.aiCars) {
      if (ai.totalProgress > this.player.totalProgress) pos++;
    }
    return pos;
  }

  private updateOpenWorldActivities(dt: number): VictoryData | null {
    // 1. Check jump ramps
    if (this.player.z <= 2 && this.player.speed > 210) {
      for (const ramp of this.ramps) {
        if (distSq(this.player.x, this.player.y, ramp.x, ramp.y) < 58 * 58) {
          this.player.vz = ramp.power + this.player.speed * 0.28;
          this.player.z = 4;
          this.jumpStartX = this.player.x;
          this.jumpStartY = this.player.y;
          this.wasAirborne = true;
          this.player.nitro = Math.min(100, this.player.nitro + 25);
          sound.playJump();
          this.spawnBurst(ramp.x, ramp.y, '#38BDF8', 14, 180);
          break;
        }
      }
    }

    // 2. Check speed traps
    for (const trap of this.speedTraps) {
      if (trap.cooldown > 0) trap.cooldown -= dt;
      if (trap.flash > 0) trap.flash -= dt;
      if (
        trap.cooldown <= 0 &&
        distSq(this.player.x, this.player.y, trap.x, trap.y) < 88 * 88
      ) {
        const kmh = Math.round(this.player.speed * 0.48);
        trap.cooldown = 3.0;
        trap.flash = 0.85;
        const isRecord = kmh > trap.bestKmh;
        if (isRecord) trap.bestKmh = kmh;
        if (kmh > this.bestRadarKmh) this.bestRadarKmh = kmh;
        sound.playSpeedTrap();
        this.addSkillChain(
          kmh * 2,
          `⚡ RADAR: ${kmh} KM/H`,
          isRecord ? '#38BDF8' : '#A855F7'
        );
      }
    }

    // 3. Check Horizon Stars
    for (const star of this.stars) {
      if (star.collected) continue;
      if (distSq(this.player.x, this.player.y, star.x, star.y) < 56 * 56) {
        star.collected = true;
        this.starsCollected++;
        this.player.nitro = 100;
        sound.playCollect();
        this.spawnBurst(star.x, star.y, '#FACC15', 16, 200);
        this.addSkillChain(
          500,
          `⭐ ESTRELLA ${this.starsCollected}/${this.stars.length}`,
          '#FACC15'
        );

        if (this.starsCollected >= this.stars.length) {
          sound.playVictory();
          return {
            gameId: 'forza',
            gameTitle: 'Forza Horizon — Isla Completa',
            characterId: this.playerId,
            level: this.selectedLevel,
            maxLevel: TRACKS.length,
            headline: '¡TODAS LAS ESTRELLAS HORIZON!',
            statLabel: `⭐ ${this.starsCollected}/${this.stars.length} • ⚡ Máx ${this.bestRadarKmh} km/h`,
            medalTitle: 'LEYENDA DEL MUNDO ABIERTO',
            medalColor: 'rainbow',
          };
        }
      }
    }

    return null;
  }

  private addSkillChain(pts: number, label: string, color: string): void {
    this.chainPoints += pts;
    this.chainTimer = 2.8;
    if (this.chainPoints > 900) this.chainMultiplier = 3;
    else if (this.chainPoints > 350) this.chainMultiplier = 2;
    this.pushBanner(label, `+${Math.round(pts)} PTS HORIZON`, color);
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 6,
        color,
        life: 0.48,
        maxLife: 0.48,
      });
    }
  }

  // ==================== RENDERING ====================

  public render(ctx: CanvasRenderingContext2D): void {
    if (this.mode === 'hub') {
      this.renderHub(ctx);
      return;
    }

    ctx.save();
    // Ocean base outside world bounds
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Apply camera transform
    ctx.translate(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    this.renderWorldBiomes(ctx);
    this.renderRoads(ctx);
    this.renderSkids(ctx);

    if (this.mode === 'openworld') {
      this.renderRamps(ctx);
      this.renderSpeedTraps(ctx);
      this.renderStars(ctx);
    } else {
      this.renderRaceCheckpoints(ctx);
    }

    this.renderProps(ctx);
    this.renderParticles(ctx);

    // Draw AI cars & player (sort airborne car on top)
    const drawList = [...this.aiCars, this.player].sort((a, b) => a.z - b.z);
    for (const car of drawList) {
      this.renderCar(ctx, car);
    }

    ctx.restore();

    // Screen-space HUD
    this.renderHud(ctx);
  }

  private renderHub(ctx: CanvasRenderingContext2D): void {
    // Horizon sunset gradient background
    const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.45, '#1E1B4B');
    grad.addColorStop(0.82, '#BE185D');
    grad.addColorStop(1, '#F97316');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Animated speed stripes in background
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 6; i++) {
      const sx = ((this.time * 180 + i * 260) % (GAME_WIDTH + 300)) - 150;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 70, 0);
      ctx.lineTo(sx - 90, GAME_HEIGHT);
      ctx.lineTo(sx - 160, GAME_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Header
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 46px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏎️ FESTIVAL FORZA HORIZON 🏁', GAME_WIDTH / 2, 62);

    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 22px "Fredoka", "Trebuchet MS", sans-serif';
    ctx.fillText(
      '1. ELIGE TU SUPERCOCHE   •   2. ELIGE CARRERA O MUNDO ABIERTO',
      GAME_WIDTH / 2,
      118
    );
    ctx.restore();

    // 4 Car selection cards
    const cardW = 282;
    const cardH = 228;
    const gap = 22;
    const startX = (GAME_WIDTH - (cardW * 4 + gap * 3)) / 2;
    const cardY = 176;

    for (let i = 0; i < CAR_SPECS.length; i++) {
      const spec = CAR_SPECS[i];
      const selected = i === this.selectedCarIndex;
      const x = startX + i * (cardW + gap);
      const y = cardY;

      ctx.save();
      ctx.fillStyle = selected ? '#FACC15' : 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = selected ? '#FFFFFF' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = selected ? 6 : 3;
      fillRoundRect(ctx, x, y, cardW, cardH, 24);
      ctx.fill();
      ctx.stroke();

      // Car preview stage
      ctx.fillStyle = selected ? '#1E293B' : 'rgba(30, 41, 59, 0.85)';
      fillRoundRect(ctx, x + 14, y + 14, cardW - 28, 92, 16);
      ctx.fill();

      // Render rotating/bobbing top-down car preview
      ctx.save();
      ctx.translate(x + cardW / 2, y + 60);
      ctx.scale(1.45, 1.45);
      ctx.rotate(Math.sin(this.time * 1.8 + i) * 0.14);
      this.drawCarShape(ctx, spec, false, 0);
      ctx.restore();

      // Name & subtitle
      ctx.fillStyle = selected ? '#0F172A' : '#FFFFFF';
      ctx.font = '900 22px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.name, x + cardW / 2, y + 126);

      ctx.fillStyle = selected ? '#7C2D12' : '#CBD5E1';
      ctx.font = '700 15px "Fredoka", sans-serif';
      ctx.fillText(spec.subtitle, x + cardW / 2, y + 148);

      // 3 compact stat bars
      const stats = [
        { label: 'VEL', val: spec.statSpeed, color: '#EF4444' },
        { label: 'ACEL', val: spec.statAccel, color: '#38BDF8' },
        { label: '4x4', val: spec.statOffroad, color: '#22C55E' },
      ];
      stats.forEach((st, idx) => {
        const sy = y + 168 + idx * 17;
        ctx.fillStyle = selected ? '#1E293B' : '#E2E8F0';
        ctx.font = '800 12px "Fredoka", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(st.label, x + 22, sy + 5);
        ctx.fillStyle = selected ? 'rgba(15,23,42,0.22)' : 'rgba(255,255,255,0.18)';
        fillRoundRect(ctx, x + 66, sy, cardW - 88, 10, 5);
        ctx.fill();
        ctx.fillStyle = st.color;
        fillRoundRect(ctx, x + 66, sy, (cardW - 88) * st.val, 10, 5);
        ctx.fill();
      });

      ctx.restore();
    }

    // Circuit selector bar
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CIRCUITO DE CARRERA (1–5):', GAME_WIDTH / 2, 452);
    ctx.restore();

    const pillW = 222;
    const pillH = 82;
    const pillGap = 16;
    const pillStartX = (GAME_WIDTH - (pillW * 5 + pillGap * 4)) / 2;
    const pillY = 486;

    for (let i = 0; i < TRACKS.length; i++) {
      const tr = TRACKS[i];
      const active = this.selectedLevel === i + 1;
      const px = pillStartX + i * (pillW + pillGap);
      ctx.save();
      ctx.fillStyle = active ? tr.accent : 'rgba(15, 23, 42, 0.72)';
      ctx.strokeStyle = active ? '#FFFFFF' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = active ? 5 : 2.5;
      fillRoundRect(ctx, px, pillY, pillW, pillH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 17px "Fredoka", sans-serif';
      ctx.fillText(`${i + 1}. ${tr.name}`, px + pillW / 2, pillY + 30);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '700 14px "Fredoka", sans-serif';
      ctx.fillText(tr.biomeLabel, px + pillW / 2, pillY + 56);
      ctx.restore();
    }

    // Two big launch buttons: RACE vs OPEN WORLD
    drawTactileButton(ctx, {
      rect: this.hubRaceBtn,
      label: `🏁 ¡CORRER CARRERA ${this.selectedLevel}!`,
      sublabel: TRACKS[this.selectedLevel - 1].name,
      bg: '#EC4899',
      border: '#9D174D',
      fontSize: 30,
      radius: 26,
    });

    drawTactileButton(ctx, {
      rect: this.hubOpenWorldBtn,
      label: '🌍 ¡MUNDO ABIERTO!',
      sublabel: 'Explora toda la isla • Rampas • Estrellas • Radares',
      bg: '#0EA5E9',
      border: '#0369A1',
      fontSize: 30,
      radius: 26,
    });
  }

  private renderWorldBiomes(ctx: CanvasRenderingContext2D): void {
    // Island lush valley base
    ctx.fillStyle = '#4ADE80';
    fillRoundRect(ctx, 110, 110, WORLD_W - 220, WORLD_H - 360, 180);
    ctx.fill();

    // Northern Forest biome (darker green)
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(1050, 660, 920, 520, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Eastern Canyon / Desert biome
    ctx.fillStyle = '#FDBA74';
    ctx.beginPath();
    ctx.ellipse(2850, 1340, 740, 820, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Inner terracotta mesas
    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.ellipse(2780, 1280, 150, 95, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C2410C';
    ctx.beginPath();
    ctx.ellipse(2780, 1270, 105, 65, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Southern Golden Beach (Costa del Sol)
    ctx.fillStyle = '#FDE68A';
    fillRoundRect(ctx, 140, 1880, WORLD_W - 280, 470, 120);
    ctx.fill();

    // Animated ocean foam waves along southern coast
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    for (let wx = 120; wx <= WORLD_W - 120; wx += 40) {
      const wy = 2345 + Math.sin(wx * 0.012 + this.time * 2.5) * 14;
      if (wx === 120) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Alpine Lake in the North Forest
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.ellipse(940, 560, 215, 120, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Festival Horizon Plaza (center of the island)
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(1800, 1360, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Festival Drift Ring & Stage
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 6;
    ctx.setLineDash([22, 16]);
    ctx.beginPath();
    ctx.arc(1800, 1360, 135, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Festival Stage roof
    ctx.fillStyle = '#EC4899';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    fillRoundRect(ctx, 1715, 1320, 170, 80, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 22px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HORIZON', 1800, 1360);
  }

  private renderRoads(ctx: CanvasRenderingContext2D): void {
    if (this.mode === 'openworld') {
      // Draw all island roads so you can explore seamlessly
      for (let i = 0; i < this.smoothTracks.length; i++) {
        this.drawRoadLoop(
          ctx,
          this.smoothTracks[i],
          TRACKS[i].surface,
          false,
          TRACKS[i].accent
        );
      }
    } else {
      // Draw subtle background roads + bold active race circuit with curbs
      this.drawRoadLoop(
        ctx,
        this.activeTrackPoints,
        this.activeTrackDef.surface,
        true,
        this.activeTrackDef.accent
      );
    }
  }

  private drawRoadLoop(
    ctx: CanvasRenderingContext2D,
    pts: Vec2[],
    surface: 'asphalt' | 'dirt',
    isActiveRace: boolean,
    accent: string
  ): void {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    };

    // Outer shoulder / racing curb
    trace();
    ctx.strokeStyle = isActiveRace
      ? '#EF4444'
      : surface === 'dirt'
      ? '#9A3412'
      : '#1E293B';
    ctx.lineWidth = ROAD_HALF_W * 2 + 22;
    ctx.stroke();

    if (isActiveRace) {
      trace();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = ROAD_HALF_W * 2 + 22;
      ctx.setLineDash([28, 28]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Road body
    trace();
    ctx.strokeStyle = surface === 'dirt' ? '#C2783C' : '#334155';
    ctx.lineWidth = ROAD_HALF_W * 2;
    ctx.stroke();

    // Center dashed racing line
    trace();
    ctx.strokeStyle = isActiveRace
      ? accent
      : surface === 'dirt'
      ? 'rgba(254, 240, 138, 0.45)'
      : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 6;
    ctx.setLineDash([28, 32]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Start/Finish checkered line on active race
    if (isActiveRace) {
      const p0 = pts[0];
      const p1 = pts[1];
      const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.save();
      ctx.translate(p0.x, p0.y);
      ctx.rotate(ang);
      const sq = 16;
      const rows = Math.floor((ROAD_HALF_W * 2) / sq);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#0F172A';
          ctx.fillRect(
            -sq + c * sq,
            -ROAD_HALF_W + r * sq,
            sq,
            sq
          );
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  private renderRaceCheckpoints(ctx: CanvasRenderingContext2D): void {
    const pts = this.activeTrackPoints;
    const n = pts.length;
    const nextIdx = this.player.nextWp % n;

    // Draw glowing arrow guide toward next checkpoint
    const cp = pts[nextIdx];
    const nextCp = pts[(nextIdx + 1) % n];
    const ang = Math.atan2(nextCp.y - cp.y, nextCp.x - cp.x);

    ctx.save();
    ctx.translate(cp.x, cp.y);
    ctx.rotate(ang);

    // Horizon checkpoint pylons
    const pulse = 0.75 + Math.sin(this.time * 8) * 0.25;
    ctx.fillStyle = this.activeTrackDef.accent;
    ctx.globalAlpha = 0.35 * pulse;
    ctx.fillRect(-14, -ROAD_HALF_W, 28, ROAD_HALF_W * 2);
    ctx.globalAlpha = 1;

    for (const side of [-ROAD_HALF_W - 8, ROAD_HALF_W + 8]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = this.activeTrackDef.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, side, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Chevron arrow
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(14, 0);
    ctx.lineTo(-12, 22);
    ctx.stroke();
    ctx.restore();
  }

  private renderRamps(ctx: CanvasRenderingContext2D): void {
    for (const r of this.ramps) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      fillRoundRect(ctx, -r.h / 2, -r.w / 2, r.h, r.w, 12);
      ctx.fill();
      ctx.stroke();

      // Launch chevrons
      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 6;
      for (const ox of [-22, 4, 28]) {
        ctx.beginPath();
        ctx.moveTo(ox - 10, -18);
        ctx.lineTo(ox + 8, 0);
        ctx.lineTo(ox - 10, 18);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderSpeedTraps(ctx: CanvasRenderingContext2D): void {
    for (const t of this.speedTraps) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);

      // Glowing radar beam
      ctx.strokeStyle =
        t.flash > 0 ? '#FACC15' : 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = t.flash > 0 ? 14 : 6;
      ctx.beginPath();
      ctx.moveTo(0, -t.width / 2);
      ctx.lineTo(0, t.width / 2);
      ctx.stroke();

      // Radar towers
      for (const sy of [-t.width / 2, t.width / 2]) {
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, sy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private renderStars(ctx: CanvasRenderingContext2D): void {
    for (const s of this.stars) {
      if (s.collected) continue;
      // Glowing halo
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.arc(
        s.x,
        s.y,
        34 + Math.sin(this.time * 4 + s.pulse) * 6,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
      drawStar(ctx, s.x, s.y, 24, this.time * 2 + s.pulse);
    }
  }

  private renderProps(ctx: CanvasRenderingContext2D): void {
    for (const p of this.props) {
      // Quick viewport cull
      if (
        Math.abs(p.x - this.camX) > 950 ||
        Math.abs(p.y - this.camY) > 650
      ) {
        continue;
      }
      ctx.save();
      ctx.translate(p.x, p.y);

      if (p.kind === 'pine') {
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        ctx.beginPath();
        ctx.arc(6, 8, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.arc(-4, -4, p.r * 0.62, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'palm') {
        ctx.fillStyle = 'rgba(15,23,42,0.15)';
        ctx.beginPath();
        ctx.arc(8, 10, p.r * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        for (let k = 0; k < 5; k++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * k) / 5);
          ctx.beginPath();
          ctx.ellipse(p.r * 0.55, 0, p.r * 0.65, p.r * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#92400E';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'cactus') {
        ctx.fillStyle = '#15803D';
        ctx.strokeStyle = '#052E16';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#B45309';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.72, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderSkids(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const s of this.skids) {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.alpha;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * (p.life / p.maxLife)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderCar(ctx: CanvasRenderingContext2D, car: CarState): void {
    const scale = 1 + car.z * 0.0048;

    // Ground shadow
    ctx.save();
    ctx.translate(car.x + 7 + car.z * 0.4, car.y + 9 + car.z * 0.55);
    ctx.rotate(car.angle);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    fillRoundRect(ctx, -30, -17, 60, 34, 12);
    ctx.fill();
    ctx.restore();

    // Car body
    ctx.save();
    ctx.translate(car.x, car.y - car.z * 0.45);
    ctx.rotate(car.angle);
    ctx.scale(scale, scale);
    this.drawCarShape(ctx, car.spec, car.nitroActive, car.steerAngle);
    ctx.restore();

    // Name tag above AI rivals
    if (!car.isPlayer) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      fillRoundRect(ctx, car.x - 36, car.y - 44, 72, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 12px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(car.aiName, car.x, car.y - 34);
      ctx.restore();
    }
  }

  private drawCarShape(
    ctx: CanvasRenderingContext2D,
    spec: CarSpec,
    nitroActive: boolean,
    steerAngle: number
  ): void {
    // 4 tires (front tires visibly turn!)
    ctx.fillStyle = '#0F172A';
    // Rear tires
    fillRoundRect(ctx, -23, -20, 15, 7, 3);
    ctx.fill();
    fillRoundRect(ctx, -23, 13, 15, 7, 3);
    ctx.fill();
    // Front tires
    for (const fy of [-17, 17]) {
      ctx.save();
      ctx.translate(15, fy);
      ctx.rotate(steerAngle);
      fillRoundRect(ctx, -7, -3.5, 14, 7, 3);
      ctx.fill();
      ctx.restore();
    }

    // Supercar chassis
    ctx.fillStyle = spec.bodyColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    fillRoundRect(ctx, -30, -16, 60, 32, 11);
    ctx.fill();
    ctx.stroke();

    // Racing stripe
    ctx.fillStyle = spec.stripeColor;
    ctx.fillRect(-28, -4.5, 56, 9);

    // Rear spoiler
    ctx.fillStyle = spec.accentColor;
    fillRoundRect(ctx, -31, -16, 7, 32, 3);
    ctx.fill();

    // Cockpit windshield
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    fillRoundRect(ctx, -10, -11, 24, 22, 7);
    ctx.fill();
    ctx.stroke();

    // Headlights
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(25, -13, 4, 7);
    ctx.fillRect(25, 6, 4, 7);

    // Nitro glow tail
    if (nitroActive) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(-30, -8);
      ctx.lineTo(-48 - Math.random() * 14, 0);
      ctx.lineTo(-30, 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  private renderHud(ctx: CanvasRenderingContext2D): void {
    // Top-left Mode / Garage button (next to global back button)
    drawTactileButton(ctx, {
      rect: this.hubModeBtn,
      label: '🏎️ MODO / COCHE',
      bg: '#6366F1',
      border: '#3730A3',
      fontSize: 19,
      radius: 18,
    });

    if (this.mode === 'openworld') {
      drawTactileButton(ctx, {
        rect: this.finishExploreBtn,
        label: '🏆 TERMINAR',
        bg: '#10B981',
        border: '#047857',
        fontSize: 19,
        radius: 18,
      });
    }

    // Center-top info pill
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    fillRoundRect(ctx, GAME_WIDTH / 2 - 220, 18, 440, 68, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (this.mode === 'race') {
      const pos = this.getPlayerRacePosition();
      ctx.fillStyle = '#FACC15';
      ctx.font = '900 28px "Fredoka", sans-serif';
      ctx.fillText(
        `${pos}° / ${this.aiCars.length + 1}   •   VUELTA ${Math.min(this.player.lap, this.activeTrackDef.laps)}/${this.activeTrackDef.laps}`,
        GAME_WIDTH / 2,
        42
      );
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '700 15px "Fredoka", sans-serif';
      ctx.fillText(
        `${this.activeTrackDef.name}  •  ${this.raceElapsed.toFixed(1)}s`,
        GAME_WIDTH / 2,
        68
      );
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.font = '900 24px "Fredoka", sans-serif';
      ctx.fillText(
        `⭐ ${this.starsCollected}/${this.stars.length}   •   🔥 ${Math.round(this.skillPoints)} PTS`,
        GAME_WIDTH / 2,
        42
      );
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 15px "Fredoka", sans-serif';
      ctx.fillText(
        `MUNDO ABIERTO  •  ⚡ RÉCORD RADAR: ${this.bestRadarKmh} KM/H`,
        GAME_WIDTH / 2,
        68
      );
    }
    ctx.restore();

    // Skill chain combo badge
    if (this.chainPoints > 20 && this.chainTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(234, 88, 12, 0.92)';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 4;
      fillRoundRect(ctx, GAME_WIDTH / 2 - 150, 96, 300, 44, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 22px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `🔥 CADENA: ${Math.round(this.chainPoints)} × ${this.chainMultiplier}`,
        GAME_WIDTH / 2,
        118
      );
      ctx.restore();
    }

    // Event pop-up banners
    this.banners.forEach((b, idx) => {
      const alpha = clamp(b.timer * 1.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      const by = 152 + idx * 72;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      fillRoundRect(ctx, GAME_WIDTH / 2 - 220, by, 440, 62, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.font = '900 24px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, GAME_WIDTH / 2, by + 23);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px "Fredoka", sans-serif';
      ctx.fillText(b.subtext, GAME_WIDTH / 2, by + 46);
      ctx.restore();
    });

    // Countdown overlay
    if (this.mode === 'race' && this.countdown > 0) {
      const label = Math.ceil(this.countdown).toString();
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.arc(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, 86, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      ctx.font = '900 104px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(label, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 14);
      ctx.fillText(label, GAME_WIDTH / 2, GAME_HEIGHT / 2 - 14);
      ctx.restore();
    }

    // Minimap (top-right below mute button)
    this.renderMinimap(ctx);

    // Forza-style Speedometer + Nitro Gauge (bottom center)
    this.renderSpeedometer(ctx);

    // Touch controls
    drawTactileButton(ctx, {
      rect: this.leftBtn,
      label: '◀',
      sublabel: 'IZQ',
      bg: '#2563EB',
      border: '#1E3A8A',
      fontSize: 42,
      pressed: this.leftHeld,
      radius: 26,
    });
    drawTactileButton(ctx, {
      rect: this.rightBtn,
      label: '▶',
      sublabel: 'DER',
      bg: '#2563EB',
      border: '#1E3A8A',
      fontSize: 42,
      pressed: this.rightHeld,
      radius: 26,
    });
    drawTactileButton(ctx, {
      rect: this.brakeBtn,
      label: 'DERRAPE',
      sublabel: 'FRENO',
      bg: '#F97316',
      border: '#9A3412',
      fontSize: 22,
      pressed: this.brakeHeld,
      radius: 24,
    });
    drawTactileButton(ctx, {
      rect: this.gasBtn,
      label: 'GAS',
      sublabel: 'ACELERAR',
      bg: '#22C55E',
      border: '#15803D',
      fontSize: 34,
      pressed: this.gasHeld,
      radius: 28,
    });
    drawTactileButton(ctx, {
      rect: this.nitroBtn,
      label: '⚡ NITRO',
      sublabel: `${Math.round(this.player.nitro)}%`,
      bg: this.player.nitro > 10 ? '#06B6D4' : '#64748B',
      border: this.player.nitro > 10 ? '#0E7490' : '#334155',
      fontSize: 24,
      pressed: this.nitroHeld,
      radius: 22,
    });
  }

  private renderMinimap(ctx: CanvasRenderingContext2D): void {
    const mw = 196;
    const mh = 142;
    const mx = GAME_WIDTH - mw - 24;
    const my = 98;
    const sx = mw / WORLD_W;
    const sy = mh / WORLD_H;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    fillRoundRect(ctx, mx, my, mw, mh, 16);
    ctx.fill();
    ctx.stroke();

    // Draw road(s) on minimap
    const loopsToDraw =
      this.mode === 'openworld' ? this.smoothTracks : [this.activeTrackPoints];
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 3;
    for (const pts of loopsToDraw) {
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const px = mx + p.x * sx;
        const py = my + p.y * sy;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.stroke();
    }

    // Open world uncollected stars
    if (this.mode === 'openworld') {
      ctx.fillStyle = '#FACC15';
      for (const s of this.stars) {
        if (s.collected) continue;
        ctx.beginPath();
        ctx.arc(mx + s.x * sx, my + s.y * sy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // AI cars
    for (const ai of this.aiCars) {
      ctx.fillStyle = ai.spec.bodyColor;
      ctx.beginPath();
      ctx.arc(mx + ai.x * sx, my + ai.y * sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mx + this.player.x * sx, my + this.player.y * sy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private renderSpeedometer(ctx: CanvasRenderingContext2D): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 84;
    const r = 64;
    const kmh = Math.round(this.player.speed * 0.48);
    const ratio = clamp(kmh / 340, 0, 1);
    const gear = clamp(Math.floor(kmh / 52) + 1, 1, 6);

    ctx.save();
    // Dark dial
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // RPM arc background
    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, startA, endA);
    ctx.stroke();

    // Active speed arc
    ctx.strokeStyle = this.player.nitroActive
      ? '#38BDF8'
      : ratio > 0.8
      ? '#EF4444'
      : '#FACC15';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 12, startA, startA + (endA - startA) * ratio);
    ctx.stroke();

    // Speed text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${kmh}`, cx, cy - 4);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 13px "Fredoka", sans-serif';
    ctx.fillText(`KM/H • M${gear}`, cx, cy + 22);

    // Nitro bar under dial
    const bw = 126;
    const bh = 10;
    ctx.fillStyle = 'rgba(15,23,42,0.85)';
    fillRoundRect(ctx, cx - bw / 2, cy + r - 12, bw, bh, 5);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    fillRoundRect(
      ctx,
      cx - bw / 2,
      cy + r - 12,
      bw * (this.player.nitro / 100),
      bh,
      5
    );
    ctx.fill();

    ctx.restore();
  }
}

// Keep unused import check happy if needed
void isPointInRect;
