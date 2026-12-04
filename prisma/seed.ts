import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Hoanghiep145@'

async function main() {
  // Clear existing data
  await prisma.entry.deleteMany()
  await prisma.admin.deleteMany()

  // Seed the admin account
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10)
  await prisma.admin.create({
    data: { username: ADMIN_USERNAME, passwordHash },
  })
  console.log(`Seeded admin account: ${ADMIN_USERNAME}`)

  const entries = [
    {
      title: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      description:
        'The canonical reference for HTML, CSS, and JavaScript. Maintained by the community, trusted by every browser vendor.',
      category: 'Anuranus',
      tags: 'docs,web,html,css,javascript',
      submittedBy: 'Anuranus',
    },
    {
      title: 'Are.na',
      url: 'https://www.are.na',
      description:
        'A visual research platform for collecting and connecting ideas. Channels, not feeds — the closest thing the web has to a communal commonplace book.',
      category: 'NightFury',
      tags: 'research,visual,collecting,channels',
      submittedBy: 'NightFury',
    },
    {
      title: 'Hacker News',
      url: 'https://news.ycombinator.com',
      description:
        'The technology community’s front page. Dense, opinionated, and relentlessly current — a daily scan rewards the patient reader.',
      category: 'Khanh29bk',
      tags: 'news,technology,community,links',
      submittedBy: 'Khanh29bk',
    },
    {
      title: 'The Pudding',
      url: 'https://pudding.cool',
      description:
        'Visual essays that explain ideas with data. Every piece is a small argument, built with care and shipped with its sources.',
      category: 'Anuranus',
      tags: 'data,visual,essays,journalism',
      submittedBy: 'Anuranus',
    },
    {
      title: 'Excalidraw',
      url: 'https://excalidraw.com',
      description:
        'Hand-drawn style whiteboarding that runs in the browser. The sketchy aesthetic lowers the stakes of a diagram, which is exactly the point.',
      category: 'NightFury',
      tags: 'diagram,whiteboard,open-source,drawing',
      submittedBy: 'NightFury',
    },
    {
      title: 'Readwise',
      url: 'https://readwise.io',
      description:
        'Collects your highlights from Kindle, articles, and podcasts into one searchable place, then resurfaces them on a schedule you control.',
      category: 'Khanh29bk',
      tags: 'reading,highlights,notes,productivity',
      submittedBy: 'Khanh29bk',
    },
    {
      title: 'The Browser Company',
      url: 'https://thebrowser.company',
      description:
        'The studio behind Arc and Dia — browsers built around how people actually work, not around the tab. A running argument for what the web could be.',
      category: 'Anuranus',
      tags: 'browser,design,product,arc',
      submittedBy: 'Anuranus',
    },
    {
      title: 'Every Layout',
      url: 'https://every-layout.dev',
      description:
        'Reusable, principled CSS layouts explained one at a time. Teaches the reasoning behind the code, not just the code itself.',
      category: 'NightFury',
      tags: 'css,layout,design,development',
      submittedBy: 'NightFury',
    },
    {
      title: 'The Marginalian',
      url: 'https://www.themarginalian.org',
      description:
        'Maria Popova’s long-running essay on art, science, and the human condition. Slow reading for the web’s fastest medium.',
      category: 'Khanh29bk',
      tags: 'essays,literature,art,philosophy',
      submittedBy: 'Khanh29bk',
    },
    {
      title: 'Figma',
      url: 'https://www.figma.com',
      description:
        'The collaborative interface design tool that became the industry default. Real-time multiplayer editing set the standard everyone else now meets.',
      category: 'Anuranus',
      tags: 'design,prototyping,collaboration,ui',
      submittedBy: 'Anuranus',
    },
    {
      title: 'The Verge',
      url: 'https://www.theverge.com',
      description:
        'Technology, science, art, and culture covered with a point of view. Reviews that read like arguments rather than spec sheets.',
      category: 'NightFury',
      tags: 'technology,reviews,news,culture',
      submittedBy: 'NightFury',
    },
    {
      title: 'A List Apart',
      url: 'https://alistapart.com',
      description:
        'The web design journal that has been publishing thoughtful essays on standards, accessibility, and craft since 1998.',
      category: 'Khanh29bk',
      tags: 'web,design,accessibility,essays',
      submittedBy: 'Khanh29bk',
    },
    {
      title: 'Raycast',
      url: 'https://www.raycast.com',
      description:
        'A blazing-fast launcher for macOS that replaces a dozen utilities with one keyboard-driven interface. Extensible to the point of being a platform.',
      category: 'Anuranus',
      tags: 'macos,launcher,productivity,keyboard',
      submittedBy: 'Anuranus',
    },
    {
      title: 'Dribbble',
      url: 'https://dribbble.com',
      description:
        'A showcase for interface and graphic design work. The place to see what the field is reaching for before it becomes common.',
      category: 'NightFury',
      tags: 'design,ui,graphic,portfolio',
      submittedBy: 'NightFury',
    },
    {
      title: 'Smashing Magazine',
      url: 'https://www.smashingmagazine.com',
      description:
        'Practical articles and books on front-end development and design. Long-running, reliable, and refreshingly free of hype.',
      category: 'Khanh29bk',
      tags: 'frontend,design,development,articles',
      submittedBy: 'Khanh29bk',
    },
    {
      title: 'The Atlantic',
      url: 'https://www.theatlantic.com',
      description:
        'Long-form journalism on politics, culture, and ideas. One of the few outlets where a 5,000-word essay still feels like the right length.',
      category: 'Anuranus',
      tags: 'journalism,essays,culture,politics',
      submittedBy: 'Anuranus',
    },
  ]

  for (const entry of entries) {
    await prisma.entry.create({ data: { ...entry, approved: true } })
  }

  console.log(`Seeded ${entries.length} curated entries.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
