import React from 'react';
import { Link } from 'react-router-dom';
import { sanitizeUrl } from '../types/editorial';
import { EditorialImage, PullQuote } from './EditorialPrimitives';

type ParsedBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'image'; alt: string; src: string; caption?: string }
  | { type: 'p'; text: string };

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#0C1F1E] dark:text-[#E6EFEC]">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {renderInline(part.slice(1, -1))}
        </em>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="font-mono-tabular text-[0.88em] rounded-md px-1.5 py-0.5 bg-[#E4ECE9]/85 dark:bg-[#071716]/85 border border-[#0C1F1E]/18 dark:border-[#E6EFEC]/18"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const rawHref = linkMatch[2].trim();
      if (rawHref.startsWith('/')) {
        return (
          <Link
            key={idx}
            to={rawHref}
            className="editorial-link"
          >
            {label}
          </Link>
        );
      }
      const cleanHref = sanitizeUrl(rawHref);
      if (cleanHref) {
        return (
          <a
            key={idx}
            href={cleanHref}
            target="_blank"
            rel="noopener noreferrer"
            className="editorial-link"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function parseBodyBlocks(body: string): ParsedBlock[] {
  const rawBlocks = body
    .split(/\n\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  return rawBlocks.map((block): ParsedBlock => {
    if (block.startsWith('### ')) {
      return { type: 'h3', text: block.replace(/^###\s+/, '') };
    }
    if (block.startsWith('## ')) {
      return { type: 'h2', text: block.replace(/^##\s+/, '') };
    }

    const imgMatch = block.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/);
    if (imgMatch) {
      const safeSrc = sanitizeUrl(imgMatch[2]);
      if (safeSrc) {
        return {
          type: 'image',
          alt: imgMatch[1] || 'Editorial photograph',
          src: safeSrc,
          caption: imgMatch[3],
        };
      }
    }

    const lines = block.split('\n').map((l) => l.trim());
    if (lines.every((l) => l.startsWith('> '))) {
      return {
        type: 'blockquote',
        text: lines.map((l) => l.replace(/^>\s?/, '')).join(' '),
      };
    }

    if (lines.every((l) => /^[-*]\s+/.test(l))) {
      return {
        type: 'ul',
        items: lines.map((l) => l.replace(/^[-*]\s+/, '')),
      };
    }

    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      return {
        type: 'ol',
        items: lines.map((l) => l.replace(/^\d+\.\s+/, '')),
      };
    }

    return { type: 'p', text: block };
  });
}

function computePullQuoteSlots(blocks: ParsedBlock[], quoteCount: number): Map<number, number> {
  const slots = new Map<number, number>();
  if (quoteCount === 0 || blocks.length === 0) return slots;

  // Prefer paragraph blocks not directly followed by a heading
  let candidates = blocks
    .map((b, idx) => ({ b, idx }))
    .filter(({ b, idx }) => {
      if (b.type !== 'p') return false;
      const next = blocks[idx + 1];
      return !next || (next.type !== 'h2' && next.type !== 'h3');
    })
    .map((c) => c.idx);

  if (candidates.length < quoteCount) {
    candidates = blocks
      .map((b, idx) => ({ b, idx }))
      .filter(({ b }) => b.type === 'p')
      .map((c) => c.idx);
  }

  if (candidates.length === 0) {
    slots.set(blocks.length - 1, 0);
    return slots;
  }

  const usedIndices = new Set<number>();
  for (let qIdx = 0; qIdx < quoteCount; qIdx += 1) {
    const ratio = (qIdx + 1) / (quoteCount + 1);
    const targetCandidatePos = Math.min(
      candidates.length - 1,
      Math.max(0, Math.round(ratio * (candidates.length - 1)))
    );

    let chosen = candidates[targetCandidatePos];
    if (usedIndices.has(chosen)) {
      const unused = candidates.find((idx) => !usedIndices.has(idx));
      if (unused === undefined) break;
      chosen = unused;
    }
    usedIndices.add(chosen);
    slots.set(chosen, qIdx);
  }

  return slots;
}

export function ArticleProse({
  body,
  pullQuotes = [],
  largeType = false,
  className = '',
  articleSlug,
  articleTitle,
}: {
  body: string;
  pullQuotes?: string[];
  largeType?: boolean;
  className?: string;
  articleSlug?: string;
  articleTitle?: string;
}) {
  const blocks = parseBodyBlocks(body);
  const cleanQuotes = (pullQuotes || []).filter((q) => q.trim().length > 0);
  const quoteSlots = computePullQuoteSlots(blocks, cleanQuotes.length);
  const firstParagraphIdx = blocks.findIndex((b) => b.type === 'p');

  return (
    <div
      className={`space-y-6 font-serif-body leading-[1.78] text-[#0C1F1E]/95 dark:text-[#E6EFEC]/95 ${
        largeType ? 'text-xl sm:text-[21px]' : 'nn-prose-body'
      } ${className}`}
    >
      {blocks.map((block, i) => {
        const quoteIdx = quoteSlots.get(i);
        const quoteEl =
          quoteIdx !== undefined && cleanQuotes[quoteIdx] ? (
            <PullQuote
              quote={cleanQuotes[quoteIdx]}
              articleSlug={articleSlug}
              articleTitle={articleTitle}
            />
          ) : null;

        switch (block.type) {
          case 'h2':
            return (
              <React.Fragment key={i}>
                <h2 className="pt-6 font-display font-bold text-2xl sm:text-3xl leading-tight text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {renderInline(block.text)}
                </h2>
                {quoteEl}
              </React.Fragment>
            );

          case 'h3':
            return (
              <React.Fragment key={i}>
                <h3 className="pt-4 font-display font-bold text-xl sm:text-2xl leading-snug text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {renderInline(block.text)}
                </h3>
                {quoteEl}
              </React.Fragment>
            );

          case 'blockquote':
            return (
              <React.Fragment key={i}>
                <blockquote className="my-6 py-4 px-5 nn-card-solid border border-[#C9D5D1] dark:border-[#1F3B38] border-l-4 border-l-[#DC3322] dark:border-l-[#FF5A45] rounded-xl font-serif-body italic text-[#0C1F1E] dark:text-[#E6EFEC]">
                  {renderInline(block.text)}
                </blockquote>
                {quoteEl}
              </React.Fragment>
            );

          case 'ul':
            return (
              <React.Fragment key={i}>
                <ul className="list-disc pl-6 space-y-2 marker:text-[#07524C] dark:marker:text-[#C9A24B]">
                  {block.items.map((item, idx) => (
                    <li key={idx}>{renderInline(item)}</li>
                  ))}
                </ul>
                {quoteEl}
              </React.Fragment>
            );

          case 'ol':
            return (
              <React.Fragment key={i}>
                <ol className="list-decimal pl-6 space-y-2 marker:font-mono-tabular marker:font-bold marker:text-[#07524C] dark:marker:text-[#C9A24B]">
                  {block.items.map((item, idx) => (
                    <li key={idx}>{renderInline(item)}</li>
                  ))}
                </ol>
                {quoteEl}
              </React.Fragment>
            );

          case 'image':
            return (
              <React.Fragment key={i}>
                <figure className="my-8">
                  <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[#E4ECE9] dark:bg-[#071716] border border-[#0C1F1E]/15 dark:border-[#E6EFEC]/15 shadow-sm">
                    <EditorialImage
                      src={block.src}
                      alt={block.alt}
                      width={1400}
                      height={875}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {(block.caption || block.alt) && (
                    <figcaption className="mt-2 font-display text-xs text-[#4E605D] dark:text-[#8FA6A2]">
                      {block.caption || block.alt}
                    </figcaption>
                  )}
                </figure>
                {quoteEl}
              </React.Fragment>
            );

          case 'p':
          default:
            return (
              <React.Fragment key={i}>
                <p className={i === firstParagraphIdx ? 'editorial-dropcap' : ''}>
                  {renderInline(block.text)}
                </p>
                {quoteEl}
              </React.Fragment>
            );
        }
      })}
    </div>
  );
}
