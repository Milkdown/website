import { formatDate } from '../utils/date'

export type BlogConfigItem = {
  id: string

  author: string[]

  desc: string

  date: string
}

const getDate = (year: number, month: number, day: number) => {
  return formatDate(new Date(Date.UTC(year, month - 1, day)))
}

/// Put the latest blogs on the top please.
export const blogConfig: BlogConfigItem[] = [
  {
    id: 'agent-sessions-in-milkdown',
    author: ['Mirone'],
    desc: 'Give an AI agent the tools to read and change the document, and let the user review each change.',
    date: getDate(2026, 12, 27),
  },
  {
    id: 'localization-in-crepe',
    author: ['Mirone'],
    desc: 'Put the UI of Crepe in the language of your users, and change the language at any time.',
    date: getDate(2026, 12, 19),
  },
  {
    id: 'mdx-in-milkdown',
    author: ['Mirone'],
    desc: 'Milkdown can edit MDX now. Use your components, edit their props, and fix MDX that is not valid.',
    date: getDate(2026, 12, 19),
  },
  {
    id: 'new-features-in-milkdown-7-25',
    author: ['Mirone'],
    desc: 'Update the content, keep the original markdown, build your own toolbar, and more.',
    date: getDate(2026, 12, 12),
  },
  {
    id: 'ai-editing-in-milkdown',
    author: ['Mirone'],
    desc: 'Crepe has an AI feature now. Stream the output of a model into the editor and review each change.',
    date: getDate(2026, 12, 12),
  },
  {
    id: 'understanding-headless-slash-plugin',
    author: ['Mirone'],
    desc: 'Why we built slash plugin as a headless plugin?',
    date: getDate(2023, 4, 25),
  },
  {
    id: 'announcing-telemetry-inspector',
    author: ['Mirone'],
    desc: 'Get editor inner information and status during runtime.',
    date: getDate(2023, 4, 9),
  },
  {
    id: 'build-your-own-milkdown-copilot',
    author: ['Mirone'],
    desc: 'Use AI to power your writing experience. What if you can build your own copilot?',
    date: getDate(2023, 3, 30),
  },
  {
    id: 'introducing-milkdown@7',
    author: ['Mirone'],
    desc: "A brand new version of milkdown is coming. Let's take a look at what's new.",
    date: getDate(2023, 2, 22),
  },
]
