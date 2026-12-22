import { Link } from "react-router-dom";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import {
  BookOpen,
  GraduationCap,
  Gamepad2,
  Boxes,
  FileDown,
  Sparkles,
  Sigma,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HeroOrbs } from "@/game/hero-scene";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Two complete books",
    desc: "The Main Book (14 chapters, from populations to correlation) and the Companion Workbook (9 labs with worked answer keys) — readable online in full.",
    to: "/books",
    cta: "Read the books",
  },
  {
    icon: GraduationCap,
    title: "8-part engineering series",
    desc: "Build stattool from an empty folder: typed config, honest loaders, every statistic from scratch, 55 tests, ruff + mypy --strict clean, packaged as a wheel.",
    to: "/tutorials",
    cta: "Start Part 0",
  },
  {
    icon: Gamepad2,
    title: "Outlier Observatory",
    desc: "A 3D game that turns outliers into something you can see and click — hunt flagged values and watch the mean, median and SD respond in real time.",
    to: "/game",
    cta: "Play now",
  },
  {
    icon: Boxes,
    title: "Your content library",
    desc: "Upload your own books, docs, comics, videos and stories; everything persists in your browser via IndexedDB and exports as a committable manifest.",
    to: "/library",
    cta: "Open the library",
  },
];

export function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-secondary/60 via-background to-background">
        <div className="container grid lg:grid-cols-2 gap-10 items-center py-16 lg:py-24">
          <div className="animate-fade-up">
            <Badge variant="accent" className="mb-4 gap-1.5">
              <Sparkles className="h-3 w-3" /> Draft Edition — complete and readable online
            </Badge>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-[1.1]">
              Descriptive Statistics,
              <br />
              <span className="text-primary">from Math to Code.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl leading-relaxed">
              See clearly. Summarise honestly. Decide confidently — from your very first dataset.
              Two books, a hands-on workbook, an engineering tutorial series and a 3D outlier game,
              built on one reproducible sample of 267 California real-estate transactions.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/books/main">
                <Button size="lg" className="gap-2">
                  <BookOpen className="h-5 w-5" />
                  Start reading
                </Button>
              </Link>
              <Link to="/books">
                <Button variant="outline" size="lg" className="gap-2">
                  <FileDown className="h-5 w-5" />
                  Download PDFs
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Sigma className="h-4 w-4 text-primary" /> 13 chapters + appendix</span>
              <span className="flex items-center gap-1.5"><LineChart className="h-4 w-4 text-primary" /> 9 labs + answer keys</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-primary" /> 55 tested stattool functions</span>
            </div>
          </div>
          <div className="h-[380px] lg:h-[460px] relative">
            <Suspense fallback={null}>
              <Canvas camera={{ position: [0, 1.2, 6.2], fov: 45 }} dpr={[1, 1.75]}>
                <HeroOrbs />
              </Canvas>
            </Suspense>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border bg-card/90 px-4 py-1.5 text-xs text-muted-foreground shadow-sm">
              Mean, median, standard deviation — as a living constellation
            </div>
          </div>
        </div>
      </section>

      {/* Feature cards */}
      <section className="container py-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <Card key={f.title} className="flex flex-col hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-3">
                  <f.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-lg">{f.title}</CardTitle>
                <CardDescription className="leading-relaxed">{f.desc}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto">
                <Link to={f.to} className="text-sm font-semibold text-primary hover:underline">
                  {f.cta} →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Learning path strip */}
      <section className="border-t bg-secondary/40">
        <div className="container py-14">
          <h2 className="text-2xl font-bold tracking-tight">One dataset, the whole journey</h2>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Every chapter, lab, tutorial part and game round runs on the same seeded sample —
            <code className="mx-1 rounded bg-card px-1.5 py-0.5 text-xs">real_estate.csv</code> —
            so every number you meet can be recomputed by you, forever.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-4 text-sm">
            {[
              ["1. Count", "Frequencies, bar charts, Pareto — what does the data look like?"],
              ["2. Centre", "Mean vs median under pressure — which number can you trust?"],
              ["3. Spread & shape", "IQR, standard deviation, skewness — how wild is the wobble?"],
              ["4. Pair & decide", "Correlation, outliers, the complete report — what do you do?"],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-lg border bg-card p-4">
                <div className="font-semibold text-primary">{title}</div>
                <div className="mt-1 text-muted-foreground leading-relaxed">{desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/books/workbook"><Button variant="secondary" className="gap-2"><BookOpen className="h-4 w-4" /> Workbook labs</Button></Link>
            <Link to="/tutorials"><Button variant="secondary" className="gap-2"><GraduationCap className="h-4 w-4" /> Engineering series</Button></Link>
            <Link to="/about"><Button variant="ghost" className="gap-2">About the author</Button></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
