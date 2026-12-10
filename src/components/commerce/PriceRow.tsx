import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { formatMoney } from '../../utils/format';
import { AppText } from '../ui';

export function PriceRow({
  price,
  compareAtPrice,
  discount = 0,
  prefix,
  large = false,
}: {
  price: number;
  compareAtPrice?: number;
  discount?: number;
  prefix?: string;
  large?: boolean;
}) {
  const { store, spacing } = useTheme();

  return (
    <View
      accessible
      style={{
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        columnGap: large ? spacing.sm : 6,
      }}
    >
      <AppText variant={large ? 'display' : 'h3'}>
        {prefix}
        {formatMoney(price, store)}
      </AppText>
      {discount > 0 && compareAtPrice ? (
        <>
          <AppText
            variant={large ? 'body' : 'caption'}
            tone="muted"
            accessibilityLabel={`was ${formatMoney(compareAtPrice, store)}`}
            style={{ textDecorationLine: 'line-through' }}
          >
            {formatMoney(compareAtPrice, store)}
          </AppText>
          <AppText variant={large ? 'body' : 'caption'} weight="600" tone="accent">
            {discount}% off
          </AppText>
        </>
      ) : null}
    </View>
  );
}
