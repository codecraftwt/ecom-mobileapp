import { ArrowRight } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { AppText, GradientView, PressableScale } from '../ui';
import { ProductImage } from './ProductImage';

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  /** Empty when the banner leads nowhere. */
  cta: string;
  imageUrl?: string;
  imageTitle: string;
  from: string;
  to: string;
  onPress: () => void;
}

const ADVANCE_MS = 5500;

export function BannerCarousel({ banners }: { banners: Banner[] }) {
  const { colors, radius, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);

  const gap = spacing.md;
  const cardWidth = width - spacing.lg * 2;
  const interval = cardWidth + gap;
  const height = Math.min(230, Math.round(width * 0.5));

  // Rotates until the shopper takes over, then stays where they left it.
  useEffect(() => {
    if (banners.length < 2 || touched || reducedMotion) return undefined;
    const timer = setTimeout(() => {
      const next = (index + 1) % banners.length;
      scroller.current?.scrollTo({ x: next * interval, animated: true });
      setIndex(next);
    }, ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [index, banners.length, interval, touched, reducedMotion]);

  return (
    <View style={{ gap: spacing.md }}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={interval}
        disableIntervalMomentum
        onScrollBeginDrag={() => setTouched(true)}
        onMomentumScrollEnd={(e) =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / interval))
        }
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap }}
      >
        {banners.map((banner) => (
          <PressableScale
            key={banner.id}
            onPress={banner.onPress}
            scaleTo={0.985}
            accessibilityLabel={[banner.title, banner.subtitle, banner.cta].filter(Boolean).join('. ')}
          >
            <GradientView
              from={banner.from}
              to={banner.to}
              style={{
                width: cardWidth,
                height,
                borderRadius: radius.lg + 4,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: height * 1.1,
                  height: height * 1.1,
                  borderRadius: height,
                  right: -height * 0.35,
                  top: -height * 0.25,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              />
              <View style={{ flex: 1, paddingLeft: spacing.xl, paddingRight: spacing.sm }}>
                <AppText
                  variant="editorial"
                  numberOfLines={3}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.1}
                  style={{ color: '#FFFFFF' }}
                >
                  {banner.title}
                </AppText>
                {banner.subtitle ? (
                  <AppText
                    variant="bodySm"
                    numberOfLines={1}
                    style={{ color: 'rgba(255,255,255,0.86)', marginTop: 6 }}
                  >
                    {banner.subtitle}
                  </AppText>
                ) : null}
                {banner.cta ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                      gap: 6,
                      marginTop: spacing.md,
                      paddingHorizontal: spacing.md + 2,
                      height: 34,
                      borderRadius: radius.full,
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <AppText
                      variant="bodySm"
                      weight="600"
                      maxFontSizeMultiplier={1.1}
                      style={{ color: '#1A1A1A' }}
                    >
                      {banner.cta}
                    </AppText>
                    <ArrowRight size={14} color="#1A1A1A" />
                  </View>
                ) : null}
              </View>
              <ProductImage
                uri={banner.imageUrl}
                title={banner.imageTitle}
                iconSize={56}
                style={{
                  width: height * 0.74,
                  height: height * 0.8,
                  marginRight: spacing.lg,
                  borderRadius: radius.lg,
                  borderWidth: 3,
                  borderColor: 'rgba(255,255,255,0.35)',
                  // Keeps cut-out product photos legible on the gradient in both modes.
                  backgroundColor: '#F5F5FB',
                }}
              />
            </GradientView>
          </PressableScale>
        ))}
      </ScrollView>

      {banners.length > 1 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          {banners.map((banner, i) => (
            <View
              key={banner.id}
              style={{
                width: i === index ? 22 : 6,
                height: 6,
                borderRadius: radius.full,
                backgroundColor: i === index ? colors.text : colors.border,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
