export type ScreenTitle = {
  title: string
  year: number
  kind: 'Film' | 'Series'
  note: string
}

export type Era = {
  id: string
  name: string
  span: string
  blurb: string
  titles: ScreenTitle[]
}

export const ERAS: Era[] = [
  {
    id: 'ancient',
    name: 'Ancient world',
    span: '3000 BC – AD 500',
    blurb: 'Republics, empires and the first cities, from the Trojan War to the fall of Rome.',
    titles: [
      { title: 'Gladiator', year: 2000, kind: 'Film', note: 'A Roman general is enslaved and fights his way through the arena.' },
      { title: 'Rome', year: 2005, kind: 'Series', note: 'The late Republic breaks apart, from Caesar to Octavian.' },
      { title: 'Ben-Hur', year: 1959, kind: 'Film', note: 'Revenge and chariot racing in Roman Judea.' },
      { title: 'Agora', year: 2009, kind: 'Film', note: 'Hypatia teaches in Alexandria as the city turns on her.' },
      { title: 'Alexander', year: 2004, kind: 'Film', note: "Alexander's campaign from Greece to India." },
      { title: 'Troy', year: 2004, kind: 'Film', note: 'The Trojan War compressed into one long siege.' },
      { title: 'Barbarians', year: 2020, kind: 'Series', note: 'Rome and the Germanic tribes meet at the Teutoburg Forest.' },
    ],
  },
  {
    id: 'medieval',
    name: 'Middle ages',
    span: '500 – 1600',
    blurb: 'Monasteries, crusades, courts and plague. A thousand years that films love to shorten.',
    titles: [
      { title: 'The Name of the Rose', year: 1986, kind: 'Film', note: 'A murder inquiry inside a medieval monastery.' },
      { title: 'Kingdom of Heaven', year: 2005, kind: 'Film', note: 'A blacksmith joins the defence of Jerusalem.' },
      { title: 'The Lion in Winter', year: 1968, kind: 'Film', note: 'Henry II and his family fight over the succession.' },
      { title: 'Wolf Hall', year: 2015, kind: 'Series', note: "Thomas Cromwell rises in Henry VIII's court." },
      { title: 'The Borgias', year: 2011, kind: 'Series', note: 'A Renaissance pope and his family scheme in Rome.' },
      { title: 'The Last Duel', year: 2021, kind: 'Film', note: 'A trial by combat in fourteenth-century France.' },
      { title: "A Knight's Tale", year: 2001, kind: 'Film', note: 'A squire jousts under a false name.' },
    ],
  },
  {
    id: 'sail',
    name: 'Sail and revolution',
    span: '1600 – 1800',
    blurb: 'Naval war, imperial courts and the age of revolutions.',
    titles: [
      { title: 'Master and Commander', year: 2003, kind: 'Film', note: 'A British frigate hunts a French ship in the Napoleonic wars.' },
      { title: 'Barry Lyndon', year: 1975, kind: 'Film', note: 'An Irish opportunist climbs through eighteenth-century society.' },
      { title: 'Amadeus', year: 1984, kind: 'Film', note: 'Mozart and Salieri compete in Vienna.' },
      { title: 'The Favourite', year: 2018, kind: 'Film', note: "Two women compete for Queen Anne's favour." },
      { title: 'Outlander', year: 2014, kind: 'Series', note: 'A nurse is pulled back to the Scottish Highlands in 1743.' },
      { title: 'John Adams', year: 2008, kind: 'Series', note: 'The American Revolution through one statesman and his family.' },
      { title: 'The Madness of King George', year: 1994, kind: 'Film', note: "George III's court deals with his illness." },
    ],
  },
  {
    id: 'nineteenth',
    name: 'Long 19th century',
    span: '1800 – 1900',
    blurb: 'Industry, empire, slavery and reform. The century that built the modern world.',
    titles: [
      { title: '12 Years a Slave', year: 2013, kind: 'Film', note: 'Solomon Northup is kidnapped and sold into slavery.' },
      { title: 'Lincoln', year: 2012, kind: 'Film', note: 'The fight to pass the Thirteenth Amendment.' },
      { title: 'Les Misérables', year: 2012, kind: 'Film', note: 'Revolution and poverty in nineteenth-century France.' },
      { title: 'Little Women', year: 2019, kind: 'Film', note: 'Four sisters grow up in 1860s Massachusetts.' },
      { title: 'The Prestige', year: 2006, kind: 'Film', note: 'Two rival magicians in 1890s London.' },
      { title: 'The Alienist', year: 2018, kind: 'Series', note: 'A psychologist profiles a killer in 1896 New York.' },
      { title: 'Victoria', year: 2016, kind: 'Series', note: "Victoria's early reign and marriage." },
      { title: 'The Terror', year: 2018, kind: 'Series', note: 'The Franklin expedition is trapped in the Arctic.' },
    ],
  },
  {
    id: 'wars',
    name: 'World wars',
    span: '1900 – 1945',
    blurb: 'Trenches, total war and occupation. The first half of the last century.',
    titles: [
      { title: '1917', year: 2019, kind: 'Film', note: 'Two soldiers cross no man’s land to stop an attack.' },
      { title: 'All Quiet on the Western Front', year: 2022, kind: 'Film', note: 'A young German soldier in the last years of the First World War.' },
      { title: 'Saving Private Ryan', year: 1998, kind: 'Film', note: 'A squad goes inland after the D-Day landing.' },
      { title: 'Schindler’s List', year: 1993, kind: 'Film', note: 'A factory owner saves Jewish workers in occupied Poland.' },
      { title: 'Band of Brothers', year: 2001, kind: 'Series', note: 'One US airborne company from training to the end of the war.' },
      { title: 'The Imitation Game', year: 2014, kind: 'Film', note: 'Alan Turing and the code breakers at Bletchley Park.' },
      { title: 'The Pianist', year: 2002, kind: 'Film', note: 'A pianist survives the Warsaw ghetto.' },
      { title: 'Dunkirk', year: 2017, kind: 'Film', note: 'The evacuation of Allied soldiers from the French coast.' },
    ],
  },
  {
    id: 'postwar',
    name: 'Post-war decades',
    span: '1945 – 1979',
    blurb: 'The Cold War, the space race and the social changes that followed the war.',
    titles: [
      { title: 'Mad Men', year: 2007, kind: 'Series', note: 'Advertising families in 1960s New York.' },
      { title: 'Apollo 13', year: 1995, kind: 'Film', note: 'A lunar mission turns into a rescue.' },
      { title: 'Hidden Figures', year: 2016, kind: 'Film', note: 'Black women do the maths behind early space flight.' },
      { title: 'Bridge of Spies', year: 2015, kind: 'Film', note: 'A lawyer defends a Soviet spy and then negotiates a swap.' },
      { title: 'The Crown', year: 2016, kind: 'Series', note: 'The British monarchy from 1947 onward.' },
      { title: 'The Help', year: 2011, kind: 'Film', note: 'Black maids speak out in 1960s Mississippi.' },
      { title: 'The Deer Hunter', year: 1978, kind: 'Film', note: 'Steelworkers from Pennsylvania go to Vietnam.' },
    ],
  },
  {
    id: 'late',
    name: 'Late century',
    span: '1980 – 1999',
    blurb: 'The end of the Cold War, new technology and the decades that still feel near.',
    titles: [
      { title: 'Chernobyl', year: 2019, kind: 'Series', note: 'The 1986 reactor disaster and the men sent to contain it.' },
      { title: 'The Social Network', year: 2010, kind: 'Film', note: 'The founding of Facebook at Harvard.' },
      { title: 'Bohemian Rhapsody', year: 2018, kind: 'Film', note: 'Queen from 1970 to Live Aid.' },
      { title: 'Moneyball', year: 2011, kind: 'Film', note: 'A baseball team rebuilt with statistics.' },
      { title: 'The People v. O. J. Simpson', year: 2016, kind: 'Series', note: 'The 1995 murder trial and the media around it.' },
      { title: 'Dallas Buyers Club', year: 2013, kind: 'Film', note: 'A patient sells unapproved drugs in the 1980s HIV crisis.' },
      { title: 'This Is England', year: 2006, kind: 'Film', note: 'A boy joins a skinhead gang in 1983 England.' },
      { title: 'The Iron Lady', year: 2011, kind: 'Film', note: "Margaret Thatcher in power and in old age." },
    ],
  },
  {
    id: 'future',
    name: 'Future and alt-history',
    span: 'Beyond today',
    blurb: 'Not history yet. Stories set in invented futures and timelines that never happened.',
    titles: [
      { title: 'Blade Runner 2049', year: 2017, kind: 'Film', note: 'A replicant hunter uncovers a buried secret.' },
      { title: 'Children of Men', year: 2006, kind: 'Film', note: 'A Britain without births protects one pregnant woman.' },
      { title: 'The Man in the High Castle', year: 2015, kind: 'Series', note: 'A timeline where the Axis powers won the war.' },
      { title: 'Fallout', year: 2024, kind: 'Series', note: 'Survivors leave vaults into a ruined wasteland.' },
      { title: 'Dune', year: 2021, kind: 'Film', note: 'A desert planet, a spice and an imperial plot.' },
      { title: 'The Handmaid’s Tale', year: 2017, kind: 'Series', note: 'A theocratic state controls women’s bodies.' },
    ],
  },
]
