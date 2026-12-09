// Public catalogue and authorised samples of the paid notes. Unpublished source documents
// remain private and are never bundled into the public application.
export interface NoteDocument {
  id: string
  title: string
  kind: 'image-pages' | 'pdf' | 'docx'
  url?: string
  previewFolder?: string
  pages: number
  sizeBytes: number
}

export interface NoteProduct {
  id: string
  subject: string
  description: string
  samples: NoteDocument[]
  topics: string[]
  pricing: {
    regularPrice: number
    offerPrice: number
  }
  previewVideoId?: string
}

const currentPakistanAffairsTopics = [
  "India–China Maritime Dynamics",
  "AI Governance, Cybersecurity and Digital Economy Regulation",
  "SMEs, Techcom and Internal Security Challenges",
  "BRICS Expansion",
  "SCO and Regional Connectivity",
  "Civil–Military Relations in Pakistan",
  "Climate Change",
  "Indo-Pacific Dynamics",
  "China–Pakistan Economic Corridor (CPEC)",
  "CPEC Phase II",
  "Crisis of Multilateralism and UN Reforms",
  "IMF, Taxation and Pakistan’s Fiscal Sovereignty",
  "Multipolar World Order and Pakistan’s Balancing Strategy",
  "Challenges to Pakistan’s Sovereignty",
  "De-dollarisation",
  "Energy Security and Renewable Energy Transition in Pakistan",
  "Ethnicity and National Integration in Pakistan",
  "Evolution of Warfare: The Role of Artificial Intelligence and Drones in Modern Conflict",
  "Geostrategic Location of Pakistan",
  "The Rise of the Global South and BRICS: Engineering a Post-Dollar Financial Order and the Tianjin Inflection Point",
  "Hybrid Democracy in Pakistan’s Political Evolution",
  "Ideology of Pakistan",
  "Indo-Pacific Dynamics and the Maritime Expansion of India and China: Strategic Recasting of the Indian Ocean",
  "Indus Water Disputes",
  "Israel–Palestine Conflict",
  "Middle Eastern Power Vacuum",
  "Mineral Diplomacy, Critical Minerals and Pakistan’s National Interests",
  "The New Cold War: US–China Strategic Rivalry in the Indo-Pacific",
  "Non-Traditional Security Threats to Pakistan",
  "Legal and Constitutional History of Pakistan",
  "Pakistan–Afghanistan Relations",
  "Pakistan–China Relations",
  "Pakistan’s Economy 2026",
  "Foreign Policy of Pakistan",
  "Pakistan–India Relations",
  "Internal Challenges of Pakistan",
  "Pakistan’s Mediatory Diplomacy in the US–Iran–Israel Conflict 2026",
  "Pakistan’s Nuclear Programme",
  "Pakistan–Russia Relations",
  "Pakistan–Saudi Arabia Relations",
  "Pakistan–Iran Relations",
  "Pakistan–United States Relations",
  "Political Polarisation and Governance Crisis in Pakistan",
  "Pre-Partition History — Part I",
  "Pre-Partition History — Part II",
  "New Provinces Debate in Pakistan",
  "Proxy Wars",
  "Red Sea Crisis",
  "Regional Cooperation Organisations: SCO, SAARC and ECO",
  "Russia–Ukraine War",
  "Shah Waliullah",
  "Sheikh Ahmad Sirhindi",
  "Sir Syed Ahmad Khan",
  "Sufism in India",
  "Syed Ahmad Shaheed",
  "Weaponisation of Trade",
  "Youth Bulge, Demographic Dividend and Employment Crisis",
  "Accountability and Corruption in Pakistan",
  "Agriculture Sector of Pakistan",
  "Bureaucracy and Civil Service Reforms",
  "Child Rights and Child Protection",
  "Democracy and Democratic Consolidation in Pakistan",
  "Digital Economy and Financial Technology",
  "Economic Challenges of Pakistan",
  "Education Crisis in Pakistan",
  "Federalism and Centre–Province Relations",
  "Digital Global Development and Globalisation",
  "Governance and Institutional Capacity",
  "Global Energy Politics",
  "IMF Programme and Economic Sovereignty",
  "Industrial Sector of Pakistan",
  "Local Government and Grassroots Democracy",
  "Judicial Independence and Judicial Reforms",
  "International Trade, Doha Development Round and Bali Package",
  "Internal Security and Political Order",
  "Media and Social Media Challenges",
  "National Action Plan",
  "Nuclear Proliferation and Nuclear Cybersecurity",
  "Agriculture and Industrial Sectors of Pakistan",
  "Pakistan’s Relations with its Neighbours",
  "Population Explosion in Pakistan",
  "World Population Trends and Population Policies",
  "Terrorism and Counterterrorism in Pakistan",
  "Youth Issues in Pakistan",
  "Water Security and Hydropolitics in Pakistan",
  "Civil–Military Relations in Pakistan",
  "Major Constitutional and Legal Cases in Pakistan",
  "Pakistan–Saudi Arabia Relations",
  "Hybrid Warfare Against Pakistan",
  "Pakistan and the Changing World Order",
  "Pakistan’s National Security Policy",
  "Pakistan’s Diplomacy Around the World",
]

export const endOfYearCompletedTopics = [
  { date: '6 December 2026', title: 'Makkah Pact' },
  { date: '7 December 2026', title: 'Pakistan–Russia Relations: The Recent Moscow Visit and Its Geopolitical Implications' },
]

export const endOfYearUpcomingTopics = [
  "Pakistan’s Economic Crisis and Structural Reforms",
  "Constitutionalism and Judicial Independence",
  "Political Instability and Democratic Consolidation",
  "Civil–Military Relations in Pakistan",
  "Climate Change and Pakistan’s Environmental Vulnerability",
  "Pakistan’s Water Crisis and Indus Waters Treaty",
  "Terrorism and Internal Security",
  "Pakistan’s Energy Crisis",
  "Population Growth, Youth Bulge and Human Development",
  "Federalism and Provincial Autonomy",
  "Pakistan–India Relations",
  "Pakistan–Afghanistan Relations",
  "Pakistan–China Relations and CPEC 2.0",
  "Pakistan–United States Relations",
  "Pakistan–Saudi Arabia Relations",
  "Pakistan–Iran Relations and Middle Eastern Security",
  "Pakistan’s Foreign Policy in a Changing World Order",
  "Kashmir Dispute",
  "Pakistan’s Nuclear Programme and Deterrence Strategy",
  "Pakistan in International and Regional Organisations",
  "Changing World Order and Emerging Multipolarity",
  "US–China Strategic Rivalry",
  "Palestine–Israel Conflict and Gaza Crisis",
  "Iran–Israel–United States Confrontation",
  "Russia–Ukraine War and European Security",
  "United Nations and Crisis of Global Governance",
  "Global Climate Governance",
  "BRICS, Global South and Financial Governance",
  "Global Trade Wars and Economic Fragmentation",
  "Indian Ocean and Indo-Pacific Geopolitics",
]

const politicalScienceTopics = [
  'Al-Mawardi', 'Al-Farabi', 'Allama Iqbal', 'Ibn Khaldun', 'Imam Al-Ghazali',
  'Shah Waliullah', 'Aristotle', 'Francis Fukuyama',
  'Thomas Hobbes, John Locke & Jean-Jacques Rousseau', 'Jeremy Bentham',
  'John Stuart Mill', 'Karl Marx', 'Lenin', 'Machiavelli', 'Mao Zedong',
  'Marx’s Theory of the State', 'Montesquieu', 'Plato', 'Hegel', 'Kant',
  'Marx: Socialism, Communism, Class Struggle & Revolution', 'Comparative Politics',
  'Local Government', 'Major Political Ideologies', 'Political Participation',
  'Political Concepts', 'Political Institutions', 'State System',
  'Political System of China', 'Constitution of Germany', 'Constitution of Malaysia',
  'Constitution of India', 'Constitution of France', 'Political System of Iran',
  'Constitution of Turkey', 'Constitution of the United Kingdom',
  'Constitution of the United States', 'Colonial Politics',
  'Constitutional History of Pakistan', 'International Organizations',
  'International Relations', 'Government & Politics of Pakistan',
]

const criminologyTopics = [
  'Biological Theory of Crime', 'Criminals & Types of Criminals',
  'Introduction to Criminology', 'Islamic Criminal Law',
  'Psychological Theory of Crime', 'Social Control & Strain Theory',
  'Social Disorganisation Theory', 'Criminal Justice System of Pakistan',
  'Juvenile Justice System', 'Juvenile Delinquency', 'Criminal Investigation',
  'International Organizations in Criminology', 'Investigative Interviewing',
  'Legal & Ethical Guidelines for Investigators in Pakistan',
  'Community Policing & Public-Private Partnership', 'Media & Crime in Pakistan',
  'Cybercrime', 'Gender & Crime in Pakistan', 'ILP', 'Money Laundering',
  'Sabaoon Model of Deradicalization', 'Terrorism & Radicalism',
  'Urban & Rural Crime',
]

export const notesPurchaseActionLabel = 'Inquire About the Notes'

export function notesInquiryMessage(title: string) {
  return `Assalam-o-Alaikum, I would like to inquire about the availability and pricing of the ${title} by Sir Ali Hassan Sargana.`
}

export const noteProducts: NoteProduct[] = [
  {
    id: 'ca-pa',
    subject: 'Current Affairs and Pakistan Affairs',
    description: 'Pakistan Affairs and Current Affairs notes with analytical arguments, contemporary developments and credible references. Short revision notes are also available for previously covered topics.',
    topics: currentPakistanAffairsTopics,
    pricing: { regularPrice: 0, offerPrice: 0 },
    samples: [
      { id: 'cpec', title: 'China–Pakistan Economic Corridor (CPEC)', kind: 'docx', url: '/samples/cpec-css-notes-with-maps.docx', pages: 19, sizeBytes: 1608084 },
      { id: 'pakistan-india-relations-pages', title: 'Pakistan–India Relations and Kashmir', kind: 'pdf', url: '/samples/pakistan-india-relations-kashmir-ca-pa.pdf', pages: 36, sizeBytes: 274098 },
      { id: 'proxy-wars', title: 'Proxy Wars', kind: 'pdf', url: '/samples/proxy-wars-ca-pa.pdf', pages: 64, sizeBytes: 7702693 },
      { id: 'multipolar-world', title: 'Multipolar World Order — Pakistan’s Balancing Strategy', kind: 'pdf', url: '/samples/multipolar-world-ca-pa.pdf', pages: 34, sizeBytes: 4577651 },
      { id: 'pakistan-india-relations-pdf', title: 'Pakistan–India Relations', kind: 'pdf', url: '/samples/pakistan-india-relations-ca-pa.pdf', pages: 27, sizeBytes: 2916013 },
    ],
  },
  {
    id: 'criminology',
    subject: 'Criminology',
    description: 'Theories of crime, criminal justice, investigation, forensics, juvenile justice and examination-focused practice material.',
    topics: criminologyTopics,
    pricing: { regularPrice: 0, offerPrice: 0 },
    samples: [
      { id: 'psychological-theory-crime', title: 'Psychological Theory of Crime', kind: 'pdf', url: '/samples/psychological-theory-of-crime-criminology-sample.pdf', pages: 45, sizeBytes: 29760155 },
      { id: 'cybercrime', title: 'Cybercrime', kind: 'pdf', url: '/samples/cybercrime-criminology-sample.pdf', pages: 49, sizeBytes: 40115324 },
    ],
  },
  {
    id: 'political-science',
    subject: 'Political Science',
    description: 'Paper I and II coverage, including Western and Muslim political thought, constitutions, political systems and comparative politics.',
    topics: politicalScienceTopics,
    pricing: { regularPrice: 0, offerPrice: 0 },
    samples: [
      { id: 'state-system-pages', title: 'The State System and Islamic State', kind: 'pdf', url: '/samples/state-system-political-science-sample.pdf', pages: 33, sizeBytes: 30000398 },
      { id: 'forms-of-government', title: 'Forms of Government', kind: 'pdf', url: '/samples/forms-of-government-political-science-sample.pdf', pages: 21, sizeBytes: 14829678 },
      { id: 'aristotle-political-theories', title: 'Aristotle: Political Theories', kind: 'pdf', url: '/samples/aristotle-political-theories-political-science-sample.pdf', pages: 28, sizeBytes: 19039245 },
    ],
  },
  {
    id: 'european-history',
    subject: 'European History',
    description: 'Structured European History material covering major events, personalities, ideologies and analytical examination themes.',
    topics: [],
    pricing: { regularPrice: 0, offerPrice: 0 },
    previewVideoId: 'Rin64vnoMFQ',
    samples: [
      { id: 'french-revolution', title: 'Events of the French Revolution (1789–1799)', kind: 'image-pages', previewFolder: 'french-revolution', pages: 3, sizeBytes: 310490 },
      { id: 'metternich-era', title: 'Metternich’s Era', kind: 'image-pages', previewFolder: 'metternich-era', pages: 3, sizeBytes: 206526 },
    ],
  },
]

export const notesCoverageStatement = 'Browse the topic lists and complimentary samples. Contact the author for availability and pricing of the complete notes.'

export const bundle = {
  title: 'Complete Notes Bundle',
  includes: 'Current Affairs + Pakistan Affairs + Criminology + Political Science + European History',
  badge: 'Combined subject package',
}

// The owner asked for the European History notes card to be hidden today.
// It restores itself at the next Pakistan midnight after this release, so this
// temporary editorial change cannot accidentally become permanent.
export const europeanHistoryHiddenUntil = Date.parse('2026-09-01T00:00:00+05:00')
export const notesDiscountEndsAt = Date.parse('2026-09-13T00:00:00+05:00')
const discountedNoteProductIds = new Set(['ca-pa', 'criminology', 'political-science'])

export function isNotesDiscountActive(now = Date.now()) {
  return now < notesDiscountEndsAt
}

export function isEuropeanHistoryTemporarilyHidden(now = Date.now()) {
  return now < europeanHistoryHiddenUntil
}

export function getVisibleNoteProducts(now = Date.now()) {
  return isEuropeanHistoryTemporarilyHidden(now)
    ? noteProducts.filter((product) => product.id !== 'european-history')
    : noteProducts
}

export function getVisibleBundleIncludes(now = Date.now()) {
  return isEuropeanHistoryTemporarilyHidden(now)
    ? bundle.includes.replace(' + European History', '')
    : bundle.includes
}

export function getNoteDisplayPrice(product: NoteProduct, now = Date.now()) {
  const hasPrice = product.pricing.regularPrice > 0
  const hasActiveOffer = hasPrice && discountedNoteProductIds.has(product.id) && isNotesDiscountActive(now)
  const price = hasActiveOffer ? product.pricing.offerPrice : product.pricing.regularPrice
  const discountPercent = hasActiveOffer
    ? Math.round((1 - product.pricing.offerPrice / product.pricing.regularPrice) * 100)
    : 0

  return { hasPrice, hasActiveOffer, price, discountPercent }
}

export function findNoteDocument(productId: string | undefined, documentId: string | undefined) {
  const product = noteProducts.find((item) => item.id === productId)
  const resolvedDocumentId = productId === 'political-science' && documentId === 'state-system-pdf'
    ? 'state-system-pages'
    : documentId
  const document = product?.samples.find((item) => item.id === resolvedDocumentId)
  return product && document ? { product, document } : null
}
