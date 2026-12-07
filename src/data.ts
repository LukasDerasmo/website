export interface Entry {
  id: string
  org: string
  role: string
  place?: string
  dates: string
  /** Resume bullets. */
  bullets: string[]
  /** Full description, shown in one piece when the entry is opened. */
  writeup: string[]
}

export interface Section {
  id: string
  label: string
  entries: Entry[]
}

export const profile = {
  name: 'Lukas Derasmo',
  domain: 'lukasderasmo.com',
  summary: 'Studying how bad actors exploit digital, financial, and information systems.',
  email: 'lukas.derasmo@vanderbilt.edu',
  linkedin: 'https://www.linkedin.com/in/lukas-derasmo',
  linkedinLabel: 'linkedin.com/in/lukas-derasmo',
  /**
   * Fill these in to show the links; while empty they stay hidden, so nothing on the site links nowhere.
   * resume: the file name of a PDF you put in the public/ folder, written with a slash, e.g. '/Lukas-Derasmo-Resume.pdf'.
   * github: your full profile address, e.g. 'https://github.com/your-name'.
   */
  resume: '',
  github: '',
  /** Bio: the degree as a heading, then plain sentences. */
  degree: 'National Security at Vanderbilt',
  minors: 'Minors in Data Science and Economics',
  year: 'Class of 2029',
  about: [
    'Incoming Intelligence Launch Intern at CrowdStrike for Summer 2027.',
    'Based in Nashville, TN.',
    'When I’m not working, I’m running, playing golf, listening to hip-hop or following the markets.',
  ],
}

/**
 * Sections that open to a list of entries, in the order a recruiter should see them.
 * Projects: investigations, research and data work, newest and strongest first.
 * Upcoming: roles already lined up.
 * Organizations: roles in clubs and societies (memberships are listed below).
 */
export const sections: Section[] = [
  {
    id: 'projects',
    label: 'Projects',
    entries: [
      {
        id: 'solv',
        org: 'Solv Protocol Exploit Post-Mortem',
        role: 'Independent investigation',
        dates: 'Jul 2026 to Aug 2026',
        bullets: [
          'Reconstructed the $2.7M SolvBTC exploit, pinpointing the vulnerable contract and a 32-minute detection window',
          'Traced ~1,211 ETH across 8 wallets into Tornado Cash via MetaSleuth after RAILGUN’s screening rejected deposits',
          'Flagged 37+ address-poisoning lookalike addresses and 120+ spoofed transactions as a labeled indicator set',
          'Wrote a 21-page report for non-technical readers, closing with off-chain attribution leads (bridges, RPC accounts)',
        ],
        writeup: [
          'I reconstructed the exploit and followed the money across 8 wallets into Tornado Cash with MetaSleuth.',
          'On 5 March 2026, an attacker hit a double-mint bug in Solv’s BitcoinReserveOffering contract. One deposit paid out twice, once when the NFT transfer triggered onERC721Received() and again when mint() finished. The attacker looped it 22 times in a single transaction and turned 135 BRO into about 567 million BRO. Around 165 million of that became 38.0474 SolvBTC, then roughly 1,211 ETH. That was about $2.7M.',
          'The attacker rehearsed on 28 February and did a 1 BRO dry run on 1 March. On the day, a first deployment failed with “looper call failed.” The live exploit went out 32 minutes later, so anyone watching the failed attempt had a 32-minute detection window.',
          'Within 35 minutes, the exploit wallet split the ETH between two laundering wallets. They shielded 1,210.99 ETH into RAILGUN. RAILGUN’s screening flagged it, so the attacker pulled it back out. Next came a 0.2 ETH test run into Tornado Cash. Once that cleared, 1,204.5 ETH went in across 57 deposits from four wallets. The funds reconcile to within 1 ETH, and those four wallets haven’t moved since 5 March.',
          'The attacker’s own wallets got targeted too. Address-poisoning bots send dust from vanity addresses that copy the first and last characters of a real counterparty, hoping someone copies the wrong one later. I found more than 120 of these transactions from at least 37 lookalike addresses and listed them separately so nobody mistakes them for attacker wallets.',
          'I wrote it up in 21 pages so someone without a crypto background can follow it. My trace goes as far as the Tornado Cash deposits. The report ends with the leads that go further. A hub wallet funded both laundering wallets, paid for an Ankr RPC account, and used two cross-chain bridges to send funds to its own addresses on Gnosis Chain and Mantle. That is where an off-chain investigation would pick it up.',
        ],
      },
      {
        id: 'china',
        org: 'Institutional Resilience and Democratic Collapse in China’s Contested Territories',
        role: 'Undergraduate Researcher, Binghamton University',
        place: 'Binghamton, NY',
        dates: 'Aug 2025 to May 2026',
        bullets: [
          'Researched China-Taiwan and China-Hong Kong relations comparatively, synthesizing findings from 30+ sources',
          'Wrote ~65 pages of analysis on Beijing’s strategies in public sentiment, economic integration, and foreign policy',
          'Authored a 17-page final paper comparing institutional responses to explain divergent outcomes, presented to 80+',
        ],
        writeup: [
          'The question was simple. Why did Hong Kong’s partial democracy collapse under Beijing’s pressure while Taiwan’s held? I worked through more than 30 sources, from Journal of Democracy work on the National Security Law to Taiwanese survey data and Recorded Future’s Insikt Group report on Chinese cyber activity.',
          'Over the academic year I wrote about 65 pages on how Beijing works on public sentiment, economic integration, and foreign policy. In Hong Kong, the National Security Law left the courts and elections standing and changed what they could do. Its vagueness was the point. People censor themselves when they can’t tell where the line is.',
          'The 17-page final paper argues that democracies survive this kind of pressure on institutional depth. Hong Kong had mass protest and international sympathy. Taiwan had courts, elections, and civil society that could turn public fear into votes and policy.',
          'The framework has three parts. Legal institutions independent enough to keep security law out of normal politics. Civil society that outlasts street protest. Information defenses that don’t copy authoritarian censorship. I presented it to more than 80 people at Binghamton’s Research Days.',
        ],
      },
      {
        id: 'fraud',
        org: 'Credit Card Fraud Detection',
        role: 'Independent analysis',
        dates: 'Jan 2026 to Feb 2026',
        bullets: [
          'Analyzed PCA-transformed features on 284,807 card transactions in SQL and Power BI, isolating 2 fraud indicators',
          'Tuned detection thresholds into a monitoring framework flagging ~250 likely fraudulent transactions',
        ],
        writeup: [
          '284,807 card transactions. The features were already PCA-transformed, so none of them had readable names. I used SQL and Power BI to find which ones actually separated fraud from normal activity. Two did.',
          'I set detection thresholds on those two indicators. At those thresholds, about 250 transactions get flagged as likely fraud.',
        ],
      },
    ],
  },
  {
    id: 'upcoming',
    label: 'Upcoming',
    entries: [
      {
        id: 'crowdstrike',
        org: 'CrowdStrike',
        role: 'Intelligence Launch Intern',
        dates: 'Summer 2027',
        bullets: ['Intelligence Launch Intern for Summer 2027'],
        writeup: ['I accepted the offer in November 2026.'],
      },
      {
        id: 'rocca',
        org: 'Research on Conflict and Collective Action (ROCCA) Lab',
        role: 'Researcher, Vanderbilt University',
        place: 'Nashville, TN',
        dates: 'Spring 2027',
        bullets: ['Accepted to the ROCCA Lab’s Spring 2027 research cohort'],
        writeup: ['I was accepted in November 2026 and join the Spring 2027 cohort.'],
      },
      {
        id: 'pae',
        org: 'Pi Alpha Epsilon National Security Society',
        role: 'Operations Director',
        place: 'Nashville, TN',
        dates: 'Spring 2027',
        bullets: ['Develop PAE’s chapter curriculum and create relevant materials and resources for members'],
        writeup: ['I’ll develop the chapter’s curriculum and create the materials and resources members use.'],
      },
    ],
  },
  {
    id: 'organizations',
    label: 'Organizations',
    entries: [
      {
        id: 'nds',
        org: 'Vanderbilt National Defense Society',
        role: 'Director of External Relations',
        place: 'Nashville, TN',
        dates: 'Oct 2026 to Present',
        bullets: ['Build partnerships with defense and national security industry leaders; run speaker events and programs'],
        writeup: [
          'I handle outreach to people in defense and national security and run our speaker events from first contact through scheduling, logistics, and communications.',
        ],
      },
      {
        id: 'vb',
        org: 'Vanderbilt Blockchain',
        role: 'Cohort Member',
        place: 'Nashville, TN',
        dates: 'Aug 2026 to Present',
        bullets: [
          'Selected for a 3-month cohort studying blockchain mechanics, smart contracts, decentralized protocols, and systems',
          'Produce technical blockchain research and market analyses to inform decisions for the club’s $150K crypto fund',
        ],
        writeup: [
          'Three months on how blockchains work at the protocol level. Mechanics, smart contracts, decentralized protocols, and the systems built on them. I write technical research reports applying it.',
          'I also present market analyses that feed the club’s decisions on its $150K crypto fund.',
        ],
      },
    ],
  },

]

/** Clubs and societies without a separate role write-up. */
export const memberships = [
  { org: 'Alexander Hamilton Society', school: 'Vanderbilt' },
  { org: 'Vanderbilt Freedom Initiative', school: 'Vanderbilt' },
  { org: 'Finance Society', school: 'Binghamton' },
  { org: 'Prediction and Financial Markets Club', school: 'Binghamton' },
  { org: 'Accounting Association', school: 'Binghamton' },
]

export const education = [
  {
    school: 'Vanderbilt University',
    program: 'B.S. National Security; Minors in Data Science and Economics',
    place: 'Nashville, TN',
    dates: 'Aug 2026 to May 2029',
    rows: [{ k: 'Coursework', v: 'Introduction to GIS & Remote Sensing, International Politics, Quantitative Political Science' }],
  },
  {
    school: 'Binghamton University, State University of New York',
    program: 'Business Administration',
    place: 'Binghamton, NY',
    dates: 'Aug 2025 to May 2026',
    rows: [
      { k: 'GPA', v: '3.96 / 4.00' },
      { k: 'Coursework', v: 'Database Fundamentals, The New Authoritarianism, Introduction to Financial Accounting' },
    ],
  },
]

export const honors = ['Dean’s List (2x)', 'AP Scholar With Distinction', 'National Merit Commended Student', 'National Italian Exam Bronze (2x)']

/** Skills, grouped by what they're used for. */
export const toolkit = [
  { k: 'Threat intelligence', v: 'OSINT, MITRE ATT&CK, IOC extraction, SPF/DKIM/DMARC analysis, blockchain forensics' },
  { k: 'Investigation tools', v: 'MetaSleuth, Arkham, urlscan.io, VirusTotal' },
  { k: 'Data and analysis', v: 'Python, SQL, PostgreSQL, Power BI, Excel, QGIS' },
  { k: 'Research and writing', v: 'Academic writing, geopolitical risk, policy analysis' },
  { k: 'AI tooling', v: 'Claude, LM Studio, Grok Build. Agentic tooling and automation' },
]
