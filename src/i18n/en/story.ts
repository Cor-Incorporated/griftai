import type { storyPage as ja } from '../ja/story';

export const storyPage: typeof ja = {
  index: 'Hiring guides',
  tag: 'Hiring and referrals',
  fiction: 'The people, companies and figures in this example are fictional.',
  version: (version) =>
    `This example uses Grift CLI v${version}. The CLI displays its report in Japanese.`,
  author: 'About the author',
  background: 'The hiring question',
  problem: 'How teams use Grift',
  promises: 'Grift’s three promises',
  article: (platform) => `Read about Grift on ${platform} (in Japanese)`,
  related: 'More hiring guides',
  more: 'Read the guide',
  all: 'All hiring guides',
  nextHeading: 'What would you ask in your next interview?',
  nextLead:
    'Tell Cor. about the role, the number of interviews and how you plan to ask for consent. Leave out names, source code, confidential files and credentials.',
  trial: 'Ask about a test deployment',
  github: 'See Grift CLI on GitHub',
};

export const guideIndex = {
  title: 'Using Git history in hiring and referrals',
  description:
    'Five examples for recruiters, engineers and hiring teams. See what a candidate’s Git history can tell you and what to ask in an interview.',
  lead: 'How much of a project did the candidate handle? How did they check their work? These five examples start with a question you might hear from a client or a colleague.',
};
