import fs from 'fs';
import path from 'path';
import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from 'pdf-lib';
import type {
  Article,
  Department,
  Issue,
  Ranking,
  Review,
} from '../src/types/editorial';

const PAGE_W = 595.28; // A4 width
const PAGE_H = 841.89; // A4 height
const MARGIN_X = 52;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_Y = PAGE_H - 64;
const BOTTOM_Y = 66;

// Row G Petrol Mist + Antique Gold + Chip Red Palette
const COLORS = {
  nightPetrol: rgb(7 / 255, 23 / 255, 22 / 255), // #071716
  petrolLift: rgb(13 / 255, 37 / 255, 35 / 255), // #0D2523
  petrolLine: rgb(31 / 255, 59 / 255, 56 / 255), // #1F3B38
  deepPetrol: rgb(7 / 255, 82 / 255, 76 / 255), // #07524C
  mist: rgb(228 / 255, 236 / 255, 233 / 255), // #E4ECE9
  cream: rgb(246 / 255, 242 / 255, 234 / 255), // #F6F2EA
  mistLine: rgb(201 / 255, 213 / 255, 209 / 255), // #C9D5D1
  petrolInk: rgb(12 / 255, 31 / 255, 30 / 255), // #0C1F1E
  mutedInk: rgb(78 / 255, 96 / 255, 93 / 255), // #4E605D
  mutedPetrol: rgb(143 / 255, 166 / 255, 162 / 255), // #8FA6A2
  mistInk: rgb(230 / 255, 239 / 255, 236 / 255), // #E6EFEC
  gold: rgb(201 / 255, 162 / 255, 75 / 255), // #C9A24B
  chipRed: rgb(220 / 255, 51 / 255, 34 / 255), // #DC3322
  white: rgb(1, 1, 1),
};

// WinAnsi extra codepoints above 255 that StandardFonts support directly
const WIN_ANSI_EXTRAS = new Set<number>([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030,
  0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022,
  0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178,
]);

export function safePdfText(input?: string | null): string {
  if (!input) return '';
  const normalized = input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u20A6/g, 'NGN ')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2713|\u2714/g, '[x]')
    .replace(/\u00A0/g, ' ')
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_(.*?)_/g, '$1');

  let out = '';
  for (const ch of normalized) {
    const code = ch.charCodeAt(0);
    if (
      ch === '\n' ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      WIN_ANSI_EXTRAS.has(code)
    ) {
      out += ch;
    } else {
      out += ' ';
    }
  }
  return out;
}

function wrapLines(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const safe = safePdfText(text).trim();
  if (!safe) return [];
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }
      if (font.widthOfTextAtSize(word, size) <= maxWidth) {
        current = word;
      } else {
        // Hard-break unusually long tokens
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function tryEmbedLocalImage(
  pdfDoc: PDFDocument,
  imageSrc?: string
): Promise<PDFImage | null> {
  if (!imageSrc || !imageSrc.startsWith('/')) return null;
  const rel = imageSrc.replace(/^\/+/, '');
  const candidates = [
    path.resolve(process.cwd(), rel),
    path.resolve(process.cwd(), 'public', rel),
  ];
  for (const fullPath of candidates) {
    try {
      if (!fs.existsSync(fullPath)) continue;
      const bytes = fs.readFileSync(fullPath);
      const lower = fullPath.toLowerCase();
      if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
        return await pdfDoc.embedJpg(bytes);
      }
      if (lower.endsWith('.png')) {
        return await pdfDoc.embedPng(bytes);
      }
    } catch {
      return null;
    }
  }
  return null;
}

export interface BuildIssuePdfInput {
  issueNumber: number;
  issue?: Partial<Issue>;
  articles?: Article[];
  departments?: Department[];
  reviews?: Review[];
  rankings?: Ranking[];
  queryTitle?: string;
  queryTheme?: string;
}

export async function buildDesignedIssuePdf(
  input: BuildIssuePdfInput
): Promise<{ pdfBytes: Uint8Array; filename: string }> {
  const issueNum = Math.max(1, Math.min(999, Math.trunc(input.issueNumber || 1)));

  const issue: Issue = {
    id: `issue-${issueNum}`,
    number: issueNum,
    title: `Issue ${String(issueNum).padStart(2, '0')}`,
    theme: 'Digital Magazine Edition',
    subtitle: 'Digital Magazine Edition',
    description:
      'Curated long-form essays, reported dispatches, critical reviews, and cultural rankings from Nervy Noise.',
    coverImage: '',
    status: 'published',
    isInaugural: issueNum === 1,
    publishedAt: new Date().toISOString().slice(0, 10),
    ...(input.issue || {}),
    isDemo: Boolean(input.issue?.isDemo),
  };
  issue.number = issueNum;

  if (input.queryTitle) issue.title = input.queryTitle.slice(0, 140);
  if (input.queryTheme) issue.theme = input.queryTheme.slice(0, 180);

  const departments = Array.isArray(input.departments) ? input.departments : [];
  const deptBySlug = Object.fromEntries(departments.map((d) => [d.slug, d]));

  const articles: Article[] = Array.isArray(input.articles)
    ? input.articles.filter((a) => a.issueNumber === issueNum)
    : [];

  const reviews = Array.isArray(input.reviews) ? input.reviews : [];
  const rankings = Array.isArray(input.rankings) ? input.rankings : [];

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    safePdfText(
      `Nervy Noise — Issue ${String(issueNum).padStart(2, '0')}: ${issue.title}`
    )
  );
  pdfDoc.setAuthor('Nervy Noise Editorial');
  pdfDoc.setSubject(safePdfText(issue.theme));

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  let pageNumber = 0;

  const drawInteriorChrome = (
    page: PDFPage,
    rightSectionLabel: string,
    pageNum: number
  ) => {
    // Cream paper base
    page.drawRectangle({
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      color: COLORS.cream,
    });
    // Top deep petrol hairline bar
    page.drawRectangle({
      x: 0,
      y: PAGE_H - 8,
      width: PAGE_W,
      height: 8,
      color: COLORS.deepPetrol,
    });

    // Running Header
    const headerY = PAGE_H - 34;
    page.drawText(
      safePdfText(`NERVY NOISE  \u00b7  ISSUE ${String(issueNum).padStart(2, '0')}`),
      {
        x: MARGIN_X,
        y: headerY,
        size: 8,
        font: fontBold,
        color: COLORS.mutedInk,
      }
    );

    const safeSection = safePdfText(rightSectionLabel).toUpperCase();
    const secW = fontBold.widthOfTextAtSize(safeSection, 8);
    page.drawText(safeSection, {
      x: PAGE_W - MARGIN_X - secW,
      y: headerY,
      size: 8,
      font: fontBold,
      color: COLORS.deepPetrol,
    });

    page.drawLine({
      start: { x: MARGIN_X, y: headerY - 8 },
      end: { x: PAGE_W - MARGIN_X, y: headerY - 8 },
      thickness: 0.65,
      color: COLORS.mistLine,
    });

    // Running Footer
    const footerY = 38;
    page.drawLine({
      start: { x: MARGIN_X, y: footerY + 14 },
      end: { x: PAGE_W - MARGIN_X, y: footerY + 14 },
      thickness: 0.65,
      color: COLORS.mistLine,
    });

    page.drawText(safePdfText(`nervy noise  \u00b7  ${issue.title}`), {
      x: MARGIN_X,
      y: footerY,
      size: 8.5,
      font: fontSerifItalic,
      color: COLORS.mutedInk,
    });

    const pageStr = `Page ${String(pageNum).padStart(2, '0')}`;
    const pageStrW = fontBold.widthOfTextAtSize(pageStr, 8.5);
    page.drawText(pageStr, {
      x: PAGE_W - MARGIN_X - pageStrW,
      y: footerY,
      size: 8.5,
      font: fontBold,
      color: COLORS.petrolInk,
    });
  };

  const addInteriorPage = (sectionLabel: string): PDFPage => {
    pageNumber += 1;
    const p = pdfDoc.addPage([PAGE_W, PAGE_H]);
    drawInteriorChrome(p, sectionLabel, pageNumber);
    return p;
  };

  // =====================================================================
  // PAGE 1: FULL-BLEED NIGHT PETROL COVER SPREAD
  // =====================================================================
  pageNumber += 1;
  const cover = pdfDoc.addPage([PAGE_W, PAGE_H]);
  cover.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: COLORS.nightPetrol,
  });
  // Petrol Lift glow accent block (top left)
  cover.drawRectangle({
    x: 0,
    y: 440,
    width: PAGE_W * 0.65,
    height: PAGE_H - 440,
    color: COLORS.petrolLift,
  });
  // Top Chip Red spine band
  cover.drawRectangle({
    x: 0,
    y: PAGE_H - 16,
    width: PAGE_W,
    height: 16,
    color: COLORS.chipRed,
  });

  // Top label + Gold bar
  cover.drawRectangle({
    x: MARGIN_X,
    y: PAGE_H - 72,
    width: 24,
    height: 2,
    color: COLORS.gold,
  });
  const editionTag = safePdfText(
    `ISSUE ${String(issueNum).padStart(2, '0')}  \u00b7  ${
      issue.isInaugural ? 'INAUGURAL EDITION' : 'CURATED EDITION'
    }${issue.publishedAt ? `  \u00b7  ${issue.publishedAt}` : ''}`
  );
  cover.drawText(editionTag, {
    x: MARGIN_X + 32,
    y: PAGE_H - 75,
    size: 9,
    font: fontBold,
    color: COLORS.gold,
  });

  // Stacked Lowercase Masthead ("nervy" Cream + offset "noise" Antique Gold)
  cover.drawText('nervy', {
    x: MARGIN_X,
    y: PAGE_H - 150,
    size: 62,
    font: fontBold,
    color: COLORS.cream,
  });
  cover.drawText('noise', {
    x: MARGIN_X + 3,
    y: PAGE_H - 205,
    size: 62,
    font: fontBold,
    color: COLORS.deepPetrol,
  });
  cover.drawText('noise', {
    x: MARGIN_X,
    y: PAGE_H - 202,
    size: 62,
    font: fontBold,
    color: COLORS.gold,
  });

  cover.drawLine({
    start: { x: MARGIN_X, y: PAGE_H - 228 },
    end: { x: PAGE_W - MARGIN_X, y: PAGE_H - 228 },
    thickness: 1.4,
    color: COLORS.chipRed,
  });

  // Issue Title & Theme
  let coverY = PAGE_H - 270;
  const coverTitleLines = wrapLines(issue.title, fontBold, 27, CONTENT_W);
  for (const line of coverTitleLines) {
    cover.drawText(line, {
      x: MARGIN_X,
      y: coverY,
      size: 27,
      font: fontBold,
      color: COLORS.cream,
    });
    coverY -= 32;
  }

  coverY -= 4;
  const coverThemeLines = wrapLines(issue.theme, fontSerifItalic, 14, CONTENT_W);
  for (const line of coverThemeLines) {
    cover.drawText(line, {
      x: MARGIN_X,
      y: coverY,
      size: 14,
      font: fontSerifItalic,
      color: COLORS.gold,
    });
    coverY -= 19;
  }

  // Lower Cover Split: Left summary + inside list, Right framed artwork
  const coverImg = await tryEmbedLocalImage(pdfDoc, issue.coverImage);
  const leftColW = coverImg ? 255 : CONTENT_W;
  let lowerY = coverY - 22;

  const coverDescLines = wrapLines(issue.description, fontSerif, 11.5, leftColW);
  for (const line of coverDescLines.slice(0, 6)) {
    cover.drawText(line, {
      x: MARGIN_X,
      y: lowerY,
      size: 11.5,
      font: fontSerif,
      color: COLORS.mistInk,
    });
    lowerY -= 17;
  }

  lowerY -= 14;
  cover.drawText('INSIDE THIS EDITION', {
    x: MARGIN_X,
    y: lowerY,
    size: 8.5,
    font: fontBold,
    color: COLORS.gold,
  });
  lowerY -= 16;

  for (const [idx, art] of articles.slice(0, 6).entries()) {
    const lineText = `${String(idx + 1).padStart(2, '0')}. ${art.title}`;
    const wrapped = wrapLines(lineText, fontSans, 9.5, leftColW);
    for (const l of wrapped.slice(0, 2)) {
      if (lowerY < 155) break;
      cover.drawText(l, {
        x: MARGIN_X,
        y: lowerY,
        size: 9.5,
        font: fontSans,
        color: COLORS.mistInk,
      });
      lowerY -= 13;
    }
    lowerY -= 3;
  }

  if (coverImg) {
    const imgW = 208;
    const imgH = 277;
    const imgX = PAGE_W - MARGIN_X - imgW;
    const imgY = Math.max(150, coverY - 22 - imgH);
    cover.drawRectangle({
      x: imgX - 5,
      y: imgY - 5,
      width: imgW + 10,
      height: imgH + 10,
      color: COLORS.petrolLift,
      borderColor: COLORS.gold,
      borderWidth: 1,
    });
    cover.drawImage(coverImg, {
      x: imgX,
      y: imgY,
      width: imgW,
      height: imgH,
    });
  }

  // Bottom Masthead Colophon Box on Cover
  cover.drawRectangle({
    x: MARGIN_X,
    y: 52,
    width: CONTENT_W,
    height: 68,
    color: COLORS.petrolLift,
    borderColor: COLORS.petrolLine,
    borderWidth: 1,
  });
  cover.drawRectangle({
    x: MARGIN_X,
    y: 52,
    width: 4,
    height: 68,
    color: COLORS.gold,
  });
  cover.drawText('NERVY NOISE PRESS  \u00b7  SIX PERMANENT DESKS', {
    x: MARGIN_X + 16,
    y: 98,
    size: 8.5,
    font: fontBold,
    color: COLORS.gold,
  });
  cover.drawText(
    'The Opinion Desk  \u00b7  Culture Club  \u00b7  The Interface  \u00b7  The Touchline  \u00b7  The Reflection  \u00b7  The Verdict',
    {
      x: MARGIN_X + 16,
      y: 80,
      size: 8.5,
      font: fontSans,
      color: COLORS.mistInk,
    }
  );
  cover.drawText('Culture, society, technology, sports, criticism, and ideas from Nigeria & everywhere.', {
    x: MARGIN_X + 16,
    y: 64,
    size: 9.5,
    font: fontSerifItalic,
    color: COLORS.mutedPetrol,
  });

  // =====================================================================
  // PAGE 2 RESERVED FOR EDITOR'S NOTE & PAGE-NUMBERED TABLE OF CONTENTS
  // =====================================================================
  const editorialSpreadPage = addInteriorPage("Editor's Note & Contents");

  // Track exact page start for every spread so TOC prints true page numbers
  const tocEntries: Array<{
    code: string;
    dept: string;
    title: string;
    author: string;
    pageNum: number;
  }> = [];

  // =====================================================================
  // ESSAY SPREADS (PAGES 3+)
  // =====================================================================
  for (const [idx, art] of articles.entries()) {
    const deptName = deptBySlug[art.departmentSlug]?.name || 'Editorial Desk';
    let page = addInteriorPage(deptName);
    const startPage = pageNumber;
    const code = String(idx + 1).padStart(2, '0');

    tocEntries.push({
      code,
      dept: deptName,
      title: art.title,
      author: art.authorName,
      pageNum: startPage,
    });

    let y = TOP_Y;

    // Gold rule + Chapter / Desk kicker
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 2,
      width: 22,
      height: 2,
      color: COLORS.gold,
    });
    page.drawText(
      safePdfText(`SPREAD ${code}  \u00b7  ${deptName.toUpperCase()}`),
      {
        x: MARGIN_X + 30,
        y: y - 5,
        size: 9,
        font: fontBold,
        color: COLORS.chipRed,
      }
    );
    y -= 24;

    // Headline
    const titleLines = wrapLines(art.title, fontBold, 23, CONTENT_W);
    for (const tl of titleLines) {
      page.drawText(tl, {
        x: MARGIN_X,
        y,
        size: 23,
        font: fontBold,
        color: COLORS.petrolInk,
      });
      y -= 28;
    }

    y -= 4;

    // Deck
    if (art.deck) {
      const deckLines = wrapLines(art.deck, fontSerifItalic, 12.5, CONTENT_W);
      for (const dl of deckLines) {
        page.drawText(dl, {
          x: MARGIN_X,
          y,
          size: 12.5,
          font: fontSerifItalic,
          color: COLORS.mutedInk,
        });
        y -= 17;
      }
      y -= 6;
    }

    // Byline strip
    page.drawLine({
      start: { x: MARGIN_X, y: y + 4 },
      end: { x: PAGE_W - MARGIN_X, y: y + 4 },
      thickness: 0.65,
      color: COLORS.mistLine,
    });
    const metaText = safePdfText(
      `By ${art.authorName}${art.city ? `  \u00b7  ${art.city}` : ''}${
        art.readingTimeMinutes ? `  \u00b7  ${art.readingTimeMinutes} min read` : ''
      }${art.publishedAt ? `  \u00b7  ${art.publishedAt}` : ''}`
    );
    page.drawText(metaText, {
      x: MARGIN_X,
      y: y - 10,
      size: 9,
      font: fontBold,
      color: COLORS.deepPetrol,
    });
    page.drawLine({
      start: { x: MARGIN_X, y: y - 18 },
      end: { x: PAGE_W - MARGIN_X, y: y - 18 },
      thickness: 0.65,
      color: COLORS.mistLine,
    });
    y -= 34;

    // Optional Hero Photograph
    const heroImg = await tryEmbedLocalImage(pdfDoc, art.heroImage);
    if (heroImg && y - 190 > BOTTOM_Y + 80) {
      const boxW = CONTENT_W;
      const boxH = 180;
      page.drawRectangle({
        x: MARGIN_X,
        y: y - boxH,
        width: boxW,
        height: boxH,
        borderColor: COLORS.mistLine,
        borderWidth: 0.75,
        color: COLORS.mist,
      });
      page.drawImage(heroImg, {
        x: MARGIN_X,
        y: y - boxH,
        width: boxW,
        height: boxH,
      });
      y -= boxH + 12;
      if (art.imageAlt || art.imageCredit) {
        const cap = safePdfText(
          `${art.imageAlt || ''}${art.imageCredit ? ` (${art.imageCredit})` : ''}`
        );
        const capLines = wrapLines(cap, fontSans, 8, CONTENT_W);
        for (const cl of capLines.slice(0, 2)) {
          page.drawText(cl, {
            x: MARGIN_X,
            y,
            size: 8,
            font: fontSans,
            color: COLORS.mutedInk,
          });
          y -= 11;
        }
        y -= 8;
      }
    }

    const ensureSpace = (neededHeight: number) => {
      if (y - neededHeight < BOTTOM_Y) {
        page = addInteriorPage(`${deptName}  \u00b7  ${art.authorName}`);
        y = TOP_Y;
      }
    };

    // Parse & typeset essay blocks + inject pull quote midway
    const rawBlocks = (art.body || '')
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);
    const pullQuotes = art.pullQuotes || [];
    let pullQuoteInserted = false;
    const pullTriggerIdx = Math.max(1, Math.floor(rawBlocks.length / 2));

    for (const [bIdx, block] of rawBlocks.entries()) {
      if (block.startsWith('## ')) {
        const subTitle = block.replace(/^##\s+/, '');
        const subLines = wrapLines(subTitle, fontBold, 13.5, CONTENT_W);
        ensureSpace(subLines.length * 18 + 20);
        y -= 6;
        for (const sl of subLines) {
          page.drawText(sl, {
            x: MARGIN_X,
            y,
            size: 13.5,
            font: fontBold,
            color: COLORS.deepPetrol,
          });
          y -= 18;
        }
        y -= 4;
      } else if (block.startsWith('> ')) {
        const qText = block.replace(/^>\s+/, '');
        const qLines = wrapLines(`"${qText}"`, fontSerifItalic, 12.5, CONTENT_W - 28);
        const boxH = qLines.length * 18 + 20;
        ensureSpace(boxH + 12);
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 8,
          width: CONTENT_W,
          height: boxH,
          color: COLORS.mist,
        });
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 8,
          width: 3.5,
          height: boxH,
          color: COLORS.chipRed,
        });
        let qy = y - 8;
        for (const ql of qLines) {
          page.drawText(ql, {
            x: MARGIN_X + 16,
            y: qy,
            size: 12.5,
            font: fontSerifItalic,
            color: COLORS.petrolInk,
          });
          qy -= 18;
        }
        y -= boxH + 10;
      } else {
        const pLines = wrapLines(block, fontSerif, 11, CONTENT_W);
        for (const pl of pLines) {
          ensureSpace(17);
          page.drawText(pl, {
            x: MARGIN_X,
            y,
            size: 11,
            font: fontSerif,
            color: COLORS.petrolInk,
          });
          y -= 16.5;
        }
        y -= 8;
      }

      // Insert featured pull quote card midway through the essay
      if (!pullQuoteInserted && bIdx + 1 === pullTriggerIdx && pullQuotes.length > 0) {
        pullQuoteInserted = true;
        const pqLines = wrapLines(
          `"${pullQuotes[0]}"`,
          fontSerifItalic,
          12.5,
          CONTENT_W - 32
        );
        const boxH = pqLines.length * 18 + 22;
        ensureSpace(boxH + 14);
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 10,
          width: CONTENT_W,
          height: boxH,
          color: COLORS.mist,
        });
        page.drawRectangle({
          x: MARGIN_X,
          y: y - boxH + 10,
          width: 3.5,
          height: boxH,
          color: COLORS.chipRed,
        });
        let qy = y - 6;
        for (const ql of pqLines) {
          page.drawText(ql, {
            x: MARGIN_X + 16,
            y: qy,
            size: 12.5,
            font: fontSerifItalic,
            color: COLORS.petrolInk,
          });
          qy -= 18;
        }
        y -= boxH + 12;
      }
    }

    // Field Notes or References Box at end of essay
    if ((art.fieldNotes && art.fieldNotes.length > 0) || (art.references && art.references.length > 0)) {
      ensureSpace(70);
      y -= 8;
      page.drawLine({
        start: { x: MARGIN_X, y },
        end: { x: PAGE_W - MARGIN_X, y },
        thickness: 0.75,
        color: COLORS.gold,
      });
      y -= 16;

      if (art.fieldNotes && art.fieldNotes.length > 0) {
        page.drawText('BEHIND THE DESK & FIELD NOTES', {
          x: MARGIN_X,
          y,
          size: 8.5,
          font: fontBold,
          color: COLORS.deepPetrol,
        });
        y -= 14;
        for (const fn of art.fieldNotes.slice(0, 2)) {
          const fnLines = wrapLines(
            `${fn.label}: ${fn.note}`,
            fontSerif,
            9.5,
            CONTENT_W
          );
          ensureSpace(fnLines.length * 13 + 6);
          for (const l of fnLines) {
            page.drawText(l, {
              x: MARGIN_X,
              y,
              size: 9.5,
              font: fontSerif,
              color: COLORS.mutedInk,
            });
            y -= 13;
          }
          y -= 4;
        }
      }

      if (art.references && art.references.length > 0) {
        ensureSpace(32);
        page.drawText('NOTES & REFERENCES', {
          x: MARGIN_X,
          y,
          size: 8.5,
          font: fontBold,
          color: COLORS.mutedInk,
        });
        y -= 13;
        for (const [rIdx, ref] of art.references.slice(0, 4).entries()) {
          const rLines = wrapLines(
            `${rIdx + 1}. ${ref}`,
            fontSans,
            8.5,
            CONTENT_W
          );
          ensureSpace(rLines.length * 12);
          for (const l of rLines) {
            page.drawText(l, {
              x: MARGIN_X,
              y,
              size: 8.5,
              font: fontSans,
              color: COLORS.mutedInk,
            });
            y -= 12;
          }
        }
      }
    }
  }

  // =====================================================================
  // CLOSING CRITICAL SPREAD: THE VERDICT REVIEWS & CULTURAL RANKINGS
  // =====================================================================
  if (reviews.length > 0 || rankings.length > 0) {
    let verdictPage = addInteriorPage('The Verdict & Rankings');
    const verdictStartPage = pageNumber;
    tocEntries.push({
      code: String(articles.length + 1).padStart(2, '0'),
      dept: 'The Verdict',
      title: 'Critical Reviews, Scores & Cultural Rankings',
      author: 'Nervy Noise Critics',
      pageNum: verdictStartPage,
    });

    let vy = TOP_Y;
    verdictPage.drawRectangle({
      x: MARGIN_X,
      y: vy - 2,
      width: 22,
      height: 2,
      color: COLORS.gold,
    });
    verdictPage.drawText('THE VERDICT  \u00b7  MEDIA REVIEWS & SCORES', {
      x: MARGIN_X + 30,
      y: vy - 5,
      size: 9,
      font: fontBold,
      color: COLORS.chipRed,
    });
    vy -= 26;

    verdictPage.drawText('Critical Index', {
      x: MARGIN_X,
      y: vy,
      size: 22,
      font: fontBold,
      color: COLORS.petrolInk,
    });
    vy -= 26;

    for (const rev of reviews.slice(0, 3)) {
      const sumLines = wrapLines(rev.verdictSummary, fontSerif, 10, CONTENT_W - 88);
      const cardH = Math.max(76, sumLines.length * 14 + 44);
      if (vy - cardH < BOTTOM_Y) {
        verdictPage = addInteriorPage('The Verdict & Rankings');
        vy = TOP_Y;
      }

      verdictPage.drawRectangle({
        x: MARGIN_X,
        y: vy - cardH,
        width: CONTENT_W,
        height: cardH,
        color: COLORS.mist,
        borderColor: COLORS.mistLine,
        borderWidth: 0.75,
      });

      // Dark score box on left
      verdictPage.drawRectangle({
        x: MARGIN_X + 12,
        y: vy - 54,
        width: 52,
        height: 42,
        color: COLORS.nightPetrol,
      });
      const scoreStr = rev.score.toFixed(1);
      const scoreW = fontBold.widthOfTextAtSize(scoreStr, 17);
      verdictPage.drawText(scoreStr, {
        x: MARGIN_X + 12 + (52 - scoreW) / 2,
        y: vy - 36,
        size: 17,
        font: fontBold,
        color: COLORS.gold,
      });
      verdictPage.drawText('/ 10', {
        x: MARGIN_X + 29,
        y: vy - 48,
        size: 7.5,
        font: fontBold,
        color: COLORS.mutedPetrol,
      });

      const metaStr = safePdfText(
        `${rev.subjectType.toUpperCase()}  \u00b7  ${rev.creator}  \u00b7  By ${rev.authorName}`
      );
      verdictPage.drawText(metaStr, {
        x: MARGIN_X + 76,
        y: vy - 20,
        size: 8,
        font: fontBold,
        color: COLORS.deepPetrol,
      });

      verdictPage.drawText(safePdfText(rev.title), {
        x: MARGIN_X + 76,
        y: vy - 36,
        size: 13.5,
        font: fontBold,
        color: COLORS.petrolInk,
      });

      let sy = vy - 52;
      for (const sl of sumLines) {
        verdictPage.drawText(sl, {
          x: MARGIN_X + 76,
          y: sy,
          size: 10,
          font: fontSerif,
          color: COLORS.mutedInk,
        });
        sy -= 14;
      }

      vy -= cardH + 14;
    }

    const mainRanking = rankings[0];
    if (mainRanking) {
      if (vy - 240 < BOTTOM_Y) {
        verdictPage = addInteriorPage('The Rankings');
        vy = TOP_Y;
      } else {
        vy -= 10;
      }

      verdictPage.drawText('THE RANKINGS', {
        x: MARGIN_X,
        y: vy,
        size: 9,
        font: fontBold,
        color: COLORS.chipRed,
      });
      vy -= 18;

      const rTitleLines = wrapLines(mainRanking.title, fontBold, 17, CONTENT_W);
      for (const rl of rTitleLines) {
        verdictPage.drawText(rl, {
          x: MARGIN_X,
          y: vy,
          size: 17,
          font: fontBold,
          color: COLORS.petrolInk,
        });
        vy -= 21;
      }

      const rDeckLines = wrapLines(mainRanking.deck, fontSerifItalic, 10.5, CONTENT_W);
      for (const dl of rDeckLines) {
        verdictPage.drawText(dl, {
          x: MARGIN_X,
          y: vy,
          size: 10.5,
          font: fontSerifItalic,
          color: COLORS.mutedInk,
        });
        vy -= 15;
      }
      vy -= 10;

      for (const entry of mainRanking.entries) {
        const noteLines = wrapLines(entry.note, fontSerif, 9.5, CONTENT_W - 42);
        const rowH = noteLines.length * 13 + 22;
        if (vy - rowH < BOTTOM_Y) {
          verdictPage = addInteriorPage('The Rankings');
          vy = TOP_Y;
        }
        verdictPage.drawText(String(entry.rank).padStart(2, '0'), {
          x: MARGIN_X,
          y: vy - 2,
          size: 15,
          font: fontBold,
          color: COLORS.chipRed,
        });
        verdictPage.drawText(safePdfText(entry.title), {
          x: MARGIN_X + 34,
          y: vy,
          size: 11.5,
          font: fontBold,
          color: COLORS.petrolInk,
        });
        const subText = safePdfText(entry.subtitle.toUpperCase());
        const subW = fontBold.widthOfTextAtSize(subText, 7.5);
        verdictPage.drawText(subText, {
          x: PAGE_W - MARGIN_X - subW,
          y: vy + 1,
          size: 7.5,
          font: fontBold,
          color: COLORS.deepPetrol,
        });
        let ny = vy - 14;
        for (const nl of noteLines) {
          verdictPage.drawText(nl, {
            x: MARGIN_X + 34,
            y: ny,
            size: 9.5,
            font: fontSerif,
            color: COLORS.mutedInk,
          });
          ny -= 13;
        }
        vy -= rowH + 6;
        verdictPage.drawLine({
          start: { x: MARGIN_X, y: vy + 4 },
          end: { x: PAGE_W - MARGIN_X, y: vy + 4 },
          thickness: 0.45,
          color: COLORS.mistLine,
        });
      }
    }
  }

  // =====================================================================
  // FINAL PAGE: NIGHT PETROL CLOSING COLOPHON
  // =====================================================================
  const colophon = pdfDoc.addPage([PAGE_W, PAGE_H]);
  colophon.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: PAGE_H,
    color: COLORS.nightPetrol,
  });
  colophon.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_W,
    height: 14,
    color: COLORS.chipRed,
  });

  colophon.drawText('nervy', {
    x: MARGIN_X,
    y: PAGE_H * 0.62,
    size: 46,
    font: fontBold,
    color: COLORS.cream,
  });
  colophon.drawText('noise', {
    x: MARGIN_X,
    y: PAGE_H * 0.62 - 42,
    size: 46,
    font: fontBold,
    color: COLORS.gold,
  });

  colophon.drawLine({
    start: { x: MARGIN_X, y: PAGE_H * 0.62 - 64 },
    end: { x: MARGIN_X + 120, y: PAGE_H * 0.62 - 64 },
    thickness: 1.5,
    color: COLORS.gold,
  });

  colophon.drawText(
    safePdfText(`END OF ISSUE ${String(issueNum).padStart(2, '0')}  \u00b7  NERVY NOISE PRESS`),
    {
      x: MARGIN_X,
      y: PAGE_H * 0.62 - 96,
      size: 10,
      font: fontBold,
      color: COLORS.gold,
    }
  );
  colophon.drawText(
    'Independent Nigerian journalism, essays, fiction, sport, and criticism.',
    {
      x: MARGIN_X,
      y: PAGE_H * 0.62 - 120,
      size: 13,
      font: fontSerifItalic,
      color: COLORS.mistInk,
    }
  );
  colophon.drawText(
    'Editorial Desk: editorial@nervynoise.com  \u00b7  Read online at nervynoise.com',
    {
      x: MARGIN_X,
      y: PAGE_H * 0.62 - 144,
      size: 10,
      font: fontSans,
      color: COLORS.mutedPetrol,
    }
  );

  // =====================================================================
  // POPULATE PAGE 2: EDITOR'S NOTE + EXACT PAGE-NUMBERED TABLE OF CONTENTS
  // =====================================================================
  let y2 = TOP_Y;
  editorialSpreadPage.drawRectangle({
    x: MARGIN_X,
    y: y2 - 2,
    width: 24,
    height: 2,
    color: COLORS.gold,
  });
  editorialSpreadPage.drawText("EDITOR'S NOTE", {
    x: MARGIN_X + 32,
    y: y2 - 5,
    size: 9,
    font: fontBold,
    color: COLORS.deepPetrol,
  });
  y2 -= 26;

  editorialSpreadPage.drawText('Why We Built a Louder, Sharper Paper', {
    x: MARGIN_X,
    y: y2,
    size: 21,
    font: fontBold,
    color: COLORS.petrolInk,
  });
  y2 -= 28;

  const editorsParagraphs = (issue.editorsNote || issue.description || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of editorsParagraphs.slice(0, 3)) {
    const pLines = wrapLines(para, fontSerif, 11, CONTENT_W);
    for (const pl of pLines) {
      if (y2 < 395) break;
      editorialSpreadPage.drawText(pl, {
        x: MARGIN_X,
        y: y2,
        size: 11,
        font: fontSerif,
        color: COLORS.petrolInk,
      });
      y2 -= 16;
    }
    y2 -= 8;
  }

  let tocY = Math.min(y2 - 10, 372);
  editorialSpreadPage.drawRectangle({
    x: MARGIN_X,
    y: tocY - 2,
    width: 24,
    height: 2,
    color: COLORS.gold,
  });
  editorialSpreadPage.drawText('IN THIS ISSUE  \u00b7  TABLE OF CONTENTS', {
    x: MARGIN_X + 32,
    y: tocY - 5,
    size: 9,
    font: fontBold,
    color: COLORS.chipRed,
  });
  tocY -= 16;
  editorialSpreadPage.drawLine({
    start: { x: MARGIN_X, y: tocY },
    end: { x: PAGE_W - MARGIN_X, y: tocY },
    thickness: 0.75,
    color: COLORS.petrolInk,
  });
  tocY -= 20;

  for (const item of tocEntries) {
    if (tocY < BOTTOM_Y + 18) break;
    editorialSpreadPage.drawText(item.code, {
      x: MARGIN_X,
      y: tocY,
      size: 12,
      font: fontBold,
      color: COLORS.chipRed,
    });
    editorialSpreadPage.drawText(
      safePdfText(`${item.dept.toUpperCase()}  \u00b7  ${item.author}`),
      {
        x: MARGIN_X + 28,
        y: tocY + 3,
        size: 7.5,
        font: fontBold,
        color: COLORS.deepPetrol,
      }
    );
    const titleTrunc = wrapLines(item.title, fontBold, 11, CONTENT_W - 95)[0] || '';
    editorialSpreadPage.drawText(titleTrunc, {
      x: MARGIN_X + 28,
      y: tocY - 11,
      size: 11,
      font: fontBold,
      color: COLORS.petrolInk,
    });
    const pgBadge = `p. ${String(item.pageNum).padStart(2, '0')}`;
    const pgW = fontBold.widthOfTextAtSize(pgBadge, 10);
    editorialSpreadPage.drawText(pgBadge, {
      x: PAGE_W - MARGIN_X - pgW,
      y: tocY - 6,
      size: 10,
      font: fontBold,
      color: COLORS.mutedInk,
    });

    tocY -= 24;
    editorialSpreadPage.drawLine({
      start: { x: MARGIN_X, y: tocY + 6 },
      end: { x: PAGE_W - MARGIN_X, y: tocY + 6 },
      thickness: 0.45,
      color: COLORS.mistLine,
    });
    tocY -= 10;
  }

  const pdfBytes = await pdfDoc.save();
  const filename =
    issue.pdfFileName ||
    `nervy-noise-issue-${String(issueNum).padStart(2, '0')}.pdf`;

  return { pdfBytes, filename };
}
