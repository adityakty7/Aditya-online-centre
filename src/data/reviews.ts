type ReviewText = { en: string; hi?: string };

export interface CustomerReview {
  id: string;
  name: ReviewText;
  location: ReviewText;
  serviceUsed: ReviewText;
  rating: 1 | 2 | 3 | 4 | 5;
  quote: ReviewText;
  publishedOn?: string;
}

export const reviewText = (text: ReviewText, en: boolean) => en ? text.en : text.hi || text.en;

// Only add verified reviews. Use the approved display name and locality, never a
// street address. Set publishedOn (YYYY-MM-DD) after permission to publish.
// { id: '...', name: { en: '...' }, location: { en: '...' }, serviceUsed: { en: '...', hi: '...' },
//   rating: 5, quote: { en: '...', hi: '...' }, publishedOn: 'YYYY-MM-DD' },
export const customerReviews: readonly CustomerReview[] = [];
