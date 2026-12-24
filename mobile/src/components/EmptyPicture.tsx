import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme, type ColorName } from '@/theme';
import { emptyPictures, type PictureName, type PictureShape } from './emptyPictures';

export type { PictureName } from './emptyPictures';

const WIDTH = 240;
const HEIGHT = 226;

export function EmptyPicture({ name }: { name: PictureName }) {
  return (
    <View aria-hidden>
      <Svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        {emptyPictures[name].map((shape, index) => (
          <Shape key={index} {...shape} />
        ))}
      </Svg>
    </View>
  );
}

function Shape({ box, path, fill, stroke, strokeWidth }: PictureShape) {
  const { colors } = useTheme();
  const colorOf = (color?: ColorName) => (color ? colors[color] : 'none');
  const paint = { fill: colorOf(fill), stroke: colorOf(stroke), strokeWidth };
  if (!box) return <Path d={path} strokeLinecap="round" strokeLinejoin="round" {...paint} />;
  const [x, y, width, height, radius] = box;
  return <Rect x={x} y={y} width={width} height={height} rx={radius} {...paint} />;
}
