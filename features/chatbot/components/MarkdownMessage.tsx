import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

const components: Components = {
  p: ({ node, ...props }) => {
    void node;
    return <p className="my-1.5 first:mt-0 last:mb-0" {...props} />;
  },
  strong: ({ node, ...props }) => {
    void node;
    return <strong className="font-semibold text-foreground" {...props} />;
  },
  em: ({ node, ...props }) => {
    void node;
    return <em className="italic" {...props} />;
  },
  del: ({ node, ...props }) => {
    void node;
    return <del className="text-muted-foreground line-through" {...props} />;
  },
  h1: ({ node, ...props }) => {
    void node;
    return (
      <h1
        className="mt-3 mb-1.5 text-[15px] leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  h2: ({ node, ...props }) => {
    void node;
    return (
      <h2
        className="mt-3 mb-1.5 text-sm leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  h3: ({ node, ...props }) => {
    void node;
    return (
      <h3
        className="mt-3 mb-1.5 text-sm leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  h4: ({ node, ...props }) => {
    void node;
    return (
      <h4
        className="mt-2.5 mb-1 text-[13px] leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  h5: ({ node, ...props }) => {
    void node;
    return (
      <h5
        className="mt-2 mb-1 text-[13px] leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  h6: ({ node, ...props }) => {
    void node;
    return (
      <h6
        className="mt-2 mb-1 text-xs leading-snug font-semibold text-foreground first:mt-0"
        {...props}
      />
    );
  },
  ul: ({ node, ...props }) => {
    void node;
    return (
      <ul
        className="my-1.5 list-disc space-y-1 pl-4 marker:text-primary/70 first:mt-0 last:mb-0"
        {...props}
      />
    );
  },
  ol: ({ node, ...props }) => {
    void node;
    return (
      <ol
        className="my-1.5 list-decimal space-y-1 pl-4 marker:font-semibold marker:text-primary/70 first:mt-0 last:mb-0"
        {...props}
      />
    );
  },
  li: ({ node, ...props }) => {
    void node;
    return <li className="pl-0.5 [&>p]:my-0" {...props} />;
  },
  a: ({ node, ...props }) => {
    void node;
    return (
      <a
        className="font-medium text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:decoration-primary"
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      />
    );
  },
  blockquote: ({ node, ...props }) => {
    void node;
    return (
      <blockquote
        className="my-2 border-l-2 border-primary/40 bg-secondary/30 py-1 pl-3 text-muted-foreground"
        {...props}
      />
    );
  },
  hr: ({ node, ...props }) => {
    void node;
    return <hr className="my-3 border-border" {...props} />;
  },
  pre: ({ node, ...props }) => {
    void node;
    return (
      <pre
        className="my-2 overflow-x-auto rounded-xl bg-muted/70 p-3 text-xs leading-relaxed"
        {...props}
      />
    );
  },
  table: ({ node, ...props }) => {
    void node;
    return (
      <div className="my-2 overflow-x-auto">
        <table className="w-full border-collapse text-xs" {...props} />
      </div>
    );
  },
  th: ({ node, ...props }) => {
    void node;
    return (
      <th
        className="border border-border bg-muted/60 px-2 py-1 text-left font-semibold"
        {...props}
      />
    );
  },
  td: ({ node, ...props }) => {
    void node;
    return (
      <td className="border border-border px-2 py-1 align-top" {...props} />
    );
  },
};

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="min-w-0 text-sm leading-relaxed text-card-foreground [overflow-wrap:anywhere] [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[12px] [&_pre_code]:bg-transparent [&_pre_code]:p-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
