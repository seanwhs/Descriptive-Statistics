import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, ShieldCheck, Cpu, BookOpen } from "lucide-react";

export function About() {
  return (
    <div className="container py-12 max-w-4xl">
      <Badge variant="secondary" className="mb-3">About</Badge>
      <h1 className="text-3xl font-bold tracking-tight">About the author</h1>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-2xl">Sean Wong</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enterprise Architect · AI-Native Full-Stack Developer · ACTA-Certified Technical Trainer — Singapore
          </p>
        </CardHeader>
        <CardContent className="space-y-4 leading-relaxed text-foreground/90">
          <p>
            Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
            Technical Trainer based in Singapore. He works at the intersection of agentic AI
            engineering and cybersecurity operations, designing secure, AI-augmented systems for
            high-stakes environments.
          </p>
          <p>
            Sean bridges business risk and engineering reality. His day-to-day includes designing
            threat models for agentic systems, building least-privilege tool architectures for LLM
            agents, constructing prompt-injection defences for adversarial security data, and running
            evaluation harnesses that catch model drift before it reaches a security operations centre.
            The same rigour shapes this suite: every statistical claim is verified, every formula is
            derived, and every line of code is runnable.
          </p>
          <p>
            Through training in Singapore and regulated industries, he helps engineers and technical
            leaders move from experimental AI pilots to resilient production systems that measurably
            improve quality, speed up investigation, and survive audit. He wrote this suite because
            descriptive statistics is the foundation under every analytics pipeline he has ever shipped
            or audited — and a foundation that is hand-waved is a foundation that fails.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            {[
              [GraduationCap, "ACTA-certified trainer", "Classroom-tested explanations in Singapore and regulated industries"],
              [ShieldCheck, "Security operations", "Threat models, least-privilege agent tooling, prompt-injection defences"],
              [Cpu, "AI-native engineering", "Evaluation harnesses that catch model drift before the SOC does"],
              [BookOpen, "This suite", "Every number recomputable from one seeded dataset — no hand-waving"],
            ].map(([Icon, title, desc]) => {
              const I = Icon as typeof GraduationCap;
              return (
                <div key={title as string} className="flex gap-3 rounded-lg border bg-secondary/30 p-4">
                  <I className="h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <div className="font-semibold text-sm">{title as string}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{desc as string}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="mt-10">
        <h2 className="text-xl font-bold tracking-tight">About the suite</h2>
        <div className="mt-4 space-y-3 text-foreground/90 leading-relaxed">
          <p>
            <strong>Descriptive Statistics: From Math to Code</strong> is a complete learning ecosystem:
            a 14-chapter main book, a 9-lab companion workbook with fully worked answer keys, an
            8-part engineering tutorial series that builds the <code className="font-mono text-sm">stattool</code> CLI
            from first principles, a 3D outlier game, and this learning hub that serves them all as a
            static site.
          </p>
          <p>
            Everything runs on one dataset: <code className="font-mono text-sm">real_estate.csv</code>, 267
            California real-estate transactions across 25 columns. The file is <strong>sample data</strong>,
            generated with a fixed random seed and a realistic price model, and marked as such everywhere
            it appears — the schema mirrors public transaction data; the rows are synthetic. That choice is
            deliberate: every statistic, table and figure in the suite can be recomputed by anyone, from
            now on, with identical results.
          </p>
          <p>
            Both books are labelled <strong>Draft Edition</strong> on their covers, headers and footers.
            The content is complete and checked; the author welcomes corrections before the final edition
            goes to press.
          </p>
        </div>
      </div>
    </div>
  );
}
