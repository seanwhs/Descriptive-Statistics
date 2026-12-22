import { useMemo, useRef, useState, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text } from "@react-three/drei";
import * as THREE from "three";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, Trophy, Lightbulb, MousePointerClick } from "lucide-react";

/* ------------------------------------------------------------------ */
/* data: deterministic rounds (seeded, like every dataset in the suite) */
/* ------------------------------------------------------------------ */

interface Round {
  name: string;
  story: string;
  values: number[];
  outliers: Set<number>; // indices that are flagged outliers
  hint: string;
}

function makeRounds(): Round[] {
  const r1 = new Array(24).fill(0).map((_, i) => Math.round(300000 + Math.sin(i * 2.7) * 55000 + ((i * 37) % 23) * 4200));
  r1[3] = 830000; r1[11] = 760000; r1[19] = 860000;
  const r2 = new Array(20).fill(0).map((_, i) => Math.round(1750 + Math.cos(i * 1.9) * 260 + ((i * 53) % 17) * 38));
  r2[5] = 2900; r2[14] = 270;
  const r3 = new Array(22).fill(0).map((_, i) => Math.round(3.9 + Math.sin(i * 3.1) * 0.55 + ((i * 61) % 13) * 0.045));
  r3[8] = 1.2; r3[16] = 5.0; r3[21] = 1.0;
  return [
    {
      name: "Round 1 — California prices",
      story: "267 sale prices, squeezed to 24. Three luxury sales hide in the field.",
      values: r1,
      outliers: new Set([3, 11, 19]),
      hint: "Prices cluster near $300k. Anything far above the pack is a luxury sale — but is it an error, or just expensive? Click and find out.",
    },
    {
      name: "Round 2 — House areas",
      story: "Typical areas sit near 1,750 sq ft. One mansion, one tiny studio.",
      values: r2,
      outliers: new Set([5, 14]),
      hint: "Outliers cut both ways — a 2,900 sq ft mansion AND a 270 sq ft studio both sit beyond Tukey fences.",
    },
    {
      name: "Round 3 — Satisfaction scores",
      story: "Buyer satisfaction on a 1–5 scale. Some scores are impossible.",
      values: r3,
      outliers: new Set([8, 16, 21]),
      hint: "On ordinal scales, extreme values may be data-entry errors (a 1.2 satisfaction?). The audit question is always: error or truth?",
    },
  ];
}

function stats(values: number[], removed: Set<number>) {
  const kept = values.filter((_, i) => !removed.has(i));
  const n = kept.length;
  const sorted = [...kept].sort((a, b) => a - b);
  const mean = kept.reduce((s, v) => s + v, 0) / (n || 1);
  const median = n === 0 ? 0 : n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const variance = n > 1 ? kept.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0;
  const sd = Math.sqrt(variance);
  return { n, mean, median, sd };
}

/* ------------------------------------------------------------------ */
/* 3D scene                                                            */
/* ------------------------------------------------------------------ */

function Orb({
  value,
  index,
  normY,
  x,
  z,
  removed,
  correct,
  revealed,
  onClick,
}: {
  value: number;
  index: number;
  normY: number;
  x: number;
  z: number;
  removed: boolean;
  correct: boolean;
  revealed: boolean;
  onClick: () => void;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const isTrueOutlier = correct;
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!mesh.current || removed) return;
    const t = state.clock.elapsedTime;
    mesh.current.position.y = normY + Math.sin(t * 1.1 + index) * 0.05;
    const target = hovered ? 1.35 : 1;
    mesh.current.scale.setScalar(THREE.MathUtils.lerp(mesh.current.scale.x, target, 0.15));
  });

  if (removed) {
    return (
      <mesh position={[x, normY, z]} scale={0.04}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#4B5563" transparent opacity={0.5} />
      </mesh>
    );
  }

  return (
    <group position={[x, normY, z]}>
      <mesh
        ref={mesh}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        <sphereGeometry args={[0.22, 28, 28]} />
        <meshStandardMaterial
          color={revealed && isTrueOutlier ? "#FF6A3B" : "#15857A"}
          emissive={revealed && isTrueOutlier ? "#FF6A3B" : hovered ? "#3FD0C0" : "#15857A"}
          emissiveIntensity={revealed && isTrueOutlier ? 0.9 : hovered ? 0.7 : 0.28}
          roughness={0.3}
          metalness={0.15}
        />
      </mesh>
      {(hovered || revealed) && (
        <Text
          position={[0, 0.42, 0]}
          fontSize={0.14}
          color={revealed && isTrueOutlier ? "#FFB394" : "#E6F2F0"}
          anchorX="center"
          outlineWidth={0.01}
          outlineColor="#0B1C2C"
        >
          {formatValue(value)}
        </Text>
      )}
    </group>
  );
}

function formatValue(v: number): string {
  if (v >= 1000) return `$${Math.round(v / 1000)}k`;
  return v % 1 === 0 ? String(v) : v.toFixed(1);
}

function Field({
  round,
  removed,
  revealed,
  onPick,
}: {
  round: Round;
  removed: Set<number>;
  revealed: boolean;
  onPick: (index: number) => void;
}) {
  const { min, max } = useMemo(() => {
    const vals = round.values;
    return { min: Math.min(...vals), max: Math.max(...vals) };
  }, [round]);

  const orbs = round.values.map((v, i) => {
    const normY = ((v - min) / (max - min || 1)) * 3.2 - 1.6;
    return (
      <Orb
        key={i}
        index={i}
        value={v}
        normY={normY}
        x={((i % 8) - 3.5) * 1.05}
        z={Math.floor(i / 8) * 1.05 - 1.05}
        removed={removed.has(i)}
        correct={round.outliers.has(i)}
        revealed={revealed}
        onClick={() => onPick(i)}
      />
    );
  });

  return (
    <>
      {orbs}
      {/* grid floor */}
      <gridHelper args={[10, 10, "#2E4650", "#1E2F38"]} position={[0, -2.1, 0]} />
      {/* baseline marker */}
      <mesh position={[0, -2.1, 0]}>
        <cylinderGeometry args={[3.6, 3.6, 0.02, 48]} />
        <meshStandardMaterial color="#15857A" transparent opacity={0.14} />
      </mesh>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the game page                                                       */
/* ------------------------------------------------------------------ */

export function Game() {
  const rounds = useMemo(makeRounds, []);
  const [roundIdx, setRoundIdx] = useState(0);
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [found, setFound] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const round = rounds[roundIdx];
  const live = stats(round.values, removed);
  const before = stats(round.values, new Set());
  const totalOutliers = round.outliers.size;
  const done = found === totalOutliers;

  const pick = useCallback(
    (index: number) => {
      if (revealed || removed.has(index)) return;
      const nextRemoved = new Set(removed);
      if (round.outliers.has(index)) {
        nextRemoved.add(index);
        setFound((f) => f + 1);
        setScore((s) => s + 100);
        setMessage(`Sale #${index + 1} (${formatValue(round.values[index])}) — flagged. Watch the mean duck toward the crowd.`);
      } else {
        setScore((s) => Math.max(0, s - 25));
        setMessage(
          `${formatValue(round.values[index])} is a typical value — it lives within the pack. Clicking typical values costs 25 points.`,
        );
      }
      setRemoved(nextRemoved);
    },
    [removed, revealed, round],
  );

  const resetRound = (idx = roundIdx) => {
    setRoundIdx(idx);
    setRemoved(new Set());
    setRevealed(false);
    setFound(0);
    setMessage(null);
  };

  return (
    <div className="container py-10">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="accent">3D simulation</Badge>
        <h1 className="text-3xl font-bold tracking-tight">Outlier Observatory</h1>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <Trophy className="h-4 w-4 text-accent" />
          <span className="font-mono font-semibold">{score}</span>
        </div>
      </div>
      <p className="mt-2 max-w-2xl text-muted-foreground leading-relaxed">
        {round.story} Hunt the outliers the way Chapter 10 of the book teaches: click a value to
        remove it, and watch the <strong>mean</strong> flee toward the crowd while the{" "}
        <strong>median</strong> barely moves. Find all {totalOutliers} to clear the round.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* 3D field */}
        <div className="relative h-[460px] rounded-xl border bg-[#0B1C2C] overflow-hidden">
          <Canvas camera={{ position: [0, 2.4, 7.5], fov: 50 }} dpr={[1, 1.75]}>
            <color attach="background" args={["#0B1C2C"]} />
            <ambientLight intensity={0.5} />
            <directionalLight position={[5, 8, 5]} intensity={1.2} />
            <pointLight position={[-6, 2, 4]} intensity={0.5} color="#FF6A3B" />
            <Field round={round} removed={removed} revealed={revealed} onPick={pick} />
            <OrbitControls enablePan={false} minDistance={4.5} maxDistance={12} maxPolarAngle={Math.PI / 1.7} />
          </Canvas>
          <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-black/50 px-3 py-2 text-xs text-white/90 backdrop-blur">
            <MousePointerClick className="mr-1.5 inline h-3.5 w-3.5" />
            Click an orb to remove it · drag to orbit · scroll to zoom
          </div>
          {done && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="rounded-xl border bg-card p-8 text-center shadow-xl max-w-sm">
                <Trophy className="mx-auto h-10 w-10 text-accent" />
                <h3 className="mt-3 text-xl font-bold">Round cleared!</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  You found all {totalOutliers} outliers with{" "}
                  {removed.size - totalOutliers} miss{removed.size - totalOutliers === 1 ? "" : "es"}.{" "}
                  {before.sd > live.sd
                    ? `Removing them cut the standard deviation by ${(((before.sd - live.sd) / before.sd) * 100).toFixed(1)}% — the outliers' real leverage is on spread.`
                    : "The spread barely moved — these values were less extreme than they looked."}
                </p>
                <div className="mt-5 flex justify-center gap-2">
                  <Button onClick={() => resetRound(roundIdx)} className="gap-2">
                    <RefreshCw className="h-4 w-4" /> Replay
                  </Button>
                  {roundIdx < rounds.length - 1 && (
                    <Button variant="outline" onClick={() => resetRound(roundIdx + 1)}>
                      Next round →
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* HUD */}
        <aside className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{round.name}</span>
              <Badge variant="secondary">{roundIdx + 1}/{rounds.length}</Badge>
            </div>
            <div className="mt-3 text-xs text-muted-foreground">
              Outliers found: {found}/{totalOutliers}
            </div>
            <Progress value={(found / totalOutliers) * 100} className="mt-2" />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Stat label="Mean" value={formatStat(live.mean)} prev={formatStat(before.mean)} moved={live.mean !== before.mean} />
              <Stat label="Median" value={formatStat(live.median)} prev={formatStat(before.median)} moved={live.median !== before.median} />
              <Stat label="SD" value={formatStat(live.sd)} prev={formatStat(before.sd)} moved={live.sd !== before.sd} />
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground leading-relaxed">
              n live: {live.n} · n original: {round.values.length}
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Lightbulb className="h-4 w-4 text-accent" /> Round hint
            </div>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{round.hint}</p>
          </div>

          {message && (
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 text-xs leading-relaxed text-primary">
              {message}
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 gap-2" onClick={() => resetRound(roundIdx)}>
              <RefreshCw className="h-4 w-4" /> Restart
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setRevealed(true)}
              disabled={revealed}
            >
              Reveal all outliers
            </Button>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Teaching note from the book: removing genuine outliers is a <em>decision</em>, not a reflex.
            Here the reveal shows what Tukey's fences would flag — in the workbook you will also log
            the <em>why</em> for every one.
          </p>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, prev, moved }: { label: string; value: string; prev: string; moved: boolean }) {
  return (
    <div className="rounded-lg bg-secondary/60 px-2 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={"font-mono text-sm font-bold " + (moved ? "text-accent" : "")}>{value}</div>
      {moved && <div className="text-[10px] text-muted-foreground line-through">{prev}</div>}
    </div>
  );
}

function formatStat(v: number): string {
  if (v >= 1000) return (v / 1000).toFixed(0) + "k";
  if (v >= 10) return v.toFixed(1);
  return v.toFixed(2);
}
