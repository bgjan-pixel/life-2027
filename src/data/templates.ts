export const genres =
  'Fantasy, High Fantasy, Urban Fantasy, Romantasy, Science-Fiction, Romance, Dark Romance, Contemporary, Young Adult, New Adult, Thriller, Psychothriller, Krimi, Mystery, Horror, Historischer Roman, Abenteuer, Klassiker, Sachbuch, Biografie, Persönlichkeitsentwicklung, Psychologie, Philosophie, Geschichte, Wirtschaft & Finanzen, Wissenschaft, Dystopie, Manga, Graphic Novel, Sonstiges'.split(
    ', ',
  )
const colors = [
  '#78668E',
  '#47758C',
  '#47816C',
  '#AD617B',
  '#986B39',
  '#616CAD',
]
function templates(names: string, symbols: string) {
  return names.split(', ').map((name, i) => ({
    name,
    icon: symbols.split(' ')[i],
    color: colors[i % colors.length],
  }))
}
export const categories = templates(
  'Schule & Bildung, Arbeit, Haushalt, Sport & Fitness, Gesundheit, Ernährung, Finanzen, Freunde & Familie, Persönliches, Projekte, Termine, Einkaufen, Freizeit, Reisen, Sonstiges',
  'GraduationCap Briefcase House Dumbbell HeartPulse Apple Wallet Users User Folder Calendar ShoppingCart Gamepad2 Plane Tag',
)
export const subjects = templates(
  'Deutsch, Englisch, Französisch, Spanisch, Latein, Italienisch, Griechisch, Mathematik, Mathematik-Vertiefung, Physik, Chemie, Biologie, Informatik, Natur und Technik, Geschichte, Geographie, Politik und Gesellschaft, Sozialkunde, Wirtschaft und Recht, Wirtschaft, Psychologie, Pädagogik, Sozialwissenschaften, Kunst, Musik, Sport, Religion, Ethik, Philosophie, W-Seminar, P-Seminar, Weitere Seminarfächer',
  'BookOpen Languages Languages Languages Landmark Languages Languages Calculator Calculator Atom FlaskConical Leaf Code Globe Landmark Globe Scale Users Scale Wallet Brain GraduationCap Users Palette Music Dumbbell Church Scale Brain Book Pencil GraduationCap',
)

export const sports = [
  [
    'Ballsport',
    'CircleDot',
    'Tennis, Volleyball, Beachvolleyball, Fußball, Basketball, Handball, Padel, Badminton, Tischtennis, Squash, Hockey',
  ],
  [
    'Ausdauer',
    'HeartPulse',
    'Laufen, Joggen, Radfahren, Schwimmen, Wandern, Rudern, Walking, Triathlon',
  ],
  [
    'Kraftsport',
    'Dumbbell',
    'Gym, Krafttraining, Calisthenics, Bodyweight-Training, Functional Training, CrossFit',
  ],
  [
    'Regeneration',
    'Flower2',
    'Yoga, Pilates, Stretching, Mobility, Meditation',
  ],
  ['Wintersport', 'Activity', 'Skifahren, Snowboarden, Langlauf, Eislaufen'],
  [
    'Weitere',
    'Trophy',
    'Tanzen, Reiten, Klettern, Bouldern, Kampfsport, Boxen, Turnen, Golf, Sonstiges',
  ],
].flatMap(([group, icon, names], i) =>
  names
    .split(', ')
    .map((name) => ({
      group,
      name,
      color: colors[i],
      icon:
        name === 'Radfahren' ? 'Bike' : name === 'Schwimmen' ? 'Waves' : icon,
    })),
)
