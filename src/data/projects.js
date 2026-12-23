/* Sample projects. Replace the names, words and photographs with your own.
   photo: file in public/photos without the size ending. focus: where to look when the picture is cropped (0 left, 1 right). */
export const PROJECTS = [
  {
    id: 'eucalyptus', name: 'Eucalyptus House', stayed: 'a eucalyptus', kind: 'Family house', photo: 'euc-dusk', w: 1200, h: 800, focus: 0.55, sign: 'tree',
    alt: 'Dark timber house at dusk, its upper floor sliding past the trunk of a tall eucalyptus',
    text: ['The tree was already taller than anything we could build beside it. So the upper floor is a dark box that slides past the trunk, and the living room opens under the branches.', 'In summer the crown shades the deck from noon on. Nobody had to draw that part.'],
    shots: [['euc-day', 1840, 1226, 'The same house by day, with the eucalyptus in front of it', 'wide'], ['euc-living', 1840, 1251, 'Living room with a grey sofa and a long oak wall', ''], ['euc-kitchen', 1840, 1226, 'White kitchen with four oak stools', ''], ['euc-tall', 1324, 1986, 'Entrance court at dusk with light coming from under the dark upper floor', 'tall'], ['euc-dining', 1840, 1226, 'Dining table beside a concrete wall and an open stair', ''], ['euc-bath', 1840, 1226, 'Marble bathroom with a tall window on to the garden', '']],
  },
  {
    id: 'screen', name: 'Screen House', stayed: 'the evening sun', kind: 'House with pool', photo: 'slat-day', w: 1200, h: 800, focus: 0.45, sign: 'sun',
    alt: 'House with a timber screen front and a tilted roof in daylight',
    text: ['The plot faces west and the evenings are fierce. Rather than turn away from the view, the upper rooms wear a screen.', 'By day you see out and nobody sees in. After dark it works the other way round, which is why the lamps are on dimmers.'],
    pair: ['slat-day', 'slat-night', 1840, 1226, 'The front of Screen House, by day and after dark'],
    shots: [['slat-pool-day', 1324, 1986, 'Pool terrace below a perforated screen at noon', 'tall'], ['slat-pool-night', 1324, 1986, 'The same pool terrace at night with the rooms glowing', 'tall'], ['slat-stair', 1840, 1226, 'Open stair beside full-height glazing', ''], ['slat-bed', 1840, 1226, 'Bedroom with a leather chair beside the balcony doors', '']],
  },
  {
    id: 'steep', name: 'Steep Street', stayed: 'the hill', kind: 'Four homes', photo: 'angle-white', w: 864, h: 1151, focus: 0.5, sign: 'hill',
    alt: 'White building with angled window bays against a deep blue sky',
    text: ['The street climbs, so the building climbs with it instead of being dug in flat. That gave every home its own front door at its own level.', 'Each window bay turns a little, just enough to look past the neighbours.'], shots: [],
  },
  {
    id: 'horizon', name: 'Horizon Table', stayed: 'one straight line', kind: 'Dining room extension', photo: 'sea-table', w: 1200, h: 800, focus: 0.6, sign: 'horizon',
    alt: 'Dining table in front of a wall of glass looking over the sea at dusk',
    text: ['There was one good line on this site and it was the sea. Everything in the room stays below it: the table, the chairs, the sill.', 'The lamps had to hang above it, so they are clear glass. You look straight through them.'], shots: [],
  },
  {
    id: 'lee', name: 'Lee House', stayed: 'a windless corner', kind: 'Courtyard house', photo: 'court-pool', w: 1200, h: 800, focus: 0.5, sign: 'corner',
    alt: 'Courtyard with a small lit pool between a timber deck and a white stair at dusk',
    text: ['Between the wall and the stair was one corner the wind never reached. We found it by sitting there for an afternoon.', 'The pool went into the corner and the rooms wrapped around it.'], shots: [['court-bed', 1840, 1226, 'Pale plaster bedroom with a high ceiling and a linen bed', 'wide']],
  },
  {
    id: 'round', name: 'Round Window', stayed: 'the garden next door', kind: 'Tea room', photo: 'round-tea', w: 1200, h: 800, focus: 0.62, sign: 'round',
    alt: 'Quiet tea room with a low table, woven cushions and a round window',
    text: ['The garden belonged to the neighbours, so we borrowed it through a window. It is round because everything else in the room is straight.', 'You see it best sitting on the floor. The table is low to make sure you do.'], shots: [],
  },
  {
    id: 'winter', name: 'Winter House', stayed: 'the snow', kind: 'Family house', photo: 'snow-dusk', w: 1200, h: 805, focus: 0.5, sign: 'snow',
    alt: 'Two-storey glass-fronted house glowing yellow in blue snow at dusk',
    text: ['Snow closes the road here every year, so we started with what you see from inside on the days you can’t go out.', 'Both floors face the one bare tree in the yard, and every lamp was placed by walking backwards into the snow and looking.'], shots: [],
  },
]
/* small plans: a square and the thing it gave way to */
export const SIGNS = {
  tree: ['M8 8H92V46A46 46 0 0 0 46 92H8Z', '<circle cx="78" cy="78" r="13"/>'],
  sun: ['M8 8H70V92H8Z', '<path d="M80 12V88M88 18V82M96 26V74" class="s"/>'],
  hill: ['M8 34H36V22H64V10H92V62H64V74H36V86H8Z', '<path d="M4 98L98 70" class="s"/>'],
  horizon: ['M8 8H92V92H8Z', '<path d="M-4 40H104" class="s"/>'],
  corner: ['M8 8H92V46H54V92H8Z', '<rect x="62" y="54" width="30" height="38" rx="3"/>'],
  round: ['M8 8H92V28A22 22 0 0 0 92 72V92H8Z', '<circle cx="97" cy="50" r="13"/>'],
  snow: ['M8 8H92V60C76 60 74 74 58 74S38 66 26 74 14 80 8 80Z', '<circle cx="24" cy="92" r="4"/><circle cx="46" cy="88" r="4"/><circle cx="68" cy="90" r="4"/><circle cx="88" cy="78" r="4"/>'],
}
export const sign = (k) => `<svg class="sign" viewBox="-6 0 116 102" aria-hidden="true"><path class="sign-plan" d="${SIGNS[k][0]}" pathLength="1"/><g class="sign-stay">${SIGNS[k][1]}</g></svg>`
