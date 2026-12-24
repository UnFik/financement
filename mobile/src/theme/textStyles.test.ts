import { fontFiles } from './fonts';
import { textStyles } from './textStyles';

describe('text styles', () => {
  it.each(Object.entries(textStyles))('%s has a font that the app loads', (_name, style) => {
    expect(Object.keys(fontFiles)).toContain(style.fontFamily);
    expect(fontFiles[style.fontFamily]).toBeDefined();
  });

  it('uses no font weight, because each weight has its own family', () => {
    for (const style of Object.values(textStyles)) {
      expect(style).not.toHaveProperty('fontWeight');
    }
  });
});
