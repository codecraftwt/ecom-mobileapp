import { MessageSquareText, Star } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { apiFetch } from '../../services/api';
import { toast } from '../../stores/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { errorMessage } from '../../utils/errors';
import { formatDateTime, plural } from '../../utils/format';
import { AppButton, AppInput, AppText, Sheet } from '../ui';

interface PublicReviews {
  average: number;
  count: number;
  items: Array<{
    _id: string;
    rating: number;
    title?: string;
    body?: string;
    reply?: string;
    author: string;
    createdAt: string;
  }>;
}

interface MyReview {
  canReview: boolean;
  review: {
    rating: number;
    title?: string;
    body?: string;
    status: 'pending' | 'approved' | 'rejected';
  } | null;
}

const STARS = [1, 2, 3, 4, 5];

function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${rating} out of 5 stars`}
      style={{ flexDirection: 'row', gap: 2 }}
    >
      {STARS.map((n) => (
        <Star
          key={n}
          size={size}
          color={colors.warning}
          fill={n <= Math.round(rating) ? colors.warning : 'none'}
          strokeWidth={1.6}
        />
      ))}
    </View>
  );
}

/** Approved reviews, and a form once the product has been delivered to this shopper. */
export function ProductReviews({ productId }: { productId: string }) {
  const { colors, tints, spacing, radius } = useTheme();
  const [reviews, setReviews] = useState<PublicReviews | null>(null);
  const [mine, setMine] = useState<MyReview | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const [all, own] = await Promise.allSettled([
      apiFetch<{ data: PublicReviews }>(`/storefront/products/${productId}/reviews`),
      apiFetch<{ data: MyReview }>(`/storefront/products/${productId}/my-review`),
    ]);
    if (all.status === 'fulfilled') setReviews(all.value.data);
    else setFailed(true);
    if (own.status === 'fulfilled') setMine(own.value.data);
  }, [productId]);

  useEffect(() => {
    void load();
  }, [load]);

  function startReview() {
    setRating(mine?.review?.rating ?? 0);
    setTitle(mine?.review?.title ?? '');
    setBody(mine?.review?.body ?? '');
    setOpen(true);
  }

  async function submit() {
    setSaving(true);
    try {
      await apiFetch(`/storefront/products/${productId}/my-review`, {
        method: 'PUT',
        body: JSON.stringify({ rating, title: title.trim(), body: body.trim() }),
      });
      setOpen(false);
      toast.success('Thanks! Your review shows once the store has checked it');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AppText variant="h3">Ratings and reviews</AppText>
      {failed ? (
        <AppButton label="Load reviews again" variant="soft" onPress={() => void load()} />
      ) : reviews && reviews.count > 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <AppText variant="h2">{reviews.average.toFixed(1)}</AppText>
            <Stars rating={reviews.average} size={18} />
            <AppText variant="bodySm" tone="muted">
              {plural(reviews.count, 'review')}
            </AppText>
          </View>
          {reviews.items.map((r) => (
            <View
              key={r._id}
              style={{
                gap: 4,
                paddingTop: spacing.md,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <Stars rating={r.rating} />
              {r.title ? <AppText weight="600">{r.title}</AppText> : null}
              {r.body ? <AppText variant="bodySm">{r.body}</AppText> : null}
              <AppText variant="caption" tone="muted">
                {r.author} · {formatDateTime(r.createdAt)}
              </AppText>
              {r.reply ? (
                <View
                  style={{
                    marginTop: spacing.xs,
                    padding: spacing.md,
                    borderRadius: radius.sm,
                    backgroundColor: tints.primarySoft,
                  }}
                >
                  <AppText variant="caption" weight="600">
                    Reply from the store
                  </AppText>
                  <AppText variant="bodySm">{r.reply}</AppText>
                </View>
              ) : null}
            </View>
          ))}
        </>
      ) : reviews ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <MessageSquareText size={22} color={colors.textMuted} strokeWidth={1.5} />
          <AppText variant="bodySm" tone="muted" style={{ flex: 1 }}>
            No reviews for this product yet.
          </AppText>
        </View>
      ) : null}

      {mine?.review?.status === 'pending' ? (
        <AppText variant="bodySm" tone="muted">
          Your review is waiting for the store to check it.
        </AppText>
      ) : null}
      {mine?.canReview ? (
        <AppButton
          label={mine.review ? 'Edit your review' : 'Write a review'}
          variant="soft"
          onPress={startReview}
        />
      ) : null}

      <Sheet
        visible={open}
        title="Your review"
        onClose={() => setOpen(false)}
        footer={
          <AppButton
            label="Send review"
            loading={saving}
            disabled={rating === 0}
            onPress={() => void submit()}
            style={{ flex: 1 }}
          />
        }
      >
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', marginBottom: spacing.lg }}
        >
          {STARS.map((n) => (
            <Pressable
              key={n}
              onPress={() => setRating(n)}
              accessibilityRole="radio"
              accessibilityState={{ checked: rating === n }}
              accessibilityLabel={plural(n, 'star')}
              style={{ padding: spacing.sm }}
            >
              <Star
                size={32}
                color={colors.warning}
                fill={n <= rating ? colors.warning : 'none'}
                strokeWidth={1.6}
              />
            </Pressable>
          ))}
        </View>
        <AppInput label="Title (optional)" value={title} onChangeText={setTitle} maxLength={100} />
        <AppInput
          label="What did you think? (optional)"
          value={body}
          onChangeText={setBody}
          maxLength={1000}
          multiline
        />
      </Sheet>
    </>
  );
}
