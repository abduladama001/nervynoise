import type {
  Article,
  Department,
  Issue,
  Ranking,
  Review,
} from '../types/editorial';

export interface IssuePdfPayload {
  issue: Issue;
  articles: Article[];
  departments: Department[];
  reviews: Review[];
  rankings: Ranking[];
}

export function getFallbackPdfHref(issue: Issue): string {
  if (issue.pdfUrl && !issue.pdfUrl.startsWith('/api/issues/')) {
    return issue.pdfUrl;
  }
  const params = new URLSearchParams({
    title: issue.title,
    theme: issue.theme,
  });
  return `/api/issues/${issue.number}/pdf?${params.toString()}`;
}

export async function downloadDesignedIssuePdf(
  payload: IssuePdfPayload
): Promise<void> {
  const { issue, articles, departments, reviews, rankings } = payload;

  // If an explicit external PDF URL (e.g. Firebase Storage upload) was configured, download directly.
  if (issue.pdfUrl && !issue.pdfUrl.startsWith('/api/issues/')) {
    const link = document.createElement('a');
    link.href = issue.pdfUrl;
    link.download =
      issue.pdfFileName ||
      `nervy-noise-issue-${String(issue.number).padStart(2, '0')}.pdf`;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return;
  }

  const issueArticles = articles.filter((a) => a.issueNumber === issue.number);

  const response = await fetch(`/api/issues/${issue.number}/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      issue,
      articles: issueArticles,
      departments,
      reviews: reviews.slice(0, 6),
      rankings: rankings.slice(0, 2),
    }),
  });

  if (!response.ok) {
    throw new Error('Could not generate issue PDF.');
  }

  const blob = await response.blob();
  const blobUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download =
      issue.pdfFileName ||
      `nervy-noise-issue-${String(issue.number).padStart(2, '0')}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  }
}
