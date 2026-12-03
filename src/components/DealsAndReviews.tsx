import { Plus, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { CustomerReview, MenuItem } from '../types';
import { DishVisual } from './DishVisual';

interface DealsAndReviewsProps {
  deals: MenuItem[];
  reviews: CustomerReview[];
  onSelectDish: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onReviewAdded: (review: CustomerReview) => void;
}

export function DealsAndReviews({
  deals,
  reviews,
  onSelectDish,
  onQuickAdd,
  onReviewAdded,
}: DealsAndReviewsProps) {
  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [rating, setRating] = useState(5);
  const [orderCode, setOrderCode] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          neighborhood,
          rating,
          orderCode: orderCode.trim() || null,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not publish review.');
        return;
      }
      onReviewAdded(data.review);
      setAuthorName('');
      setNeighborhood('');
      setOrderCode('');
      setComment('');
      setShowForm(false);
    } catch {
      setFormError('Network error while saving your review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Dark Charcoal Contrast Band: Signature Buckets & Chef Deals */}
      <section id="deals" className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="rounded-2xl bg-[#161413] p-6 text-white sm:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="text-xs font-semibold tracking-wide text-[#F87171]">
                Buckets &amp; Family Combos
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
                Built to feed the whole table without compromise.
              </h2>
              <p className="text-sm leading-relaxed text-[#D6D3CD]">
                Our signature buckets and duo boxes pair buttermilk-brined crispy chicken and stone-baked pizzas with coleslaw, warm dinner rolls, and house dips inside vented thermal packaging.
              </p>
              <div className="pt-2 text-xs text-[#A8A29E]">
                <span>Zero frozen patties</span>
                <span aria-hidden="true"> · </span>
                <span>Freshly milled flour</span>
                <span aria-hidden="true"> · </span>
                <span>Thermal vent boxes</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
              {deals.slice(0, 2).map((deal) => (
                <div
                  key={deal.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#2C2826] bg-[#211E1C]"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectDish(deal)}
                      className="block w-full cursor-pointer overflow-hidden text-left"
                    >
                      <DishVisual
                        imageUrl={deal.imageUrl}
                        alt={deal.name}
                        title={deal.name}
                        category={deal.category}
                        className="aspect-[4/3] w-full transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </button>
                    <div className="p-5">
                      <p className="text-xs text-[#A8A29E]">
                        {deal.tagline || 'Chef Combo'} · {deal.prepMinutes} min
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">
                        {deal.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#D6D3CD]">
                        {deal.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#2C2826] px-5 py-3.5">
                    <span className="font-mono text-base font-bold text-white tabular-nums">
                      Rs. {deal.basePrice.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuickAdd(deal)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#D61F26] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#B3191F]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Combo</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="flex flex-col gap-4 border-b border-[#E7E5E0] pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#57534E]">
              Local Customer Proof
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#161413]">
              Recent Orders &amp; Feedback
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="min-h-[40px] cursor-pointer self-start rounded-lg border border-[#E7E5E0] bg-white px-4 py-2 text-xs font-semibold text-[#161413] transition-colors hover:border-[#161413] sm:self-auto"
          >
            {showForm ? 'Cancel Review' : 'Write a Review'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleSubmitReview}
            className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#E7E5E0] bg-white p-6 md:grid-cols-4"
          >
            <input
              type="text"
              required
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your Name"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 text-sm focus:border-[#D61F26] focus:outline-none"
            />
            <input
              type="text"
              required
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Area (e.g. Bahria Phase 7)"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 text-sm focus:border-[#D61F26] focus:outline-none"
            />
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              aria-label="Star rating"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 text-sm focus:border-[#D61F26] focus:outline-none"
            >
              <option value={5}>5 Stars — Excellent</option>
              <option value={4}>4 Stars — Great</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Fair</option>
              <option value={1}>1 Star — Needs Work</option>
            </select>
            <input
              type="text"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="Order Code (optional, e.g. EC-1042)"
              className="h-11 rounded-lg border border-[#E7E5E0] px-3 font-mono text-sm uppercase focus:border-[#D61F26] focus:outline-none"
            />
            <textarea
              required
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the crust, crunch, and delivery speed?"
              className="rounded-lg border border-[#E7E5E0] p-3 text-sm focus:border-[#D61F26] focus:outline-none md:col-span-3"
            />
            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full cursor-pointer rounded-lg bg-[#D61F26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B3191F] disabled:opacity-60"
              >
                {submitting ? 'Publishing...' : 'Post Review'}
              </button>
            </div>
            {formError && (
              <p className="text-xs font-medium text-[#D61F26] md:col-span-4">{formError}</p>
            )}
          </form>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {reviews.slice(0, 6).map((rev) => (
            <figure
              key={rev.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E7E5E0] bg-white p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div
                    className="flex items-center gap-0.5 text-[#EAB308]"
                    aria-label={`${rev.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < rev.rating ? 'fill-[#EAB308]' : 'text-[#E7E5E0]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {rev.verifiedOrderCode && (
                    <span className="font-mono text-xs text-[#15803D]">
                      Verified · {rev.verifiedOrderCode}
                    </span>
                  )}
                </div>

                <blockquote className="mt-4 text-sm leading-relaxed text-[#44403C]">
                  “{rev.comment}”
                </blockquote>
              </div>

              <figcaption className="mt-5 border-t border-[#F1EFEA] pt-3 text-xs text-[#57534E]">
                <span className="font-semibold text-[#161413]">{rev.authorName}</span>
                <span aria-hidden="true"> · </span>
                <span>{rev.neighborhood}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
