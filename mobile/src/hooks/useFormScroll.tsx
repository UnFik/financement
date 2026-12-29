import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from 'react-native';
import { gap, touchTarget } from '@/theme';

type ScrollMark = 'amount' | 'problem';
type MarkedView = Pick<ComponentRef<typeof View>, 'measureLayout'>;
type Marks = Map<MarkedView, ScrollMark>;

export type ScrollReason = Error | { readonly mark: ScrollMark };

interface Position {
  readonly top: number;
  readonly bottom: number;
}

interface FormView {
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  marks: Marks;
  offset: number;
  height: number;
  follows: ScrollMark | null;
}

const ROOM_ABOVE: Record<ScrollMark, number> = { amount: gap.inline, problem: touchTarget };

const MarksContext = createContext<Marks | null>(null);

function positionOf(view: MarkedView, content: ComponentRef<typeof View>) {
  return new Promise<Position | null>((resolve) =>
    view.measureLayout(
      content,
      (_left, top, _width, height) => resolve({ top, bottom: top + height }),
      () => resolve(null),
    ),
  );
}

async function bringIntoView({ current: form }: RefObject<FormView>, mark: ScrollMark) {
  const content = form.scroll.current?.getInnerViewRef();
  if (!content) return;
  const views = [...form.marks].filter(([, kind]) => kind === mark);
  const found = await Promise.all(views.map(([view]) => positionOf(view, content)));
  const [first] = found.filter((place) => place !== null).sort((a, b) => a.top - b.top);
  if (!first || form.height === 0) return;
  const lowest = first.bottom + gap.inline - form.height;
  const highest = first.top - ROOM_ABOVE[mark];
  const y = Math.max(0, lowest, Math.min(form.offset, highest));
  const next = Math.min(y, Math.max(0, first.top - gap.inline));
  if (next === form.offset) return;
  form.offset = next;
  form.scroll.current?.scrollTo({ y: next, animated: false });
}

export function useFormScroll(reason: ScrollReason | null | undefined) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [marks] = useState<Marks>(() => new Map());
  const form = useRef<FormView>({ scroll, marks, offset: 0, height: 0, follows: null });

  useLayoutEffect(() => {
    if (!reason) return;
    const mark = reason instanceof Error ? 'problem' : reason.mark;
    form.current.follows = mark;
    void bringIntoView(form, mark);
  }, [reason]);

  const letGo = () => {
    form.current.follows = null;
  };

  return {
    marks,
    scrollProps: {
      ref: scroll,
      scrollEventThrottle: 16,
      onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
        form.current.height = nativeEvent.layout.height;
        if (form.current.follows) void bringIntoView(form, form.current.follows);
      },
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        form.current.offset = nativeEvent.contentOffset.y;
      },
      onScrollBeginDrag: letGo,
      onTouchStart: letGo,
    },
  };
}

export function ScrollMarks({ marks, children }: { marks: Marks; children: ReactNode }) {
  return <MarksContext value={marks}>{children}</MarksContext>;
}

export function useScrollMark(mark: ScrollMark) {
  const marks = use(MarksContext);
  return (view: MarkedView | null) => {
    if (!view || !marks) return undefined;
    marks.set(view, mark);
    return () => {
      marks.delete(view);
    };
  };
}
