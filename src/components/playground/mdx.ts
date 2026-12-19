import type {
  MdxComponentSpec,
  MdxPropValue,
} from '@milkdown/crepe/feature/mdx'

type Props = Record<string, MdxPropValue>

const readString = (props: Props, key: string, fallback = '') => {
  const value = props[key]
  return typeof value === 'string' ? value : fallback
}

const Callout: MdxComponentSpec = {
  content: 'block',
  label: 'Callout',
  description: 'A box with a title and blocks in it',
  props: {
    type: {
      type: 'enum',
      options: ['info', 'warning', 'tip'],
      default: 'info',
    },
    title: { type: 'string' },
  },
  render: ({ props }) => {
    const dom = document.createElement('div')
    dom.className = 'mdx-callout'
    const title = document.createElement('div')
    title.className = 'mdx-callout-title'
    title.contentEditable = 'false'
    const contentDOM = document.createElement('div')
    contentDOM.className = 'mdx-callout-content'
    dom.append(title, contentDOM)

    const update = (next: Props) => {
      dom.dataset.variant = readString(next, 'type', 'info')
      const text = readString(next, 'title')
      title.textContent = text
      title.hidden = !text
    }
    update(props)

    return { dom, contentDOM, update }
  },
}

const Badge: MdxComponentSpec = {
  content: 'inline',
  label: 'Badge',
  description: 'A small label in a line of text',
  props: {
    color: {
      type: 'enum',
      options: ['blue', 'green', 'orange', 'red'],
      default: 'blue',
    },
  },
  render: ({ props }) => {
    const dom = document.createElement('span')
    dom.className = 'mdx-badge'
    const update = (next: Props) => {
      dom.dataset.color = readString(next, 'color', 'blue')
    }
    update(props)
    return { dom, contentDOM: dom, update }
  },
}

const parseValues = (text: string) =>
  text
    .split(',')
    .map((item) => item.trim())
    // `Number('')` is 0, so an empty item would show as a bar.
    .filter((item) => item !== '')
    .map(Number)
    .filter((value) => Number.isFinite(value) && value >= 0)

const Chart: MdxComponentSpec = {
  content: 'none',
  label: 'Chart',
  description: 'A bar chart of a list of numbers',
  props: {
    title: { type: 'string', default: 'Chart' },
    values: { type: 'string', default: '3, 5, 2, 8' },
  },
  render: ({ props }) => {
    const dom = document.createElement('figure')
    dom.className = 'mdx-chart'
    const bars = document.createElement('div')
    bars.className = 'mdx-chart-bars'
    const caption = document.createElement('figcaption')
    dom.append(bars, caption)

    const update = (next: Props) => {
      caption.textContent = readString(next, 'title')
      const values = parseValues(readString(next, 'values'))
      const max = Math.max(1, ...values)
      bars.replaceChildren(
        ...values.map((value) => {
          const bar = document.createElement('div')
          bar.className = 'mdx-chart-bar'
          bar.style.height = `${(value / max) * 100}%`
          bar.title = String(value)
          return bar
        })
      )
      if (values.length === 0) {
        bars.textContent = 'Set "values" to numbers, such as "3, 5, 2".'
      }
    }
    update(props)

    return { dom, update }
  },
}

export const mdxComponents: Record<string, MdxComponentSpec> = {
  Callout,
  Badge,
  Chart,
}
