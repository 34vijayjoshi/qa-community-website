export const CATEGORIES = [
  'Education',
  'Technology',
  'Programming',
  'Science',
  'Career & Jobs',
  'Business',
  'General Knowledge',
  'Health & Fitness',
];

export const LOCAL_AUTHOR_ID = 'local-profile';

export const LIMITS = {
  titleMin: 10,
  titleMax: 180,
  descriptionMax: 3000,
  answerMin: 5,
  answerMax: 5000,
  tagMaxLength: 30,
  maxTags: 5,
  nameMax: 60,
  bioMax: 300,
  reportReasonMax: 300,
  avatarMaxBytes: 2 * 1024 * 1024, // 2 MB before downscaling
};
