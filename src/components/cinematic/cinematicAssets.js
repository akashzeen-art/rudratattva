/** Real catalogue assets reused for the cinematic homepage. */
export const CINEMATIC_ASSETS = {
  rudraksha: '/image/rudraksh/01-nepal-rudraksha.jpg',
  rudrakshaAlt: '/image/nepal_rudraksh/05-5-mukhi-nepali-rudraksha.jpg',
  gemstone: 'https://gems.b-cdn.net/gemstones/Yellow%20Sapphire%20Stone%20.png',
  gemstoneBlue: 'https://gems.b-cdn.net/gemstones/Blue%20Sapphire%20Stone.png',
  gemstoneEmerald: 'https://gems.b-cdn.net/gemstones/Emerald%20Stone.png',
  yantra: '/image/yantra/Golden Sri Yantra on Red Velvet-1.png',
  yantraMeru: 'https://gems.b-cdn.net/siddh%20meru%20yantras/Siddh%20Meru%20Shiva%20Yantra.png',
  yantraSilver: 'https://gems.b-cdn.net/silver%20yantras/01_Shri_Navgraha_Yantra_in_Pure_Silver.png',
  idol: 'https://gems.b-cdn.net/idols/01_Brass_Idols.jpg',
  idolBronze: 'https://gems.b-cdn.net/idols/02_Bronze_Idols.jpg',
  puja: 'https://gems.b-cdn.net/pujas/06_Navagraha_Shanti_Puja.jpg',
}

export const CINEMATIC_ROUTES = {
  rudraksha: '/rudraksha',
  gemstones: '/p/natural-jyotish-gemstones',
  yantras: '/yantra',
  idols: '/idols',
  pujas: '/pujas',
}

export const FINAL_COLLECTIONS = [
  {
    key: 'rudraksha',
    label: 'Rudraksha',
    img: CINEMATIC_ASSETS.rudraksha,
    to: CINEMATIC_ROUTES.rudraksha,
  },
  {
    key: 'gemstones',
    label: 'Gemstones',
    img: CINEMATIC_ASSETS.gemstone,
    to: CINEMATIC_ROUTES.gemstones,
  },
  {
    key: 'yantras',
    label: 'Yantras',
    img: CINEMATIC_ASSETS.yantra,
    to: CINEMATIC_ROUTES.yantras,
  },
  {
    key: 'idols',
    label: 'Idols',
    img: CINEMATIC_ASSETS.idol,
    to: CINEMATIC_ROUTES.idols,
  },
  {
    key: 'pujas',
    label: 'Pujas',
    img: CINEMATIC_ASSETS.puja,
    to: CINEMATIC_ROUTES.pujas,
  },
]
