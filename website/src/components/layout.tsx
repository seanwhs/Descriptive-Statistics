import * as React from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, GraduationCap, Home, Search, Boxes, Gamepad2, Info, Menu, X, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/books", label: "Books", icon: BookOpen },
  { to: "/tutorials", label: "Tutorials", icon: GraduationCap },
  { to: "/game", label: "Game", icon: Gamepad2 },
  { to: "/library", label: "Library", icon: Boxes },
  { to: "/about", label: "About", icon: Info },
];

function Header() {
  const [open, setOpen] = React.useState(false);
  const location = useLocation();

  React.useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex h-14 items-center gap-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
            σ
          </span>
          <span className="hidden sm:block tracking-tight">
            From Math to Code
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            to="/search"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-secondary transition-colors"
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t bg-background px-4 py-3 space-y-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium",
                  isActive ? "bg-secondary text-foreground" : "text-muted-foreground",
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t bg-secondary/40">
      <div className="container py-10 grid gap-8 md:grid-cols-3 text-sm">
        <div>
          <div className="flex items-center gap-2 font-semibold mb-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
              σ
            </span>
            Descriptive Statistics: From Math to Code
          </div>
          <p className="text-muted-foreground leading-relaxed">
            A complete learning suite by Sean Wong — Draft Edition. See clearly, summarise honestly,
            decide confidently.
          </p>
        </div>
        <div>
          <div className="font-semibold mb-2">Learning paths</div>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link className="hover:text-foreground" to="/books/main">The Main Book (14 chapters)</Link></li>
            <li><Link className="hover:text-foreground" to="/books/workbook">The Companion Workbook (9 labs)</Link></li>
            <li><Link className="hover:text-foreground" to="/tutorials">stattool series (8 parts)</Link></li>
            <li><Link className="hover:text-foreground" to="/game">Outlier Observatory (3D)</Link></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-2">About</div>
          <p className="text-muted-foreground leading-relaxed">
            Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer and ACTA-certified Technical
            Trainer, Singapore. The same rigour that secures agentic AI systems shapes every formula,
            derivation and listing here.
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-muted-foreground">
            <PenLine className="h-3.5 w-3.5" /> Draft Edition — circulated for review
          </p>
        </div>
      </div>
      <div className="border-t py-3 text-center text-xs text-muted-foreground">
        Built as a fully static site — every book, lab and tutorial is readable offline from this repository.
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
