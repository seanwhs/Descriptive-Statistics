import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function NotFound() {
  return (
    <div className="container py-24 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-semibold">This page wandered off the number line</h1>
      <p className="mt-2 text-muted-foreground">
        Even a well-described dataset has gaps — this route is one of them.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/"><Button>Back home</Button></Link>
        <Link to="/books"><Button variant="outline">Read a book instead</Button></Link>
      </div>
    </div>
  );
}
