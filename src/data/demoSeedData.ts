import type {
  Article,
  Contributor,
  Department,
  Dilemma,
  DilemmaReply,
  Issue,
  MailroomLetter,
  Poll,
  PublicationSettings,
  Ranking,
  Review,
} from '../types/editorial';

export const DEMO_IMAGES = {
  heroLagos: '',
  issueCoverOne: '',
  cultureStudio: '',
  touchlinePitch: '',
  interfaceBench: '',
  reflectionBalcony: '',
} as const;

export const DEMO_DEPARTMENTS: Department[] = [
  {
    slug: 'opinion-desk',
    name: 'The Opinion Desk',
    tagline: 'Sharp arguments on society, politics, cities, and public life.',
    description:
      'Essays, polemics, and counter-arguments that interrogate Nigerian public life, urban habits, and global power without partisan clichés.',
    franchise: 'The Other Side',
    accentColor: '#DC3322',
    order: 1,
  },
  {
    slug: 'culture-club',
    name: 'Culture Club',
    tagline: 'Music, cinema, fashion, internet folklore, and nightlife.',
    description:
      'Dispatches from studios, galleries, film sets, and neighborhood scenes tracking how Nigerian taste travels—and mutates—around the world.',
    franchise: 'Local Files',
    accentColor: '#07524C',
    order: 2,
  },
  {
    slug: 'the-interface',
    name: 'The Interface',
    tagline: 'Technology, infrastructure, work, and digital economies.',
    description:
      'Reporting and analysis on the hardware, fintech rails, AI tools, telecom corridors, and everyday workarounds shaping modern African tech.',
    franchise: 'The Feature',
    accentColor: '#DC3322',
    order: 3,
  },
  {
    slug: 'the-touchline',
    name: 'The Touchline',
    tagline: 'Football, athletics, street leagues, and sporting obsession.',
    description:
      'Tactical notebooks, pitchside reporting, and cultural essays on Nigerian and international sport—from Surulere five-a-side turf to European nights.',
    franchise: 'The Feature',
    accentColor: '#DC3322',
    order: 4,
  },
  {
    slug: 'the-reflection',
    name: 'The Reflection',
    tagline: 'Personal essays, relationships, memory, and reader dilemmas.',
    description:
      'Intimate long-form prose on friendship, ambition, family expectations, grief, and the unspoken social contracts of adulthood.',
    franchise: 'Reader Dilemmas',
    accentColor: '#07524C',
    order: 5,
  },
  {
    slug: 'the-verdict',
    name: 'The Verdict',
    tagline: 'Unsentimental reviews, cultural rankings, and critical scores.',
    description:
      'Disciplined criticism of albums, films, books, restaurants, exhibitions, and consumer technology—plus curated seasonal rankings.',
    franchise: 'Media Reviews',
    accentColor: '#07524C',
    order: 6,
  },
];

export const DEMO_CONTRIBUTORS: Contributor[] = [];

export const DEMO_ISSUES: Issue[] = [];

export const DEMO_ARTICLES: Article[] = [];

export const DEMO_ARTICLE_BODIES: Record<string, string> = {};

export const DEMO_REVIEWS: Review[] = [];

export const DEMO_RANKINGS: Ranking[] = [];

export const DEMO_DILEMMAS: Dilemma[] = [];

export const DEMO_DILEMMA_REPLIES: DilemmaReply[] = [];

export const DEMO_POLLS: Poll[] = [];

export const DEFAULT_SETTINGS: PublicationSettings = {
  announcementText: '',
  announcementLink: '',
  announcementActive: false,
  whatsappChannelUrl: 'https://whatsapp.com/channel/',
  instagramUrl: 'https://instagram.com/',
  tiktokUrl: 'https://tiktok.com/',
  xUrl: 'https://x.com/',
  contactEmail: 'editorial@nervynoise.com',
  newsletterProvider: 'Nervy Noise Dispatch Desk',
};

export const DEMO_MAILROOM_LETTERS: MailroomLetter[] = [];
