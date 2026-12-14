import {
  GraduationCap, Cpu, Code2, FlaskConical, Briefcase, Building2,
  Globe2, HeartPulse,
} from 'lucide-react';
import { CATEGORIES } from '../lib/constants.js';

const META = {
  Education: { icon: GraduationCap, blurb: 'Study tips, courses, exams and learning paths.' },
  Technology: { icon: Cpu, blurb: 'Gadgets, software, AI and how tech works.' },
  Programming: { icon: Code2, blurb: 'Coding help, languages, frameworks and debugging.' },
  Science: { icon: FlaskConical, blurb: 'Physics, chemistry, biology and the natural world.' },
  'Career & Jobs': { icon: Briefcase, blurb: 'Interviews, resumes, skills and job advice.' },
  Business: { icon: Building2, blurb: 'Startups, money, marketing and entrepreneurship.' },
  'General Knowledge': { icon: Globe2, blurb: 'Facts, geography, history and curious questions.' },
  'Health & Fitness': { icon: HeartPulse, blurb: 'Exercise, nutrition, sleep and wellbeing.' },
};

export default function CategoriesPage({ data, onSelectCategory }) {
  const counts = {};
  data.questions.forEach((q) => {
    counts[q.category] = (counts[q.category] || 0) + 1;
  });

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
        Categories
      </h1>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
        Pick a category to filter the home feed.
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => {
          const { icon: Icon, blurb } = META[category];
          const count = counts[category] || 0;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onSelectCategory(category)}
              className="card animate-fade-up p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <span className="inline-flex rounded-xl bg-brand-50 p-2.5 dark:bg-brand-500/10">
                <Icon className="h-6 w-6 text-brand-500" aria-hidden="true" />
              </span>
              <span className="mt-3 block font-serif text-lg font-bold text-stone-900 dark:text-white">
                {category}
              </span>
              <span className="mt-1 block text-sm text-stone-600 dark:text-stone-300">
                {blurb}
              </span>
              <span className="mt-3 block text-sm font-medium text-brand-600 dark:text-brand-100">
                {count} {count === 1 ? 'question' : 'questions'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
