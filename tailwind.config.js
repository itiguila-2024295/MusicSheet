const colors = Object.fromEntries(
  ['bg', 'surf', 'ink', 'mute', 'line', 'acc', 'accsoft', 'onacc'].map((name) => [name, `rgb(var(--${name}) / <alpha-value>)`]),
);

module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      fontFamily: {
        figtree: ['Figtree_400Regular'],
        'figtree-medium': ['Figtree_500Medium'],
        'figtree-semibold': ['Figtree_600SemiBold'],
        newsreader: ['Newsreader_500Medium'],
        'newsreader-semibold': ['Newsreader_600SemiBold'],
      },
    },
  },
  plugins: [],
};
