export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Palette taken from the new S Cafe logo: red, sunny yellow, leaf green, sky blue (all light + glassy)
      colors: {
        brand: '#E8434A',   // logo red (main buttons, highlights)
        brand2: '#D6313A',  // red hover
        sun: '#FFC93C',     // logo yellow
        sun2: '#FFF1BF',    // soft yellow
        leaf: '#34B86A',    // logo green
        sky: '#3CB4F0',     // logo sky blue
        gold: '#FFC93C',    // old name kept so nothing breaks: now sunny yellow
        gold2: '#FFF1BF',
        ink: '#2A2F45',     // text colour (soft slate, not black)
        mist: '#FFF8F0',
        line: 'rgba(255,255,255,.75)',
        wine: '#D6313A',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['Figtree', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
