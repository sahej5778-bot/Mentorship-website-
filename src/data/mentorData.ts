/**
 * Single centralized, easily editable data file for the "About the Mentor" section.
 * Only verified, factual academic and mentorship details are listed here.
 * Do not add unverified ranks, AIRs, years, awards, or fabricated testimonials.
 */

export interface MentorAchievement {
  id: string;
  figure: string;
  label: string;
  description: string;
}

export interface AcademicMilestone {
  id: string;
  step: string;
  title: string;
  detail: string;
}

export interface PhilosophyPrinciple {
  number: string;
  title: string;
  description: string;
}

export const MENTOR_PROFILE = {
  sectionLabel: 'About the Mentor',
  headline: 'Meet Your Mentor — Sahej Chhabra',
  supportingHeadline:
    'From preparing for NEET myself to helping other aspirants improve, I understand the journey, the pressure, and the importance of the right strategy.',
  name: 'Sahej Chhabra',
  position: 'First-Year MBBS Student',
  college: 'R.N.T. Medical College, Udaipur, Rajasthan',
  /** Original mentor portrait photograph */
  defaultPhotoUrl: '/assets/aistudio/IMG-20261106-WA0024_ec656e09.jpg' as string | null,
  introductionParagraphs: [
    "Hi, I'm Sahej Chhabra, a first-year MBBS student at R.N.T. Medical College, Udaipur.",
    'Having experienced the NEET preparation journey firsthand, I understand the challenges students face — managing multiple subjects, staying consistent, analyzing mock tests, handling pressure, and figuring out what actually works.',
    'My academic journey includes scoring 680 in NEET, 616 in Re-NEET, securing 96.2% in Class 12 boards as a school topper, and achieving 98 percentile in both Physics and Chemistry in JEE Main.',
    'Through Seat Sprint, my goal is to help NEET aspirants prepare more strategically, identify their weaknesses, build consistency, and make better use of their preparation time.',
    'I believe every student needs a different strategy. My approach focuses on personalized guidance, realistic planning, accountability, and continuous improvement — rather than simply giving everyone the same timetable.',
  ],
};

export const MENTOR_ACHIEVEMENTS: MentorAchievement[] = [
  {
    id: 'neet-680',
    figure: '680',
    label: 'NEET Score',
    description: 'Scored 680 marks in NEET (3rd May examination)',
  },
  {
    id: 're-neet-616',
    figure: '616',
    label: 'Re-NEET Score',
    description: 'Scored 616 marks in Re-NEET',
  },
  {
    id: 'board-96-2',
    figure: '96.2%',
    label: 'Class 12 Boards',
    description: 'Secured 96.2% in Class 12 Board Examinations',
  },
  {
    id: 'school-topper',
    figure: 'Topper',
    label: 'Class 12 Distinction',
    description: 'School Topper in Class 12',
  },
  {
    id: 'jee-physics',
    figure: '98 %ile',
    label: 'JEE Main Physics',
    description: 'Achieved 98 percentile in Physics in JEE Main',
  },
  {
    id: 'jee-chemistry',
    figure: '98 %ile',
    label: 'JEE Main Chemistry',
    description: 'Achieved 98 percentile in Chemistry in JEE Main',
  },
];

export const ACADEMIC_TIMELINE: AcademicMilestone[] = [
  {
    id: 'boards',
    step: '01',
    title: 'Class 12 Board Examinations',
    detail: 'Secured 96.2% and finished as School Topper in Class 12.',
  },
  {
    id: 'jee-main',
    step: '02',
    title: 'JEE Main — Physics & Chemistry',
    detail: 'Achieved 98 percentile in Physics and 98 percentile in Chemistry in JEE Main.',
  },
  {
    id: 'neet-exams',
    step: '03',
    title: 'NEET & Re-NEET Examinations',
    detail:
      'Scored 680 marks in NEET (3rd May examination) and 616 marks in Re-NEET.',
  },
  {
    id: 'mbbs',
    step: '04',
    title: 'MBBS Student',
    detail: 'First-Year MBBS Student at R.N.T. Medical College, Udaipur, Rajasthan.',
  },
];

export const STUDENT_HIGHLIGHT = {
  eyebrow: 'Mentorship Experience',
  score: '706',
  testName: 'Aakash Test Series',
  heading: 'Highest Mentored Student Score',
  description:
    'I have mentored multiple NEET aspirants and helped them improve their preparation, performance, and approach toward the examination.',
  resultDetail:
    'One of my students achieved a score of 706 in the Aakash Test Series, representing the highest result among the students I have mentored so far.',
  disclaimer:
    'This represents an individual student achievement and is not a guaranteed outcome. Every aspirant progresses differently based on consistency, effort, and preparation stage.',
};

export const WHY_STARTED_SEAT_SPRINT = {
  heading: 'Why I Started Seat Sprint',
  paragraphs: [
    'During NEET preparation, hard work is rarely the missing piece — clear direction is. Most students end up following generic timetables meant for thousands of aspirants at once, without anyone helping them diagnose why their mock test scores stall or how to prioritize backlogs.',
    'I started Seat Sprint to offer the kind of honest, personal mentorship I believe genuinely helps: flexible 1:1 conversations, focused mock test reviews, and realistic plans built around an individual student rather than a mass batch.',
  ],
};

export const PHILOSOPHY_SECTION = {
  heading: 'What I Believe Makes the Difference',
  principles: [
    {
      number: '01',
      title: 'Personalized Strategy',
      description: 'Every student has different strengths, weaknesses, and preparation needs.',
    },
    {
      number: '02',
      title: 'Consistency Over Unrealistic Timetables',
      description: 'A practical and sustainable study plan is better than an impossible routine.',
    },
    {
      number: '03',
      title: 'Test Analysis Over Just Test Scores',
      description:
        'Every test should help identify mistakes, conceptual gaps, and opportunities for improvement.',
    },
    {
      number: '04',
      title: 'Accountability and Progress',
      description:
        'Students should have a clear direction and regularly evaluate whether their preparation is improving.',
    },
    {
      number: '05',
      title: 'Smart Preparation',
      description: 'Focus on understanding, revision, practice, and effective use of time.',
    },
  ] as PhilosophyPrinciple[],
};

export const MENTOR_CTA = {
  heading: 'Ready to Make Your NEET Preparation More Strategic?',
  buttonLabel: 'Explore Mentorship Plans',
  href: '#services',
};

export const MENTOR_DISCLOSURE =
  'Independent mentorship platform by Sahej Chhabra. Not an official representative or affiliate of R.N.T. Medical College or Aakash. Mentorship does not guarantee specific NEET ranks, marks, or selection.';
