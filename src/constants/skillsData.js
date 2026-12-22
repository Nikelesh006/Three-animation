/**
 * Headline for the Skills section hero layout - MS Dhoni Tribute Trophy Cabinet
 */
export const HEADLINE = "The Trophy Cabinet of India's Greatest Captain. Walk through the World Cups, IPL crowns, and the immortal legacy of MS Dhoni.";

/**
 * SKILL_CATEGORIES configuration for the 3D Loft Gallery and 2D List fallback
 * Dedicated to MS Dhoni's ICC Trophies, IPL Championships, and Career Milestones.
 *
 * Ground Floor (Y = 0, panels centered at Y = 1.75m):
 * - 2011 ICC World Cup: West wall (X = -10.42, Y = 1.75, Z = 1.5)
 * - 5× IPL Championships: South wall (X = -1.0, Y = 1.75, Z = 6.92)
 * - 2007 ICC T20 World Cup: West wall back under mezzanine (X = -10.42, Y = 1.75, Z = -4.75)
 *
 * Upper Floor / Mezzanine (Y = 3.0, panels centered at Y = 4.75m):
 * - 2013 ICC Champions Trophy: Back North wall left (X = -5.5, Y = 4.75, Z = -6.92)
 * - Captain Cool Legacy: Back North wall center (X = 0.0, Y = 4.75, Z = -6.92)
 * - Career Records & Stats: Back North wall right (X = 5.5, Y = 4.75, Z = -6.92)
 */
export const SKILL_CATEGORIES = [
  {
    id: 'worldcup2011',
    title: '2011 World Cup',
    description: 'The historic World Cup triumph ending a 28-year wait. Sealed with Dhoni\'s immortal six at Wankhede.',
    color: '#3b82f6',
    image: '/ms_dhoni.jpg',
    wall: 'west',
    floor: 0,
    position: [-10.42, 1.75, 1.5],
    rotation: [0, Math.PI / 2, 0],
    inspectCam: [-7.62, 1.75, 1.5],
    inspectTarget: [-10.42, 1.75, 1.5],
    tags: ['ICC World Cup', '91* in Final', 'Wankhede', 'April 2, 2011', 'Jersey #7'],
    highlights: [
      { label: 'Final Knock', value: '91* (79 balls, 8x4, 2x6)' },
      { label: 'Winning Shot', value: 'Iconic 91m six over long-on' },
      { label: 'Venue & Date', value: 'Wankhede Stadium · 2 Apr 2011' },
      { label: 'Historic Milestone', value: '1st host nation to win the World Cup' },
      { label: 'Award', value: 'Player of the Match in the Final' }
    ]
  },
  {
    id: 'iplchampions',
    title: '5× IPL Titles',
    description: 'The Chennai Super Kings dynasty: 5 IPL titles and 2 Champions League T20 crowns under Thala.',
    color: '#eab308',
    image: '/ms_dhoni_2011.jpg',
    wall: 'south',
    floor: 0,
    position: [-1.0, 1.75, 6.92],
    rotation: [0, Math.PI, 0],
    inspectCam: [-1.0, 1.75, 4.12],
    inspectTarget: [-1.0, 1.75, 6.92],
    tags: ['5× IPL Titles', 'CSK Dynasty', '2010, 2011, 2018', '2021, 2023', 'Thala Dhoni'],
    highlights: [
      { label: 'IPL Trophies', value: '2010, 2011, 2018, 2021, 2023' },
      { label: 'Champions League', value: '2010, 2014 Winners' },
      { label: 'Finals Reached', value: '10 IPL Finals (All-time Record)' },
      { label: 'Captaincy Record', value: 'Most matches as IPL captain (226)' },
      { label: 'Win Percentage', value: '59.37% (Highest among long-term captains)' }
    ]
  },
  {
    id: 't20worldcup',
    title: '2007 T20 World Cup',
    description: 'The birth of Captain Cool: Leading a fearless young India to the inaugural ICC World Twenty20 crown.',
    color: '#06b6d4',
    image: '/ms_dhoni_batting.jpg',
    wall: 'west-back',
    floor: 0,
    position: [-10.42, 1.75, -4.75],
    rotation: [0, Math.PI / 2, 0],
    inspectCam: [-7.62, 1.75, -4.75],
    inspectTarget: [-10.42, 1.75, -4.75],
    tags: ['Inaugural T20 WC', 'Johannesburg', 'Joginder Over', 'India vs Pak', 'Young Champions'],
    highlights: [
      { label: 'Final Thriller', value: 'Won by 5 runs vs Pakistan' },
      { label: 'Masterstroke', value: 'Entrusting final over to Joginder Sharma' },
      { label: 'Tournament Path', value: 'Defeated Australia, South Africa, England' },
      { label: 'Historical Impact', value: 'Triggered the modern global T20 revolution' }
    ]
  },
  {
    id: 'championstrophy',
    title: '2013 Champions Trophy',
    description: 'The Triple Crown completed: Dhoni becomes the only captain in cricket history to win all three ICC limited-overs trophies.',
    color: '#10b981',
    image: '/ms_dhoni.jpg',
    wall: 'mezzanine-back-left',
    floor: 1,
    position: [-5.5, 4.75, -6.92],
    rotation: [0, 0, 0],
    inspectCam: [-5.5, 4.75, -4.12],
    inspectTarget: [-5.5, 4.75, -6.92],
    tags: ['ICC Champions Trophy', 'Edgbaston', 'Triple Crown', 'Undefeated', 'Golden Era'],
    highlights: [
      { label: 'Final Result', value: 'Beat England by 5 runs at Edgbaston' },
      { label: 'Tactical Turnaround', value: 'Ishant Sharma 18th over masterclass' },
      { label: 'Tournament Status', value: 'Undefeated champions throughout' },
      { label: 'Triple Crown', value: 'Only captain with T20 WC, ODI WC & Champions Trophy' }
    ]
  },
  {
    id: 'captaincool',
    title: 'Captain Cool',
    description: 'Legendary leadership under pressure, lightning stumping reflexes, and the calmest mind in world sports.',
    color: '#f97316',
    image: '/ms_dhoni.jpg',
    wall: 'mezzanine-back-center',
    floor: 1,
    position: [0.0, 4.75, -6.92],
    rotation: [0, 0, 0],
    inspectCam: [0.0, 4.75, -4.12],
    inspectTarget: [0.0, 4.75, -6.92],
    tags: ['Master Tactician', '332 Matches as Captain', 'Calm Mind', 'DRS Expert', 'Greatest Finisher'],
    highlights: [
      { label: 'Matches as Captain', value: '332 (Most in cricket history)' },
      { label: 'ICC Trophies', value: '3 Major ICC Trophies (Record)' },
      { label: 'Test Mace', value: 'Took India to ICC Test #1 (2009)' },
      { label: 'ODI Win Rate', value: '110 Wins (59.5% win rate)' }
    ]
  },
  {
    id: 'careerstats',
    title: 'Career Records',
    description: 'Unmatched international milestones: 17,266 runs, 829 dismissals, and world records that stand unmatched.',
    color: '#ec4899',
    image: '/ms_dhoni_batting.jpg',
    wall: 'mezzanine-back-right',
    floor: 1,
    position: [5.5, 4.75, -6.92],
    rotation: [0, 0, 0],
    inspectCam: [5.5, 4.75, -4.12],
    inspectTarget: [5.5, 4.75, -6.92],
    tags: ['17,266 Runs', '829 Dismissals', '195 Stumpings', '0.08s Speed', '84 Not Outs'],
    highlights: [
      { label: 'International Runs', value: '17,266 runs (Avg 50.57 in ODIs)' },
      { label: 'Stumpings Record', value: '195 stumpings (World record)' },
      { label: 'Stumping Reflexes', value: '0.08 seconds (Faster than human eye blink)' },
      { label: 'Finishing Record', value: '84 times not out in ODIs' }
    ]
  }
];
