export interface PodcastReview {
  quote: string;
  attribution: string;
  sourceUrl: string;
  usageApproved: boolean;
}
// Authentic source reviews are preserved in docs/research/home.json and copy-of-home.json.
// Publication requires organizational permission. Do not create new quotations.
export const podcastReviews: PodcastReview[] = [];
