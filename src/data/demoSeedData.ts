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
  heroLagos: '/src/assets/images/hero_lagos_night_1795526569385.jpg',
  issueCoverOne: '/src/assets/images/issue_cover_one_1795526570112.jpg',
  cultureStudio: '/src/assets/images/culture_afrobeats_studio_1795526570302.jpg',
  touchlinePitch: '/src/assets/images/touchline_pitch_dusk_1795526570241.jpg',
  interfaceBench: '/src/assets/images/interface_fiber_market_1795526571249.jpg',
  reflectionBalcony: '/src/assets/images/reflection_balcony_morning_1795526570902.jpg',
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
    coverImage: DEMO_IMAGES.heroLagos,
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
    coverImage: DEMO_IMAGES.cultureStudio,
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
    coverImage: DEMO_IMAGES.interfaceBench,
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
    coverImage: DEMO_IMAGES.touchlinePitch,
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
    coverImage: DEMO_IMAGES.reflectionBalcony,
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
    coverImage: DEMO_IMAGES.cultureStudio,
  },
];

export const DEMO_CONTRIBUTORS: Contributor[] = [
  {
    slug: 'tunde-adebayo-demo',
    name: 'Tunde Adebayo',
    roleTitle: 'Demonstration Lead Essayist · Urbanism & Society',
    bio: 'Demonstration contributor profile. Covers Lagos infrastructure, civic psychology, and post-oil urban economics. Replace or edit via the Nervy Noise Admin dashboard.',
    location: 'Lagos, Nigeria',
    socialHandle: '@tunde_demo',
    isSpotlight: true,
    isDemo: true,
  },
  {
    slug: 'chidinma-okoro-demo',
    name: 'Chidinma Okoro',
    roleTitle: 'Demonstration Culture Critic · Sound & Cinema',
    bio: 'Demonstration contributor profile. Writes about independent Nigerian music production, Nollywood distribution, and contemporary art spaces.',
    location: 'Lagos / London',
    socialHandle: '@chidinma_demo',
    isSpotlight: false,
    isDemo: true,
  },
  {
    slug: 'ibrahim-danjuma-demo',
    name: 'Ibrahim Danjuma',
    roleTitle: 'Demonstration Technology Editor · The Interface',
    bio: 'Demonstration contributor profile. Tracks energy hardware, telecom policy, payment networks, and engineering workshops across West Africa.',
    location: 'Abuja / Lagos',
    socialHandle: '@ibrahim_demo',
    isSpotlight: false,
    isDemo: true,
  },
  {
    slug: 'kemi-ogunleye-demo',
    name: 'Kemi Ogunleye',
    roleTitle: 'Demonstration Sports Correspondent · The Touchline',
    bio: 'Demonstration contributor profile. Reports on community leagues, football academies, tactical culture, and athletics governance.',
    location: 'Surulere, Lagos',
    socialHandle: '@kemi_demo',
    isSpotlight: false,
    isDemo: true,
  },
];

export const DEMO_ISSUES: Issue[] = [
  {
    id: 'issue-01',
    number: 1,
    title: 'Welcome to Nervy Noise',
    theme: 'The Frequency of Now',
    subtitle: 'Inaugural Demonstration Edition · Six Desks, One Restless Conversation',
    description:
      'Our demonstration inaugural issue introduces the tone, editorial architecture, and visual grammar of Nervy Noise: curious, conversational, unafraid of strong arguments, and built for readers who want depth without stiffness.',
    editorsNote:
      'Most digital publications force a false choice between breathless breaking-news feeds and sterile lifestyle templates. Nervy Noise begins from a simpler conviction: Nigerian conversations—about power, sound, code, football, love, and ambition—deserve prose that sounds awake.\n\nThis inaugural demonstration issue gathers essays and dispatches across all six permanent desks. Every piece here is clearly marked as demonstration copy so editors can inspect the full reading, issue archive, and publishing workflow before commissioning Volume One.',
    coverImage: DEMO_IMAGES.issueCoverOne,
    pdfUrl: '/api/issues/1/pdf',
    pdfFileName: 'nervy-noise-issue-01-welcome.pdf',
    tableOfContents: [
      '01 · The Myth of the Patience Economy in Lagos (The Opinion Desk)',
      '02 · Inside the Bedroom Studios Redrawing Afrobeats (Culture Club)',
      '03 · Why Hardware Tinkering in Yaba Outlasts Hype Cycles (The Interface)',
      '04 · Floodlights Over Surulere: Street Football’s New Economy (The Touchline)',
      '05 · Notes on Leaving the Group Chat Without Leaving the City (The Reflection)',
      '06 · Critical Dispatches & Cultural Lists (The Verdict)',
    ],
    status: 'published',
    isInaugural: true,
    isDemo: true,
    publishedAt: '2026-11-01',
  },
];

export const DEMO_ARTICLES: Article[] = [
  {
    id: 'demo-patience-economy-lagos',
    slug: 'the-myth-of-the-patience-economy-in-lagos',
    title: 'The Myth of the Patience Economy in Lagos',
    deck: 'Why endurance is too often praised as civic character when systems stall—and what shifts when a generation stops applauding survival.',
    departmentSlug: 'opinion-desk',
    franchise: 'The Feature',
    authorSlug: 'tunde-adebayo-demo',
    authorName: 'Tunde Adebayo (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: true,
    heroImage: DEMO_IMAGES.heroLagos,
    imageCredit: 'Demonstration Editorial Archive / Third Mainland Dusk',
    imageAlt: 'Evening traffic and amber streetlights over the Lagos lagoon and concrete skyline',
    body: `Every megacity manufactures a mythology to keep its commuters from staging a collective walkout. In Lagos, that mythology has long been called resilience—the flattering idea that absorbing three hours of gridlock, erratic grid voltage, and arbitrary municipal levies is proof of heroic moral fiber.

## When Coping Masquerades as Culture

Listen closely to how ambition is discussed across coffee tables in Victoria Island or bus parks in Oshodi, and a subtle script emerges. Delays are reframed as character-building; institutional friction becomes a filter that separates the "serious" from the fragile. Yet endurance is not an economic strategy. When citizens spend half their cognitive bandwidth hedging against basic unpredictability, the hidden tax falls squarely on imagination.

## The Architecture of Small Margins

Consider the arithmetic of an ordinary Tuesday. A designer in Ikeja runs a dual-battery inverter setup, carries two SIM cards for redundant data routing, and budgets an extra ninety minutes for a twelve-kilometer meeting across the lagoon. None of those improvisations appear in GDP tables, yet they dictate which businesses can scale and which quietly burn out before year two.

## What Comes After Applauding Survival

The shift now visible among younger Nigerian writers, builders, and organizers is less romantic and far more useful: an open refusal to confuse coping with thriving. Asking for predictable transit, transparent regulation, and livable streets is not entitlement. It is the baseline condition for a culture that wants to build for the next thirty years rather than survive the next thirty minutes.`,
    pullQuotes: [
      'When citizens spend half their bandwidth hedging against unpredictability, the hidden tax falls squarely on imagination.',
      'Asking for predictable transit and transparent systems is not entitlement; it is the baseline for long-term ambition.',
    ],
    references: [
      'Demonstration Citation: Lagos Urban Mobility Review (Placeholder Reference)',
      'Demonstration Citation: West African Municipal Infrastructure Notes',
    ],
    tags: ['Lagos', 'Cities', 'Society', 'Opinion'],
    moods: ['Sharp Argument', 'Late-Night Lagos'],
    city: 'Lagos',
    voiceNote: {
      speaker: 'Tunde Adebayo',
      durationSec: 42,
      summary: 'Why I wrote this after getting stuck for three hours near Obalende.',
      transcript:
        'I started drafting this on the back of a notepad while traffic sat completely deadlocked above the lagoon at 9 p.m. Everyone around me was laughing it off—calling it Lagos hustle, calling it endurance. And I realised how dangerously polite that word had become. Listen or read slowly: we do not owe broken systems our romanticism.',
    },
    fieldNotes: [
      {
        id: 'fn-patience-1',
        label: 'Reporter’s Margin Note · Ikeja–VI Corridor',
        note: 'Timed across fourteen consecutive Tuesday commutes in October: median round-trip delay added 112 minutes to a standard workday.',
      },
      {
        id: 'fn-patience-2',
        label: 'Editor’s Context',
        note: 'Readers responding in The Mailroom noted parallel diesel-and-generator overhead costs across commercial corridors in Kaduna and Port Harcourt.',
      },
    ],
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 6,
    seoTitle: 'The Myth of the Patience Economy in Lagos | Nervy Noise',
    seoDescription:
      'Demonstration essay examining why urban endurance should not be confused with functioning civic infrastructure.',
    isDemo: true,
    publishedAt: '2026-11-18',
  },
  {
    id: 'demo-bedroom-studios-afrobeats',
    slug: 'inside-the-bedroom-studios-redrawing-afrobeats',
    title: 'Inside the Bedroom Studios Redrawing Afrobeats',
    deck: 'Away from billboard rollouts and stadium budgets, a quieter cohort of producers in Surulere and Gbagada is rebuilding percussion from scratch.',
    departmentSlug: 'culture-club',
    franchise: 'Local Files',
    authorSlug: 'chidinma-okoro-demo',
    authorName: 'Chidinma Okoro (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.cultureStudio,
    imageCredit: 'Demonstration Editorial Archive / Studio Session',
    imageAlt: 'Independent Nigerian music producer working at an analog mixing console surrounded by vinyl records',
    body: `Once a sound goes global, its biggest risk is sounding like an export brochure of itself. Over the past three years, major-label Afrobeats has leaned toward sleek, mid-tempo templates engineered for international festival playlists. Meanwhile, three flights up in residential apartments across Surulere and Gbagada, a different sonic argument is unfolding.

## Returning Texture to the Drum Bus

In these cramped, foam-lined rooms, producers are stripping back glossy synth pads in favor of dry talking drums, detuned highlife guitars, and field recordings captured through phone mics on rainy evenings. The tempos are restless again—sometimes dipping into brooding 98 BPM bounce, other times snapping toward Fuji-inspired swing.

## Ownership Over Virality

What separates this wave is not nostalgia, but leverage. Rather than chasing thirty-second chorus hooks designed purely for algorithmic loops, independent collectives are pressing small vinyl runs, hosting listening rooms in converted warehouses, and licensing directly to African film and fashion houses. The room sounds smaller—and infinitely more alive.`,
    pullQuotes: [
      'Once a sound goes global, its biggest risk is sounding like an export brochure of itself.',
    ],
    references: ['Demonstration Note: Independent Lagos Audio Archive'],
    tags: ['Music', 'Afrobeats', 'Lagos', 'Culture'],
    moods: ['Late-Night Lagos', 'Scene Notebook'],
    city: 'Surulere',
    voiceNote: {
      speaker: 'Chidinma Okoro',
      durationSec: 38,
      summary: 'A room note from three flights up off Bode Thomas at midnight.',
      transcript:
        'What struck me most in these apartment studios was not nostalgia for old highlife—it was how dry and intentional the drums sounded once producers stopped chasing twenty-second stadium drops. Put headphones on if you can while reading.',
    },
    fieldNotes: [
      {
        id: 'fn-studio-1',
        label: 'Studio Notebook · Bode Thomas',
        note: 'Acoustic treatment in two visited rooms consisted of layered heavy ankara upholstery, egg crates, and a heavy velvet curtain guarding against generator hum.',
      },
    ],
    listeningPairing: {
      title: 'Surulere After-Hours Drum Bus Pairing',
      curatorNote:
        'Three sonic reference moods drawn from the studio sessions cited in this dispatch—built for late-evening reading.',
      tracks: [
        {
          title: 'Rain on Bode Thomas (Percussion Stem)',
          artist: 'Surulere Tape Collective',
          duration: '03:18',
          note: '98 BPM dry talking-drum pocket with phone-mic room ambience.',
        },
        {
          title: 'Highlife Detuned in G',
          artist: 'Damilola & The Analog Trio',
          duration: '04:04',
          note: 'Warm spring-reverb guitar phrasing over understated shaker swing.',
        },
        {
          title: 'Gbagada 2 A.M. Bounce',
          artist: 'Niyi Frames',
          duration: '02:51',
          note: 'Sparse sub-bass and Fuji snare cadence without synth clutter.',
        },
      ],
    },
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 5,
    isDemo: true,
    publishedAt: '2026-11-16',
  },
  {
    id: 'demo-hardware-tinkering-yaba',
    slug: 'why-hardware-tinkering-in-yaba-outlasts-hype-cycles',
    title: 'Why Hardware Tinkering in Yaba Outlasts Hype Cycles',
    deck: 'Between power-grid improvisation and solar telemetry, Nigerian engineers are solving physical constraints software alone cannot patch.',
    departmentSlug: 'the-interface',
    franchise: 'The Feature',
    authorSlug: 'ibrahim-danjuma-demo',
    authorName: 'Ibrahim Danjuma (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.interfaceBench,
    imageCredit: 'Demonstration Editorial Archive / Yaba Workbench',
    imageAlt: 'Hardware engineer soldering microcontrollers beside copper spools and fiber cables in a sunlit workshop',
    body: `Venture capital cycles love clean software decks because code travels without customs forms. Yet step inside a workshop off Herbert Macaulay Way in Yaba at noon, and the real frontier looks far more tactile: lithium cell packs, LoRaWAN telemetry boards, and custom voltage regulators built to survive ninety-percent humidity and erratic grid spikes.

## Physical Constraints Breed Honest Engineering

Building hardware in Nigeria forces clarity early. You cannot A/B-test a blown capacitor over the air, nor can you ask a cold-chain pharmacy in Kano to wait for a Friday hotfix. Engineers working on smart solar metering and agricultural cold storage spend as much time thinking about enclosure dust seals and local repairability as they do firmware.

## The Quiet Compounding of Repair Culture

For decades, Computer Village in Ikeja operated as West Africa's unofficial university of electronics teardown. Today, a new bridge is forming between that deep repair literacy and formal embedded-systems design—producing devices built specifically for African voltage, heat, and terrain rather than imported and adapted after the fact.`,
    pullQuotes: [
      'You cannot A/B-test a blown capacitor over the air—physical constraints force honest engineering early.',
    ],
    references: ['Demonstration Note: West African Embedded Systems Briefing'],
    tags: ['Hardware', 'Yaba', 'Technology', 'Energy'],
    moods: ['Scene Notebook', '5-Minute Quick Hit'],
    city: 'Yaba',
    voiceNote: {
      speaker: 'Ibrahim Danjuma',
      durationSec: 34,
      summary: 'Why the soldering iron still beats the pitch deck on Herbert Macaulay Way.',
      transcript:
        'Software founders like to pretend physics does not apply to scale. Spend an afternoon in Yaba watching an engineer stress-test an LFP battery pack at 38 degrees ambient temperature, and you see immediately why repairability is a form of intelligence.',
    },
    fieldNotes: [
      {
        id: 'fn-yaba-1',
        label: 'Bench Observation · Sabo, Yaba',
        note: 'All three firmware teams interviewed keep a dedicated box of salvaged Computer Village Mosfets specifically for emergency field prototypes.',
      },
    ],
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 6,
    isDemo: true,
    publishedAt: '2026-11-14',
  },
  {
    id: 'demo-floodlights-surulere-football',
    slug: 'floodlights-over-surulere-street-footballs-new-economy',
    title: 'Floodlights Over Surulere: Street Football’s New Economy',
    deck: 'How five-a-side turf leagues, neighborhood rivalries, and Saturday night stakes turned local pitches into Lagos’s sharpest sporting theater.',
    departmentSlug: 'the-touchline',
    franchise: 'The Feature',
    authorSlug: 'kemi-ogunleye-demo',
    authorName: 'Kemi Ogunleye (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.touchlinePitch,
    imageCredit: 'Demonstration Editorial Archive / Surulere Dusk Match',
    imageAlt: 'Evening community football match under floodlights on red earth pitch in Surulere',
    body: `At 6:45 p.m., when the generator kicks in behind the perimeter wall and four halogen towers wash the terracotta pitch in amber light, the touchline fills three rows deep. Nobody here is waiting for Premier League highlights. In Surulere, the week's sharpest tactical argument happens in real time over fifty-minute halves.

## Tactics on Compressed Turf

Modern Lagos street and cage football has evolved far past showboat nutmegs. Because spaces are tight and transitions brutal, the best neighborhood sides press in compact triangles, rotate keepers as extra ball-players, and drill one-touch wall passes with uncanny discipline. Scouts from regional clubs now stand beside snack vendors with notebooks in hand.

## Community Theater Without Velvet Ropes

What keeps these pitches magnetic is proximity. A software engineer plays left-back beside an auto electrician; a former youth international dictates tempo in midfield while teenagers record every touch for weekend clips. Football returns to what it always was at its finest: loud, unscripted civic ritual.`,
    pullQuotes: [
      'In Surulere, the week’s sharpest tactical argument happens in real time under four halogen floodlights.',
    ],
    references: ['Demonstration Note: Lagos Community Football Almanac'],
    tags: ['Football', 'Surulere', 'Sports', 'Culture'],
    moods: ['Scene Notebook', '5-Minute Quick Hit'],
    city: 'Surulere',
    voiceNote: {
      speaker: 'Kemi Ogunleye',
      durationSec: 36,
      summary: 'Saturday dusk pitchside audio note before kickoff.',
      transcript:
        'If you want to understand tactical obsession in Lagos, forget European punditry on TV. Stand beside the touchline in Surulere at 6:45 p.m. when the floodlights hum on and twenty players argue half-space triangles at full speed.',
    },
    fieldNotes: [
      {
        id: 'fn-pitch-1',
        label: 'Touchline Tallies · Weekend Bracket',
        note: 'Across 18 matches logged this season, goals inside five-a-side enclosures skewed 64% toward quick cut-backs from the corner boards.',
      },
    ],
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 5,
    isDemo: true,
    publishedAt: '2026-11-12',
  },
  {
    id: 'demo-leaving-the-group-chat',
    slug: 'notes-on-leaving-the-group-chat-without-leaving-the-city',
    title: 'Notes on Leaving the Group Chat Without Leaving the City',
    deck: 'On mute buttons, selective attention, and protecting genuine friendship from the exhaustion of constant digital commentary.',
    departmentSlug: 'the-reflection',
    franchise: 'The Reflection',
    authorSlug: 'tunde-adebayo-demo',
    authorName: 'Tunde Adebayo (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.reflectionBalcony,
    imageCredit: 'Demonstration Editorial Archive / Morning Veranda',
    imageAlt: 'Morning sunlight across a terrazzo balcony with a ceramic cup and linen notebook',
    body: `Modern urban friendship runs almost entirely on group threads that never sleep. Before 7 a.m., someone has dropped three voice notes about fuel queues, an unverified screenshot from X, two football memes, and a reminder about a friend's wedding aso-ebi deadline. To love your friends today is to live inside an endless town hall.

## The Cost of Constant Witnessing

For years I confused responsiveness with care. If you answered every thread within ten minutes, you were present; if you drifted offline for a weekend, you risked feeling strangely foreign to your own circle by Monday morning. Yet continuous chatter rarely leaves room for actual listening.

## Relearning Slow Conversation

Quietly archiving half a dozen noisy chats did not shrink my friendships—it clarified them. Instead of reacting to the same viral clip in four parallel rooms, we started calling on Sunday evenings, taking longer walks in Ikoyi, and letting silence exist without turning it into an apology. Friendship survives better when it isn't performed every hour.`,
    pullQuotes: [
      'For years I confused responsiveness with care; friendship survives better when it isn’t performed every hour.',
    ],
    references: [],
    tags: ['Relationships', 'Essays', 'Digital Life'],
    moods: ['Quiet Sunday Read', '5-Minute Quick Hit'],
    city: 'Ikoyi',
    voiceNote: {
      speaker: 'Tunde Adebayo',
      durationSec: 40,
      summary: 'A quiet Sunday reflection on muting six rooms without losing anyone who matters.',
      transcript:
        'I worried that stepping out of constant daily group threads would make me vanish from my friends’ lives. Instead, it forced us back into real phone calls, Sunday walks, and conversations that actually had an ending.',
    },
    fieldNotes: [
      {
        id: 'fn-chat-1',
        label: 'Behind the Desk · Drafting Note',
        note: 'This essay grew out of thirty days testing an unwritten rule: zero forwarded screenshots before 10 a.m.',
      },
    ],
    listeningPairing: {
      title: 'Sunday Morning Veranda Listening Note',
      curatorNote:
        'Gentle acoustic & palm-wine guitar textures meant to slow the cadence of a weekend morning read.',
      tracks: [
        {
          title: 'Early Coffee on Bourdillon',
          artist: 'Tomiwa Strings',
          duration: '03:42',
          note: 'Fingerpicked nylon guitar with soft ambient room tone.',
        },
        {
          title: 'Lagoon Mist (Unplugged)',
          artist: 'Efe & Friends',
          duration: '04:15',
          note: 'Measured brass swell for slow Sunday reading.',
        },
      ],
    },
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: false },
    readingTimeMinutes: 4,
    isDemo: true,
    publishedAt: '2026-11-10',
  },
  {
    id: 'demo-other-side-remote-work',
    slug: 'the-other-side-did-remote-tech-money-hollow-out-local-offices',
    title: 'The Other Side: Did Global Remote Work Hollow Out Local Teams?',
    deck: 'Two perspectives on dollar salaries, timezone arbitrage, and whether Nigerian talent loses institutional craft without physical studios.',
    departmentSlug: 'opinion-desk',
    franchise: 'The Other Side',
    authorSlug: 'ibrahim-danjuma-demo',
    authorName: 'Ibrahim Danjuma (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.interfaceBench,
    imageCredit: 'Demonstration Editorial Archive',
    imageAlt: 'Technical studio workspace with natural window light',
    body: `Ask ten engineering managers in Lagos about global remote hiring and you will hear two irreconcilable truths in the same breath. On one side, international remote roles lifted household wealth and proved Nigerian engineers can ship for anyone on earth. On the other, local startups struggle to retain mid-level mentors who once trained juniors beside them.

## Case A: Sovereignty Over Local Ceilings

When currency devaluation erodes local purchasing power by half in eighteen months, lecturing young builders about "staying for mission" rings hollow. Remote salaries funded family safety nets, solar setups, and angel checks that later seeded domestic ventures.

## Case B: The Apprenticeship Gap

Yet mastery is rarely absorbed from Slack threads alone. Without senior architects reviewing code at whiteboards in Yaba or Lekki, junior developers inherit isolation alongside higher entry barriers. The next chapter requires hybrid hubs that pay competitively while rebuilding shared craft.`,
    pullQuotes: [
      'Remote salaries built vital safety nets, yet apprenticeship struggles when every mentor works five time zones away.',
    ],
    references: [],
    tags: ['Work', 'Tech', 'Opinion'],
    moods: ['Sharp Argument', '5-Minute Quick Hit'],
    city: 'Abuja',
    voiceNote: {
      speaker: 'Ibrahim Danjuma',
      durationSec: 39,
      summary: 'Two truths about dollar remote salaries we stopped saying out loud.',
      transcript:
        'Whenever this argument comes up in Lagos or Abuja, people pick teams too fast. You can celebrate what global remote pay did for household sovereignty and still admit we need physical engineering studios where juniors actually learn.',
    },
    fieldNotes: [
      {
        id: 'fn-remote-1',
        label: 'Dual-Lens Framing · The Other Side',
        note: 'Twelve engineering leads across Lagos and Abuja reviewed both halves of this column prior to Issue 01 lock.',
      },
    ],
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 5,
    isDemo: true,
    publishedAt: '2026-11-08',
  },
  {
    id: 'demo-verdict-lagos-monograph-dispatch',
    slug: 'the-verdict-why-honest-negative-reviews-matter-now',
    title: 'The Verdict: Why Honest Criticism Is an Act of Cultural Respect',
    deck: 'In a scene where hype passes for solidarity, disciplined criticism helps artists, chefs, and filmmakers sharpen their craft.',
    departmentSlug: 'the-verdict',
    franchise: 'Media Reviews',
    authorSlug: 'chidinma-okoro-demo',
    authorName: 'Chidinma Okoro (Demo)',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.cultureStudio,
    imageCredit: 'Demonstration Editorial Archive',
    imageAlt: 'Recording console and vinyl library inside a studio',
    body: `Too much Nigerian cultural writing operates like unpaid public relations. Afraid of burning access or provoking fanbase pile-ons, reviewers default to vague applause—every debut EP is "sonic evolution," every glossy streaming thriller is "raising the bar."

## Criticism Is Not Cynicism

Real criticism takes the work seriously enough to examine where it falters. When a restaurant charges Victoria Island prices for tepid pepper soup, or a prestige drama abandons its third act for melodrama, naming those flaws clearly respects the audience's money and the maker's potential.

## Our Scoring Standard

At The Verdict, a 6.5 is not an insult and an 8.5 is earned line by line. We look for intention, execution, emotional honesty, and whether a work earns its place in the noise.`,
    pullQuotes: [
      'Real criticism takes the work seriously enough to examine where it falters.',
    ],
    references: [],
    tags: ['Criticism', 'Culture', 'Reviews'],
    moods: ['Sharp Argument', 'Quiet Sunday Read'],
    city: 'Lagos',
    voiceNote: {
      speaker: 'Chidinma Okoro',
      durationSec: 35,
      summary: 'Why a 6.5 review is not betrayal—and why bland applause hurts artists.',
      transcript:
        'When every album is called a classic on release Friday, criticism loses its pulse. Naming what falters is how we tell makers their craft is worth paying close attention to.',
    },
    fieldNotes: [
      {
        id: 'fn-verdict-1',
        label: 'Criticism Rubric · The Verdict Standard',
        note: 'All Verdict scores sit on a 0.0–10.0 decimal scale evaluated independently by the reviewing desk before publication.',
      },
    ],
    listeningPairing: {
      title: 'The Verdict Critical Desk Listening Room',
      curatorNote:
        'Accompanies our inaugural criticism manifesto—anchored around brass textures and unhurried harmonic transitions.',
      tracks: [
        {
          title: 'Broad Street Brass Study No. 4',
          artist: 'Seyi & The Brass Collective',
          duration: '04:28',
          note: 'Scored 8.4/10 in Issue 01 for rooftop horn dynamics.',
        },
        {
          title: 'Ferry Dusk Motif',
          artist: 'Ngozi Martins Score Ensemble',
          duration: '03:11',
          note: 'Sparse percussion cue from Rain Before the Ferry.',
        },
      ],
    },
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 4,
    isDemo: true,
    publishedAt: '2026-11-05',
  },
  {
    id: 'demo-fiction-bode-thomas',
    slug: 'the-third-generator-on-bode-thomas',
    title: 'The Third Generator on Bode Thomas',
    deck: 'Demonstration Fiction Dispatch · On a humid Surulere night when the estate inverter dies, three neighbors negotiate silence, diesel, and an unmailed envelope.',
    departmentSlug: 'the-reflection',
    franchise: 'Fiction Desk',
    authorSlug: 'chidinma-okoro-demo',
    authorName: 'Chidinma Okoro',
    authorUid: 'demo-system',
    issueNumber: 1,
    status: 'published',
    featured: false,
    heroImage: DEMO_IMAGES.reflectionBalcony,
    imageCredit: 'Nervy Noise Demonstration Fiction Archive',
    imageAlt: 'Quiet early morning balcony light looking out over Lagos rooftops',
    accessTier: 'members',
    isFiction: true,
    body: `At 11:42 p.m., just as Mrs. Adesanya finished ironing the collar of her grandson’s Monday shirt, the street went down in three distinct stages: first the voltage dipped to an amber sigh, then the estate transformer gave a single metallic cough, and finally the ceiling fan spun down to the sound of forty-eight flats exhaling at once.

Downstairs in Flat 2B, Toye did not reach for his torch immediately. He sat beside the louvered window watching the opposite compound's security lamp blink twice and surrender. In Surulere, silence never lasted more than ninety seconds; it was only the pause between one machine failing and another clearing its throat.

Sure enough, the Lister in the corner shop started up like an argument nobody wanted to referee, and then—right beneath Toye's balcony—someone rolled out the old yellow Elepaq that had been chained to the stairwell rail since February. It was the third generator on the short cul-de-sac, the one belonging to Uncle Bode, who supposedly stopped answering anyone's WhatsApp messages after the tenancy meeting in April.`,
    pullQuotes: [
      'In Surulere, silence never lasts more than ninety seconds; it is only the pause between one machine failing and another clearing its throat.',
      'Nobody argues about the rent until the fuel gauge drops below a quarter tank.',
    ],
    references: [],
    tags: ['Fiction', 'Lagos', 'Short Story'],
    moods: ['Late-Night Lagos', 'Quiet Sunday Read'],
    city: 'Surulere, Lagos',
    voiceNote: {
      speaker: 'Chidinma Okoro',
      durationSec: 42,
      summary: 'An opening note on pacing, street soundscapes, and why Nervy Noise serializes short fiction.',
      transcript:
        'Our Fiction Desk publishes contemporary Nigerian stories meant to be read slowly at night—anchored in real rooms, real acoustics, and ordinary stakes without melodrama.',
    },
    fieldNotes: [
      {
        id: 'fn-fic-1',
        label: 'Fiction Desk · Member Edition',
        note: 'Full text of Nervy Noise Fiction Desk dispatches lives behind our reader membership wall; readers get the opening three paragraphs free.',
      },
    ],
    editorChecklist: { factChecked: true, copyEdited: true, rightsCleared: true },
    readingTimeMinutes: 8,
    isDemo: true,
    publishedAt: '2026-11-19',
  },
];

export const DEMO_ARTICLE_BODIES: Record<string, string> = {
  'demo-fiction-bode-thomas': `At 11:42 p.m., just as Mrs. Adesanya finished ironing the collar of her grandson’s Monday shirt, the street went down in three distinct stages: first the voltage dipped to an amber sigh, then the estate transformer gave a single metallic cough, and finally the ceiling fan spun down to the sound of forty-eight flats exhaling at once.

Downstairs in Flat 2B, Toye did not reach for his torch immediately. He sat beside the louvered window watching the opposite compound's security lamp blink twice and surrender. In Surulere, silence never lasted more than ninety seconds; it was only the pause between one machine failing and another clearing its throat.

Sure enough, the Lister in the corner shop started up like an argument nobody wanted to referee, and then—right beneath Toye's balcony—someone rolled out the old yellow Elepaq that had been chained to the stairwell rail since February. It was the third generator on the short cul-de-sac, the one belonging to Uncle Bode, who supposedly stopped answering anyone's WhatsApp messages after the tenancy meeting in April.

## I. The Arithmetic of Ten Litres

Toye stepped onto the landing in his slippers, holding the slim brown envelope the caretaker had wedged into the meter box earlier that evening. Down in the courtyard, Uncle Bode was crouched beside the yellow frame with a half-empty plastic funnel and a torch clenched awkwardly between his chin and collarbone.

"Evening, sir," Toye said from the top step, keeping his voice low enough not to wake the babies in 1A.

Bode paused mid-pour, the sharp smell of petrol rising quickly into the still air. "Toye. Your inverter didn't hold charge again?"

"It held till ten. Then the compressor on the fridge tried to be heroic."

"Fridges have too much pride in this estate," Bode muttered, screwing the black tank cap back down until it clicked twice. He straightened slowly, pressing one palm into the small of his back. "Stay back if I pull this cord. Last month the handle snapped and nearly retired my elbow."

On the third pull, the engine caught with a rough, stuttering bark before settling into an uneven rhythm. Smoke drifted sideways across the wet hibiscus hedge. Up on the third-floor landing, a curtain parted three inches—Mrs. Adesanya inspecting whether tonight's noise was friend or foe—and then fell cleanly back into place.

## II. What Was in the Meter Box

Bode dragged two chipped plastic chairs behind the concrete water tank, out of the direct draft of the exhaust, and gestured for Toye to sit. From his flat, light spilled faintly from a single rechargeable bulb hooked to the curtain rod.

"Caretaker dropped something for you?" Bode asked without looking at the envelope in Toye's hand.

"Service charge reminder," Toye lied first, out of habit, before laying the unsealed manila packet on the low parapet between them. "Actually, it came in the estate box addressed to Flat 1B—your old lawyer from Ibadan? Caretaker thought we still shared the PO Box."

Bode stared at the faded blue ink for five full seconds. Beneath the hum of the Elepaq, the distant bass of a late-night lounge on Adeniran Ogunsanya pulsed like a second heartbeat.

"Nobody argues about the rent until the fuel gauge drops below a quarter tank," Bode said softly. He picked up the envelope, ran his thumb once along the unglued flap without opening it, and slid it into his breast pocket. "Tell the caretaker I'm paying Tuesday morning. Not because the roof stopped leaking—just because I don't want him bringing lawyers to my gate when my daughter lands from Abuja."

## III. Before Dawn

By 2:15 a.m., the corner-shop Lister had sputtered dry, leaving only Bode's yellow Elepaq chugging steadily against the dark. Toye had gone upstairs an hour earlier with an extension cord Bode tossed up from the courtyard—just enough wattage for a standing fan and a phone charger—no ceremony, no ledger.

When NEPA blinked back onto the phase at 4:07 a.m., the sudden rush of refrigerators, stabilized air conditioners, and hallway bulbs sounded like a tide coming back in. Toye walked out to the balcony to coil the orange extension cord before the morning dew soaked the plug. Down below, Bode was already awake, sitting beside the quiet yellow machine with a mug of tea and the opened Ibadan letter spread flat across his knees, reading the same paragraph twice before the street woke up.`,
};

export const DEMO_REVIEWS: Review[] = [
  {
    id: 'demo-review-echoes-on-broad-street',
    slug: 'echoes-on-broad-street-demo-album-review',
    title: 'Echoes on Broad Street (Demonstration Album Review)',
    subjectType: 'Album',
    creator: 'Seyi & The Brass Collective (Demo Artist)',
    verdictSummary:
      'A taut, brass-heavy twelve-track record that trades streaming filler for genuine Lagos nocturnal atmosphere—uneven in its middle third, unforgettable at its peak.',
    standoutLine: 'Horn arrangements that sound recorded inside a humid rooftop rehearsal.',
    score: 8.4,
    body: `Demonstration review illustrating The Verdict format. Across twelve lean tracks, this fictional ensemble balances classic highlife horn phrasing with dry analog drum programming. Where the second quarter drifts into familiar mid-tempo ballads, the closing suite restores urgency and harmonic daring.`,
    heroImage: DEMO_IMAGES.cultureStudio,
    authorSlug: 'chidinma-okoro-demo',
    authorName: 'Chidinma Okoro (Demo)',
    status: 'published',
    isDemo: true,
    publishedAt: '2026-11-17',
  },
  {
    id: 'demo-review-third-island-cinema',
    slug: 'rain-before-ferry-demo-film-review',
    title: 'Rain Before the Ferry (Demonstration Film Review)',
    subjectType: 'Film',
    creator: 'Dir. Ngozi Martins (Demo Filmmaker)',
    verdictSummary:
      'An intimate Lagos ferry-terminal drama with sharp naturalistic dialogue that outsmarts its modest budget, even when the final act rushes its emotional turn.',
    standoutLine: 'Naturalistic sound design turns commuter chaos into genuine suspense.',
    score: 7.9,
    body: `Demonstration film review showcasing Nervy Noise cultural criticism. Shot largely during rainy-season twilight around Falomo and Ebute Ero, the film trusts small glances over grand speeches.`,
    heroImage: DEMO_IMAGES.heroLagos,
    authorSlug: 'chidinma-okoro-demo',
    authorName: 'Chidinma Okoro (Demo)',
    status: 'published',
    isDemo: true,
    publishedAt: '2026-11-11',
  },
  {
    id: 'demo-review-yaba-solar-hub',
    slug: 'voltgrid-mini-inverter-demo-tech-review',
    title: 'VoltGrid Mini LFP Station (Demonstration Hardware Review)',
    subjectType: 'Tech',
    creator: 'Lagos Power Labs (Demo Hardware)',
    verdictSummary:
      'Compact, quiet, and built with swappable fuses for volatile voltage—priced aggressively enough to challenge noisy small generators.',
    standoutLine: 'Zero fan whine under desk load, and honest battery percentage telemetry.',
    score: 8.7,
    body: `Demonstration technology review for The Interface & The Verdict. Tested across simulated brownout cycles, the unit stands out for serviceable ports and clear thermal management.`,
    heroImage: DEMO_IMAGES.interfaceBench,
    authorSlug: 'ibrahim-danjuma-demo',
    authorName: 'Ibrahim Danjuma (Demo)',
    status: 'published',
    isDemo: true,
    publishedAt: '2026-11-06',
  },
];

export const DEMO_RANKINGS: Ranking[] = [
  {
    id: 'demo-ranking-lagos-spaces',
    slug: 'five-urban-spaces-defining-lagos-conversation-demo',
    title: 'Five Urban Spaces Shaping Independent Culture Right Now',
    deck: 'Demonstration cultural index mapping the small rooms, bookshops, and night pitches where new ideas travel first.',
    departmentSlug: 'culture-club',
    entries: [
      {
        rank: 1,
        title: 'Independent Vinyl & Listening Rooms (Surulere)',
        subtitle: 'Culture · Sound',
        note: 'Intimate forty-seat rooms replacing VIP bottle tables with attentive listening.',
        movement: 'new',
      },
      {
        rank: 2,
        title: 'Yaba Embedded Hardware Garages',
        subtitle: 'Tech · Making',
        note: 'Where repair technicians and firmware engineers collaborate on local energy tools.',
        movement: 'up',
      },
      {
        rank: 3,
        title: 'Floodlit Five-a-Side Turf Leagues',
        subtitle: 'Sports · Community',
        note: 'High-tempo neighborhood football drawing crowds larger than formal stadium fixtures.',
        movement: 'steady',
      },
      {
        rank: 4,
        title: 'Small-Press Reading Salons (Ikoyi / Victoria Island)',
        subtitle: 'Books · Ideas',
        note: 'Weekend essay circles keeping long-form Nigerian non-fiction tactile.',
        movement: 'up',
      },
      {
        rank: 5,
        title: 'Late-Night Suya & Tea Corners',
        subtitle: 'Society · Civic Commons',
        note: 'Still the most democratic public forum in the city after 10 p.m.',
        movement: 'steady',
      },
    ],
    status: 'published',
    isDemo: true,
    publishedAt: '2026-11-15',
  },
  {
    id: 'demo-ranking-lagos-archive-prev',
    slug: 'five-albums-that-wired-west-african-nightlife-demo',
    title: 'Five Records That Rewired West African Late-Night Rooms',
    deck: 'Previous edition index tracing five small-room records from Accra, Lagos, and London that reshaped how nocturnal sets are sequenced.',
    departmentSlug: 'culture-club',
    entries: [
      {
        rank: 1,
        title: 'Yaba Tape Sessions Vol. II',
        subtitle: 'Percussion · Dub',
        note: 'Lo-fi cassette bounce that moved from mainland studio speakers into coastal rooftop rotations.',
        movement: 'steady',
      },
      {
        rank: 2,
        title: 'Accra Highlife Electric (Reissue)',
        subtitle: 'Archive · Guitar',
        note: 'Proof that clean horn phrasing still outperforms heavy sub-bass at 1 a.m.',
        movement: 'up',
      },
      {
        rank: 3,
        title: 'Surulere Rainy Season Edit Pack',
        subtitle: 'Club · Breaks',
        note: 'Three-track white label distributed strictly on flash drives to neighborhood selectors.',
        movement: 'new',
      },
      {
        rank: 4,
        title: 'Third Mainland Transit Tapes',
        subtitle: 'Ambient · Spoken',
        note: 'Field recordings layered with electric piano for the late ferry ride home.',
        movement: 'down',
      },
    ],
    status: 'published',
    isDemo: true,
    publishedAt: '2026-11-01',
  },
];

export const DEMO_DILEMMAS: Dilemma[] = [
  {
    id: 'demo-dilemma-01',
    title: 'My closest friend only calls when he needs an urgent transfer—should I address it directly?',
    question:
      'Demonstration Reader Dilemma: For two years, a childhood friend I genuinely love has stopped returning casual calls or showing up to birthdays. Every conversation now starts with "My guy, how far" followed by a soft loan request that never gets repaid. I do not want to be petty, and I know times are hard, but I feel like an ATM rather than a friend. How do I draw the line without ending a fifteen-year bond?',
    submittedByLabel: 'Anonymous · Ikeja (Demo)',
    editorialReply:
      'Hard times expose the unspoken terms of friendship, and avoiding the conversation only turns quiet resentment into permanent distance. Separate affection from availability: the next time he reaches out, say plainly that your budget is locked down right now, then invite him to meet with zero financial stakes. A real friendship survives a "no" and still shows up to talk; a purely transactional habit will reveal itself immediately.',
    status: 'published',
    allowReplies: true,
    isDemo: true,
    publishedAt: '2026-11-15',
  },
];

export const DEMO_DILEMMA_REPLIES: DilemmaReply[] = [
  {
    id: 'demo-reply-1',
    dilemmaId: 'demo-dilemma-01',
    authorLabel: 'Chika · Abuja (Demo Reply)',
    body: 'Say "I cannot do transfers right now, but let’s catch up this weekend." Watch whether he still wants the catch-up. That answers everything without a dramatic speech.',
    status: 'approved',
  },
  {
    id: 'demo-reply-2',
    dilemmaId: 'demo-dilemma-01',
    authorLabel: 'Femi · Surulere (Demo Reply)',
    body: 'Sometimes shame keeps broke friends away from birthdays because they assume attendance costs money. Invite him somewhere free and be honest about boundaries.',
    status: 'approved',
  },
];

export const DEMO_POLLS: Poll[] = [
  {
    id: 'demo-poll-01',
    question: 'What ruins a Nigerian city weekend faster than anything else?',
    departmentSlug: 'opinion-desk',
    options: [
      { id: 'opt-traffic', label: 'Unannounced bridge gridlock', votes: 0 },
      { id: 'opt-power', label: 'Saturday power + inverter failure', votes: 0 },
      { id: 'opt-menu', label: 'Overpriced mid brunch spots', votes: 0 },
      { id: 'opt-chat', label: 'Endless group chat debates', votes: 0 },
    ],
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-poll-00-archive',
    question: 'Previous Poll: Where do the sharpest city conversations actually happen after dark?',
    departmentSlug: 'opinion-desk',
    options: [
      { id: 'opt-suya', label: 'Late-night suya & tea corners', votes: 148 },
      { id: 'opt-pitch', label: 'Floodlit 5-a-side sidelines', votes: 96 },
      { id: 'opt-vinyl', label: 'Forty-seat listening rooms', votes: 84 },
      { id: 'opt-ferry', label: 'Bridge commuter buses', votes: 52 },
    ],
    status: 'closed',
    isDemo: true,
  },
];

export const DEFAULT_SETTINGS: PublicationSettings = {
  announcementText:
    'DEMONSTRATION EDITION · Issue 01: Welcome to Nervy Noise is open to read online and download as PDF.',
  announcementLink: '/issues/1',
  announcementActive: true,
  whatsappChannelUrl: 'https://whatsapp.com/channel/',
  instagramUrl: 'https://instagram.com/',
  tiktokUrl: 'https://tiktok.com/',
  xUrl: 'https://x.com/',
  contactEmail: 'editorial@nervynoise.example',
  newsletterProvider: 'Built-in Firestore Queue + Optional Webhook',
};

export const DEMO_MAILROOM_LETTERS: MailroomLetter[] = [
  {
    id: 'demo-letter-patience-economy',
    authorLabel: 'Seyi Oladimeji',
    location: 'Anthony Village, Lagos',
    anonymous: false,
    category: 'Essay Response',
    referencedStorySlug: 'the-myth-of-the-patience-economy-in-lagos',
    referencedStoryTitle: 'The Myth of the Patience Economy in Lagos',
    subject: 'Resilience is what we call exhaustion once it becomes profitable',
    body: 'Tunde Adebayo’s point about dual SIM cards and backup inverters hit closer than most economic reports. In my office in Ikeja, our unofficial onboarding ritual is teaching new hires which bridge ramp stalls after 4:30 p.m. Nobody calls that inefficiency—we call it "knowing Lagos." Naming it as a tax on imagination is overdue.',
    editorialReply:
      'Thank you, Seyi. That distinction between local savvy and structural friction is exactly why The Opinion Desk wanted to retire the word "resilience" for the season.',
    publishedAt: '2026-11-19',
    isDemo: true,
  },
  {
    id: 'demo-letter-bedroom-studios',
    authorLabel: 'Damilola F.',
    location: 'Surulere / London',
    anonymous: false,
    category: 'City Dispatch',
    referencedStorySlug: 'inside-the-bedroom-studios-redrawing-afrobeats',
    referencedStoryTitle: 'Inside the Bedroom Studios Redrawing Afrobeats',
    subject: 'Don’t overlook the rehearsal rooms in Festac and Agege',
    body: 'Loved the Surulere and Gbagada reporting. Worth adding that two of the sharpest percussion programmers I know still cut live congas out of converted boys-quarters in Festac Town every Thursday night before uploading stems to collaborators in Peckham. The bedroom studio map goes much wider than the mainland core.',
    publishedAt: '2026-11-17',
    isDemo: true,
  },
  {
    id: 'demo-letter-surulere-pitch',
    authorLabel: 'Anonymous Reader',
    location: 'Abuja',
    anonymous: true,
    category: 'Correction / Context',
    referencedStorySlug: 'floodlights-over-surulere-street-footballs-new-economy',
    referencedStoryTitle: 'Floodlights Over Surulere: Street Football’s New Economy',
    subject: 'Wuse Zone 5 cage nights deserve a Touchline notebook too',
    body: 'Your Touchline piece captured why 7 p.m. turf football feels sharper than most stadium broadcasts right now. In Abuja, the same tactical seriousness has taken over floodlit 5-a-side courts around Wuse and Gwarinpa—especially the Friday night civil-servant vs. tech-founder brackets.',
    editorialReply:
      'Noted on the Abuja corridor—The Touchline has a correspondent scouting Wuse floodlight fixtures for a follow-up Local Files dispatch.',
    publishedAt: '2026-11-15',
    isDemo: true,
  },
];

