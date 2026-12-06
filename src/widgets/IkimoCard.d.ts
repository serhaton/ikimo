import type { Widget } from 'expo-widgets';

import type { WidgetProps } from './summary';

/** Platforma göre `IkimoCard.ios.tsx` ya da `IkimoCard.android.tsx` yüklenir. */
declare const widget: Widget<WidgetProps, { card: string }>;
export default widget;
