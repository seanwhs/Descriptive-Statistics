import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { contentPath, cn } from "@/lib/utils";

/* ---------- helpers to inspect rendered markdown nodes ---------- */

function nodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return nodeText(props?.children);
  }
  return "";
}

function classNameOf(node: React.ReactNode): string {
  if (React.isValidElement(node)) {
    const props = node.props as { className?: string; children?: React.ReactNode };
    if (props?.className) return props.className;
  }
  return "";
}

/* ---------- code block with language label + copy button ---------- */

function CodeShell({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = React.useState(false);
  const codeNode = React.Children.toArray(children)[0];
  const cls = classNameOf(codeNode);
  const langMatch = /language-([\w-]+)/.exec(cls);
  const rawLang = (langMatch?.[1] ?? "text").toLowerCase();
  const text = nodeText(children);

  if (rawLang === "formula") {
    return <div className="formula-block">{text.trim()}</div>;
  }
  if (rawLang === "mermaid") {
    return (
      <div className="mermaid-block" role="img" aria-label="Diagram source (Mermaid)">
        {text.trim()}
      </div>
    );
  }

  const onCopy = () => {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      },
      () => undefined,
    );
  };

  return (
    <div className="code-shell thin-scroll">
      <div className="code-lang">
        <span>{rawLang}</span>
        <button
          onClick={onCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-white/10 transition-colors"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="thin-scroll">{children}</pre>
    </div>
  );
}

/* ---------- callout boxes ---------- */

const CALLOUT_KINDS: Array<[string, string, string]> = [
  ["key concept", "callout-key", "Key Concept"],
  ["pitfall", "callout-pitfall", "Pitfall"],
  ["jargon buster", "callout-jargon", "Jargon Buster"],
  ["try it yourself", "callout-try", "Try It Yourself"],
  ["deep dive", "callout-deep", "Deep Dive"],
  ["cartoon break", "callout-deep", "Cartoon Break"],
  ["convention", "callout-generic", "Convention"],
];

function Callout({ children }: { children?: React.ReactNode }) {
  const text = nodeText(children).trim();
  const lower = text.toLowerCase();
  let kind = "callout-generic";
  let label = "Note";
  for (const [needle, cls, pretty] of CALLOUT_KINDS) {
    if (lower.startsWith(needle)) {
      kind = cls;
      // pretty label + the rest of the original bold lead
      const leadEnd = text.indexOf("**", 2) === -1 ? text.indexOf(".") + 1 : text.slice(2).indexOf("**") + 2;
      const lead = text.slice(2, leadEnd).replace(/\.$/, "");
      label = lead || pretty;
      break;
    }
  }
  return (
    <div className={cn("callout", kind)}>
      <span className="callout-label">{label}</span>
      {children}
    </div>
  );
}

/* ---------- the renderer ---------- */

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-suite max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={{
          pre: ({ children }) => <CodeShell>{children}</CodeShell>,
          blockquote: ({ children }) => <Callout>{children}</Callout>,
          img: ({ src, alt, ...rest }) => {
            if (!src) return null;
            const resolved = /^(https?:|data:)/.test(src) ? src : contentPath(src);
            return <img src={resolved} alt={alt ?? ""} loading="lazy" {...rest} />;
          },
          a: ({ href, children }) => {
            const hrefStr = href ?? "#";
            const external = /^https?:/.test(hrefStr);
            const resolved = external ? hrefStr : hrefStr.startsWith("#") ? hrefStr : `${hrefStr.replace(/^\//, "")}`;
            if (external) {
              return (
                <a href={resolved} target="_blank" rel="noreferrer">
                  {children}
                </a>
              );
            }
            return <a href={resolved}>{children}</a>;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
