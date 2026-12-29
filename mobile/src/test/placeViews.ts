import { fireEvent, screen } from '@testing-library/react-native';
import { ScrollView, View } from 'react-native';

export interface PlacedView {
  readonly top: number;
  readonly height: number;
}

type Props = Readonly<Record<string, unknown>>;
type Measured = (left: number, top: number, width: number, height: number) => void;

export function placeViews(placeOf: (props: Props) => PlacedView | undefined) {
  const measureLayout = jest.mocked(View.prototype.measureLayout);
  measureLayout.mockImplementation(function (
    this: { props: Props },
    _content: unknown,
    onMeasured: Measured,
    onFail?: () => void,
  ) {
    const place = placeOf(this.props);
    if (place) onMeasured(0, place.top, 360, place.height);
    else onFail?.();
  });
  const { getInnerViewRef, scrollTo } = ScrollView.prototype;
  jest.mocked(getInnerViewRef).mockReturnValue({} as ReturnType<typeof getInnerViewRef>);
  jest.mocked(scrollTo).mockClear();
  const form = () => screen.container.queryAll(({ type }) => type === 'RCTScrollView').at(-1)!;
  return {
    scrollTo: jest.mocked(scrollTo),
    form,
    layOut: (height: number) =>
      fireEvent(form(), 'layout', { nativeEvent: { layout: { height } } }),
  };
}
