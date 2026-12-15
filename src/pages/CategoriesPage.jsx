import {
  GraduationCap, Cpu, Code2, FlaskConical, Briefcase, Building2,
  Globe2, HeartPulse, Tags, Users, Award,
} from 'lucide-react';
import { CATEGORIES, LOCAL_AUTHOR_ID } from '../lib/constants.js';
import { popularTags } from '../lib/search.js';
import { topContributors } from '../lib/reputation.js';
import FollowButton from '../components/FollowButton.jsx';
import Avatar from '../components/Avatar.jsx';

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

export default function CategoriesPage({ data, actions }) {
  const counts = {};
  data.questions.forEach((q) => {
    counts[q.category] = (counts[q.category] || 0) + 1;
  });
  const tags = popularTags(data.questions, 24);
  const contributors = topContributors(data, 8);
  const followedAuthors = new Set(data.follows.authors.map((a) => a.id));

  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-stone-900 dark:text-white">
        Topics
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
        Follow topics, tags and contributors to build your Following feed.
        Follows are stored only in this browser — this is a browser-local
        community, not a shared multi-user platform.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => {
          const { icon: Icon, blurb } = META[category];
          const count = counts[category] || 0;
          const following = data.follows.categories.includes(category);
          return (
            <article key={category} className="card animate-fade-up flex flex-col p-5 transition hover:shadow-lift">
              <span className="inline-flex w-fit rounded-xl bg-brand-50 p-2.5 dark:bg-brand-500/10">
                <Icon className="h-6 w-6 text-brand-500" aria-hidden="true" />
              </span>
              <h2 className="mt-3 font-serif text-lg font-bold text-stone-900 dark:text-white">
                {category}
              </h2>
              <p className="mt-1 flex-1 text-sm text-stone-600 dark:text-stone-300">{blurb}</p>
              <p className="mt-3 text-sm font-medium text-brand-600 dark:text-brand-200">
                {count} {count === 1 ? 'question' : 'questions'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-outline !py-1.5"
                  onClick={() => actions.selectCategoryAndGoHome(category)}
                >
                  View questions
                </button>
                <FollowButton
                  label={category}
                  following={following}
                  onToggle={() => actions.toggleFollowCategory(category)}
                />
              </div>
            </article>
          );
        })}
      </div>

      <section className="card animate-fade-up mt-6 p-5" aria-label="Popular tags">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <Tags className="h-5 w-5 text-brand-500" aria-hidden="true" /> Popular tags
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Tap a tag to filter the feed, or follow it to see it in Following.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {tags.map(({ tag, count }) => {
            const following = data.follows.tags.includes(tag);
            return (
              <li key={tag} className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => actions.selectTagAndGoHome(tag)}
                  className="chip !px-3 !py-1.5 !text-sm transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-500/10 dark:hover:text-brand-200"
                >
                  #{tag} <span className="text-stone-400">· {count}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={following}
                  aria-label={following ? `Unfollow tag ${tag}` : `Follow tag ${tag}`}
                  onClick={() => actions.toggleFollowTag(tag)}
                  className={`rounded-full px-2 py-1 text-[11px] font-semibold transition ${
                    following
                      ? 'bg-brand-50 text-brand-600 ring-1 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200'
                      : 'bg-stone-100 text-stone-500 hover:bg-brand-50 hover:text-brand-600 dark:bg-stone-800 dark:text-stone-400'
                  }`}
                >
                  {following ? 'Following' : '+ Follow'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card animate-fade-up mt-6 p-5" aria-label="Top contributors">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-stone-900 dark:text-white">
          <Users className="h-5 w-5 text-brand-500" aria-hidden="true" /> Contributors
        </h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
          Ranked by reputation computed from activity stored in this browser.
          Seed authors are sample data.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {contributors.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 dark:border-stone-800">
              <Avatar name={c.name} src={c.id === LOCAL_AUTHOR_ID ? data.profile.avatar : ''} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {c.name}{c.id === LOCAL_AUTHOR_ID ? ' (You)' : ''}
                </span>
                <span className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                  <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  {c.points} pts · {c.level.name} · {c.stats.questions} Q · {c.stats.answers} A
                </span>
              </span>
              {c.id !== LOCAL_AUTHOR_ID && (
                <FollowButton
                  small
                  kind="author"
                  label={c.name}
                  following={followedAuthors.has(c.id)}
                  onToggle={() => actions.toggleFollowAuthor(c.id, c.name)}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
