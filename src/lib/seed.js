// Sample data shown to first-time visitors. Seeded once, then everything
// lives in LocalStorage and belongs to the user (they can edit/delete/reset).
import { WEB_QUESTIONS } from './webQuestions.js';

const daysAgo = (days, hours = 0) =>
  new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();

const pad3 = (n) => String(n).padStart(3, '0');

/**
 * The 200 web development interview questions, each with its detailed
 * answer. Stable ids (q-web-001 / a-web-001 …) so the storage migration
 * can merge them into existing visitors' data exactly once, by id.
 */
export function webSeedData() {
  const questions = [];
  const answers = [];
  for (const [num, title, category, sectionTag, sectionName, answerText] of WEB_QUESTIONS) {
    // Stagger dates so the feed order is stable-ish (Q1 newest) and the
    // 200 interleave with the 8 samples instead of all sharing one time.
    const askedAt = new Date(Date.now() - num * 36 * 60000);
    const answeredAt = new Date(askedAt.getTime() + 18 * 60000);
    questions.push({
      id: `q-web-${pad3(num)}`,
      title,
      description:
        `Web Development Interview Question ${num} of 200 · ${sectionName} section. ` +
        'Read the detailed answer below, or add your own answer.',
      category,
      tags: [sectionTag, 'interview', 'web-development', `q${num}`],
      format: 'text',
      images: [],
      authorId: 'quoralite-guide',
      authorName: 'QuoraLite Guide',
      createdAt: askedAt.toISOString(),
      likes: 0,
    });
    answers.push({
      id: `a-web-${pad3(num)}`,
      questionId: `q-web-${pad3(num)}`,
      body: answerText,
      format: 'text',
      images: [],
      authorId: 'quoralite-guide',
      authorName: 'QuoraLite Guide',
      createdAt: answeredAt.toISOString(),
      likes: 0,
    });
  }
  return { questions, answers };
}

export function seedData() {
  const questions = [
    {
      id: 'q-seed-1',
      title: 'How do I start learning web development as a complete beginner?',
      description:
        'I have no coding background and want to build websites. Should I start with HTML and CSS, or jump straight into JavaScript and React? What order actually works, and how long does it realistically take before I can build something on my own?',
      category: 'Programming',
      tags: ['web-development', 'beginner', 'html', 'javascript'],
      format: 'text',
      images: [],
      authorId: 'seed-ananya',
      authorName: 'Ananya Sharma',
      createdAt: daysAgo(2, 3),
      likes: 42,
    },
    {
      id: 'q-seed-2',
      title: 'What is the difference between SQL and NoSQL databases?',
      description:
        'I keep hearing both terms in data analyst job descriptions. When would a company choose MySQL or PostgreSQL over MongoDB, and which one should a beginner learn first?',
      category: 'Technology',
      tags: ['sql', 'database', 'mongodb'],
      format: 'text',
      images: [],
      authorId: 'seed-rohit',
      authorName: 'Rohit Verma',
      createdAt: daysAgo(4, 6),
      likes: 35,
    },
    {
      id: 'q-seed-3',
      title: 'How can I improve my English speaking for job interviews?',
      description:
        'I understand English well when reading, but I freeze while speaking in interviews. What daily practice routine actually helps within 2–3 months? Any free resources you personally used?',
      category: 'Career & Jobs',
      tags: ['english', 'interview', 'communication'],
      format: 'text',
      images: [],
      authorId: 'seed-priya',
      authorName: 'Priya Nair',
      createdAt: daysAgo(1, 5),
      likes: 58,
    },
    {
      id: 'q-seed-4',
      title: 'Why is the sky blue, explained simply?',
      description:
        'My 10-year-old asked me this and I realised I could not explain it properly. What is the simple, correct explanation I can give a child?',
      category: 'Science',
      tags: ['physics', 'light', 'curiosity'],
      format: 'text',
      images: [],
      authorId: 'seed-arjun',
      authorName: 'Arjun Mehta',
      createdAt: daysAgo(6, 2),
      likes: 27,
    },
    {
      id: 'q-seed-5',
      title: 'What are the best free resources to learn Excel for data analysis?',
      description:
        'I want to learn pivot tables, VLOOKUP/XLOOKUP, and basic dashboards for a data analyst role. Which free courses or YouTube channels are genuinely good, and what should I practise first?',
      category: 'Education',
      tags: ['excel', 'data-analysis', 'free-courses'],
      format: 'text',
      images: [],
      authorId: 'seed-sneha',
      authorName: 'Sneha Kulkarni',
      createdAt: daysAgo(3, 8),
      likes: 31,
    },
    {
      id: 'q-seed-6',
      title: 'Is it better to start a small business or keep a salaried job in India?',
      description:
        'I have 5 years of work experience and some savings. People around me say business is risky, but I feel stuck in my job. How should I honestly compare the two paths before deciding?',
      category: 'Business',
      tags: ['startup', 'career', 'india'],
      format: 'text',
      images: [],
      authorId: 'seed-vikram',
      authorName: 'Vikram Singh',
      createdAt: daysAgo(8, 4),
      likes: 19,
    },
    {
      id: 'q-seed-7',
      title: 'What is a realistic beginner workout routine with no gym equipment?',
      description:
        'I work at a desk all day and have never exercised regularly. What 30-minute home routine can I follow 4–5 days a week without buying equipment, and how do I avoid injury in the first month?',
      category: 'Health & Fitness',
      tags: ['fitness', 'home-workout', 'beginner'],
      format: 'text',
      images: [],
      authorId: 'seed-kavita',
      authorName: 'Kavita Rao',
      createdAt: daysAgo(5, 1),
      likes: 44,
    },
    {
      id: 'q-seed-8',
      title: 'Which is the largest desert in the world — Sahara or Antarctica?',
      description:
        'Most people say Sahara, but I read somewhere that Antarctica is technically the largest desert. Who is right, and what exactly makes something a desert?',
      category: 'General Knowledge',
      tags: ['geography', 'facts'],
      format: 'text',
      images: [],
      authorId: 'seed-imran',
      authorName: 'Imran Khan',
      createdAt: daysAgo(9, 7),
      likes: 16,
    },
  ];

  const answers = [
    {
      id: 'a-seed-1',
      questionId: 'q-seed-1',
      body: 'Start in this order: HTML first (1–2 weeks), then CSS (2–3 weeks), then JavaScript properly (6–8 weeks), and only then React. The biggest beginner mistake is jumping to React before JavaScript feels comfortable — every React concept (props, state, hooks) is just JavaScript underneath.\n\nBuild one tiny project after each stage: a personal page after HTML/CSS, a to-do app or quiz after JavaScript, then rebuild the same app in React. If you study about an hour a day, building your own small websites within 3–4 months is realistic.',
      format: 'text',
      images: [],
      authorId: 'seed-dev',
      authorName: 'Dev Patel',
      createdAt: daysAgo(2, 1),
      likes: 28,
    },
    {
      id: 'a-seed-2',
      questionId: 'q-seed-1',
      body: 'Adding to the other answer: do not just watch tutorials. Type every line yourself and break things on purpose. The moment you can build a page without copying a video, you have actually learned it. FreeCodeCamp and MDN Web Docs are enough to start — you do not need a paid course.',
      format: 'text',
      images: [],
      authorId: 'seed-meera',
      authorName: 'Meera Joshi',
      createdAt: daysAgo(1, 20),
      likes: 15,
    },
    {
      id: 'a-seed-3',
      questionId: 'q-seed-2',
      body: 'SQL databases (MySQL, PostgreSQL) store data in fixed tables with rows and columns, and they enforce relationships between tables. They are great when data is structured and consistency matters — banking, orders, user accounts.\n\nNoSQL databases like MongoDB store flexible documents (similar to JSON). They suit data whose shape changes often or grows very fast.\n\nFor a beginner aiming at data analyst roles, learn SQL first. Almost every company uses it, and interviewers test it directly.',
      format: 'text',
      images: [],
      authorId: 'seed-sana',
      authorName: 'Sana Sheikh',
      createdAt: daysAgo(4, 2),
      likes: 22,
    },
    {
      id: 'a-seed-4',
      questionId: 'q-seed-3',
      body: 'What worked for me: 20 minutes of speaking out loud every day. I recorded myself answering common interview questions ("Tell me about yourself", "Why this role?") on my phone, listened back, and re-recorded. Within six weeks the freezing reduced a lot.\n\nAlso, prepare 8–10 short stories from your own experience in advance. In interviews you are mostly retelling prepared stories, not inventing English on the spot.',
      format: 'text',
      images: [],
      authorId: 'seed-rahul',
      authorName: 'Rahul Gupta',
      createdAt: daysAgo(1, 2),
      likes: 33,
    },
    {
      id: 'a-seed-5',
      questionId: 'q-seed-4',
      body: 'Simple version for a child: sunlight looks white, but it is actually made of many colours mixed together. When sunlight enters the air around Earth, the tiny air particles bump into the blue part of the light and scatter it in every direction — much more than the other colours. So wherever you look, some of that scattered blue light reaches your eyes, and the sky looks blue.\n\nAt sunset the light travels through much more air, the blue gets scattered away before reaching you, and the reds and oranges are left — that is why sunsets look orange.',
      format: 'text',
      images: [],
      authorId: 'seed-nisha',
      authorName: 'Nisha Reddy',
      createdAt: daysAgo(5, 22),
      likes: 19,
    },
    {
      id: 'a-seed-6',
      questionId: 'q-seed-5',
      body: 'Learn in this order: (1) basic formulas and formatting, (2) sorting, filtering and conditional formatting, (3) pivot tables — this alone impresses interviewers, (4) XLOOKUP and INDEX/MATCH, (5) charts and a simple dashboard.\n\nPractise on real data, not tutorial files: download any public dataset and answer questions with pivot tables. Microsoft\'s own free Excel training on support.microsoft.com is surprisingly good, and channels like "ExcelIsFun" on YouTube go deep for free.',
      format: 'text',
      images: [],
      authorId: 'seed-aman',
      authorName: 'Aman Tiwari',
      createdAt: daysAgo(3, 4),
      likes: 18,
    },
    {
      id: 'a-seed-7',
      questionId: 'q-seed-7',
      body: 'A simple starter routine, 4 days a week, about 30 minutes: 5-minute warm-up walk in place, then 3 rounds of 10 squats, 8 wall or knee push-ups, 10 glute bridges, 30-second plank, and 10 standing knee raises. Rest a minute between rounds.\n\nRules for month one: stop any exercise that causes sharp pain, increase reps only when the current number feels easy, and take rest days seriously. Consistency for 8 weeks beats intensity for 8 days.',
      format: 'text',
      images: [],
      authorId: 'seed-divya',
      authorName: 'Divya Menon',
      createdAt: daysAgo(4, 20),
      likes: 26,
    },
    {
      id: 'a-seed-8',
      questionId: 'q-seed-8',
      body: 'Antarctica is correct. A desert is defined by how little precipitation it receives (generally under 25 cm a year), not by heat or sand. Antarctica receives very little snowfall in its interior, and at about 14 million km² it is far larger than the Sahara\'s roughly 9 million km². The Sahara is the largest hot desert.',
      format: 'text',
      images: [],
      authorId: 'seed-karan',
      authorName: 'Karan Malhotra',
      createdAt: daysAgo(9, 3),
      likes: 12,
    },
  ];

  const web = webSeedData();
  return {
    questions: [...questions, ...web.questions],
    answers: [...answers, ...web.answers],
  };
}
