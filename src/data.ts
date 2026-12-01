export interface Tag {
  k: string
  v: string
}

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
  /** A handful of key figures shown under the writeup. */
  figures: Tag[]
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
  facts: [
    { k: 'Program', v: 'B.S. National Security, Vanderbilt' },
    { k: 'Minors', v: 'Data Science, Economics' },
    { k: 'Upcoming', v: 'CrowdStrike, Intelligence Launch Intern, Summer 2027' },
    { k: 'Focus', v: 'Threat research, geopolitics, cyber and financial crime' },
    { k: 'Based', v: 'Nashville, TN / Port Washington, NY' },
    { k: 'Interests', v: 'Distance running, golf, hip-hop, trading' },
  ],
}

/**
 * Sections that open to a list of entries.
 * Upcoming: roles already lined up.
 * Investigations: tracing and detection work on real incidents and data.
 * Research: written analysis and open-source research.
 * Organizations: roles in clubs and societies (memberships are listed below).
 */
export const sections: Section[] = [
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
        writeup: ['I accepted the offer in November 2026 and start in Summer 2027.'],
        figures: [
          { k: 'Accepted', v: 'Nov 2026' },
          { k: 'Start', v: 'Summer 2027' },
        ],
      },
      {
        id: 'rocca',
        org: 'Research on Conflict and Collective Action (ROCCA) Lab',
        role: 'Researcher, Vanderbilt University',
        place: 'Nashville, TN',
        dates: 'Spring 2027',
        bullets: ['Accepted to the ROCCA Lab’s Spring 2027 research cohort'],
        writeup: [
          'Vanderbilt’s Research on Conflict and Collective Action Lab. I was accepted in November 2026 and start with the Spring 2027 cohort.',
        ],
        figures: [
          { k: 'Accepted', v: 'Nov 2026' },
          { k: 'Cohort', v: 'Spring 2027' },
        ],
      },
    ],
  },
  {
    id: 'investigations',
    label: 'Investigations',
    entries: [
      {
        id: 'solv',
        org: 'Solv Protocol Exploit Post-Mortem',
        role: 'Independent investigation',
        place: 'Remote',
        dates: 'Jul 2026 to Aug 2026',
        bullets: [
          'Reconstructed the $2.7M SolvBTC exploit, pinpointing the vulnerable contract and a 32-minute detection window',
          'Traced ~1,211 ETH across 8 wallets into Tornado Cash via MetaSleuth after RAILGUN’s screening rejected deposits',
          'Flagged 37+ address-poisoning lookalike addresses and 120+ spoofed transactions as a labeled indicator set',
          'Wrote a 21-page report for non-technical readers, closing with off-chain attribution leads (bridges, RPC accounts)',
        ],
        writeup: [
          'On 5 March 2026, an attacker hit a double-mint bug in Solv’s BitcoinReserveOffering contract. One deposit paid out twice, once when the NFT transfer triggered onERC721Received() and again when mint() finished. The attacker looped it 22 times in a single transaction and turned 135 BRO into about 567 million. Around 165 million of that became 38.0474 SolvBTC, then roughly 1,211 ETH. That was about $2.7M.',
          'The attacker rehearsed on 28 February and did a 1 BRO dry run on 1 March. On the day, a first deployment failed with “looper call failed.” The live exploit went out 32 minutes later.',
          'Within 35 minutes, the exploit wallet split the ETH between two laundering wallets. They shielded 1,210.99 ETH into RAILGUN. RAILGUN’s screening flagged it, so the attacker pulled it back out. Next came a 0.2 ETH test run into Tornado Cash. Once that cleared, 1,204.5 ETH went in across 57 deposits from four wallets. The funds reconcile to within 1 ETH, and those four wallets haven’t moved since 5 March.',
          'The attacker’s own wallets got targeted too. Address-poisoning bots send dust from vanity addresses that copy the first and last characters of a real counterparty, hoping someone copies the wrong one later. I found more than 120 of these transactions from at least 37 lookalike addresses and listed them separately so nobody mistakes them for attacker wallets.',
          'I wrote it up in 21 pages so someone without a crypto background can follow it. My trace goes as far as the Tornado Cash deposits. The report ends with the leads that go further. A hub wallet funded both laundering wallets, paid for an Ankr RPC account, and used two cross-chain bridges to send funds to its own addresses on Gnosis Chain and Mantle. Each of those is a company with records of who used it.',
        ],
        figures: [
          { k: 'Loss', v: '$2.7M' },
          { k: 'ETH traced', v: '~1,211' },
          { k: 'Tornado Cash deposits', v: '57' },
          { k: 'Lookalike addresses', v: '37+' },
          { k: 'Report', v: '21 pages' },
        ],
      },
      {
        id: 'fraud',
        org: 'Credit Card Fraud Detection',
        role: 'Independent analysis',
        place: 'Remote',
        dates: 'Jan 2026 to Feb 2026',
        bullets: [
          'Analyzed PCA-transformed features on 284,807 card transactions in SQL and Power BI, isolating 2 fraud indicators',
          'Tuned detection thresholds into a monitoring framework flagging ~250 likely fraudulent transactions',
        ],
        writeup: [
          '284,807 card transactions. The features were already PCA-transformed, so none of them had readable names. I used SQL and Power BI to find which ones actually separated fraud from normal activity. Two did.',
          'I set detection thresholds on those two indicators and built a monitoring framework around them. It flags about 250 transactions as likely fraud.',
        ],
        figures: [
          { k: 'Transactions', v: '284,807' },
          { k: 'Indicators', v: '2' },
          { k: 'Flagged', v: '~250' },
          { k: 'Tools', v: 'SQL, Power BI' },
        ],
      },
    ],
  },
  {
    id: 'research',
    label: 'Research',
    entries: [
      {
        id: 'drones',
        org: 'Chinese Drone Supply Chains',
        role: 'Research and Engineering Team, Vanderbilt National Defense Society',
        place: 'Nashville, TN',
        dates: 'Oct 2026 to Present',
        bullets: [
          'Map Chinese drone components and supply chains via OSINT on foreign-language product listings and vendor sites',
          'Identify the companies and individuals behind key components to support future reverse-engineering efforts',
        ],
        writeup: [
          'I map the parts inside Chinese-made drones and where they come from, mostly by reading product listings and vendor sites in the original language.',
          'The goal is names. I trace key components back to the companies and people who make them, so the team has something to work from when it starts reverse-engineering.',
          'It keeps raising the same policy question. How much do export controls, sourcing rules, and procurement limit what the United States can build?',
        ],
        figures: [
          { k: 'Method', v: 'OSINT' },
          { k: 'Sources', v: 'Foreign-language listings' },
          { k: 'Output', v: 'Companies, individuals' },
        ],
      },
      {
        id: 'tracing',
        org: 'Following the Money: Chainalysis vs. TRM Labs',
        role: 'Cohort research report, Vanderbilt Blockchain',
        place: 'Nashville, TN',
        dates: 'Nov 2026',
        bullets: [
          'Compared the two largest crypto-tracing firms on label quality, court record, and how fast a label turns into a freeze',
          'Covered ICE’s $94.7M no-bid contract to TRM Labs and Chainalysis’s lawsuit over it',
          'Proposed an open attribution benchmark and an appeals process for frozen funds',
        ],
        writeup: [
          'Chainalysis and TRM Labs are the two biggest names in crypto tracing. Both sell attribution, a best guess at who is behind an address.',
          'My take. Chainalysis has the deeper data and the longer court record. TRM is winning on speed because it’s plugged into the exchanges and stablecoin issuers that can freeze money. That speed is why ICE gave it a $94.7M no-bid contract, which Chainalysis sued over.',
          'The bigger problem for both is that nobody outside can audit their labels. An open attribution benchmark, or an appeals layer for frozen funds, would fix part of that.',
        ],
        figures: [
          { k: 'ICE contract', v: '$94.7M' },
          { k: 'Firms', v: 'Chainalysis, TRM Labs' },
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
          'The question was simple. Why did Hong Kong’s democracy collapse under Beijing’s pressure while Taiwan’s held? I worked through more than 30 sources, from Journal of Democracy work on the National Security Law to Taiwanese survey data and Recorded Future’s Insikt Group report on Chinese cyber activity.',
          'Over the academic year I wrote about 65 pages on how Beijing works on public sentiment, economic integration, and foreign policy. In Hong Kong, the National Security Law left the courts, newspapers, and elections standing and changed what they could do. Its vagueness was the point. People censor themselves when they can’t tell where the line is.',
          'The 17-page final paper argues that democracies survive this kind of pressure on institutional depth. Hong Kong had mass protest and international sympathy. Taiwan had courts, elections, and civil society that could turn public fear into votes and policy.',
          'The framework has three parts. Legal institutions independent enough to keep security law out of normal politics. Civil society that outlasts street protest. Information defenses that don’t copy authoritarian censorship. I presented it to more than 80 people at Binghamton’s Research Days.',
        ],
        figures: [
          { k: 'Sources', v: '30+' },
          { k: 'Analysis', v: '~65 pages' },
          { k: 'Final paper', v: '17 pages' },
          { k: 'Audience', v: '80+' },
        ],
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
          'As Director of External Relations, I build relationships with defense and national security leaders. I run our speaker events from first outreach through scheduling, logistics, and communications.',
          'I also sit on the society’s research and engineering team. That work is under Research.',
        ],
        figures: [{ k: 'Role', v: 'Director of External Relations' }],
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
          'Three months on how blockchains work at the protocol level. Mechanics, smart contracts, decentralized protocols, and the systems built on them. Each cohort member produces technical research reports applying it. Mine is under Research.',
          'I also present market analyses that feed the club’s decisions on its $150K crypto fund.',
        ],
        figures: [
          { k: 'Cohort', v: '3 months' },
          { k: 'Fund', v: '$150K' },
        ],
      },
    ],
  },
]

/** Clubs and societies without a separate role write-up. */
export const memberships = [
  { org: 'PAE (National Security Society)', school: 'Vanderbilt' },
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
    program: 'Business Administration (previous institution)',
    place: 'Binghamton, NY',
    dates: 'Aug 2025 to May 2026',
    rows: [
      { k: 'GPA', v: '3.96 / 4.00' },
      { k: 'Coursework', v: 'Database Fundamentals, The New Authoritarianism, Introduction to Financial Accounting' },
    ],
  },
]

export const honors = ['Dean’s List (2x)', 'AP Scholar With Distinction', 'National Merit Scholar Commended', 'AATI NIE Bronze (2x)']

/** Skills, grouped by what they're used for. */
export const toolkit = [
  { k: 'Threat intelligence', v: 'OSINT, MITRE ATT&CK, IOC extraction, SPF/DKIM/DMARC analysis, blockchain forensics' },
  { k: 'Investigation tools', v: 'MetaSleuth, Arkham, urlscan.io, VirusTotal' },
  { k: 'Data and analysis', v: 'Python, SQL, PostgreSQL, Power BI, Excel, QGIS' },
  { k: 'Research and writing', v: 'Academic writing, geopolitical risk, policy analysis' },
  { k: 'AI tooling', v: 'Claude, LM Studio, Grok Build. Agentic tooling, automation, modified open-weight models' },
]
