import type { Widget } from 'expo-widgets';

import type { WidgetProps } from './summary';

/** iOS'ta `IkimoLock.ios.tsx`; Android'de yoktur (`null`). */
declare const widget: Widget<WidgetProps> | null;
export default widget;
