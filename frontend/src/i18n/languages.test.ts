import en from './locales/en.json'

type Tree = { [key: string]: string | Tree }
const flat = (tree: Tree, at = ''): [string, string][] =>
  Object.entries(tree).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v, `${at}${k}.`)))
const holes = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort().join()

/** Screens for bank staff and for setting up a demo stay in English. */
const STAFF = /^(bank|demo|system|network|guardrails|placeholder|language\.english)\./
/** Sample messages are shown as they really arrive, and names, IDs and addresses are the same everywhere. */
const SAME_EVERYWHERE = /[@]|^\+?[\d\s x₹–,.]+$|\.(in|gov\.in)(\/\w+)?$|Shield|SHIELD|HUNTER|UPI ID|^SMS|^WhatsApp|^Rs |^Dear|^Salary|^India Post|Hunter (Guardian|Voice)/

const others = import.meta.glob<Tree>(['./locales/*.json', '!./locales/en.json'], { eager: true, import: 'default' })

it.each(Object.entries(others))('%s has every text people see, with the same blanks to fill', (_file, tree) => {
  const have = new Map(flat(tree))
  const missing: string[] = []
  const wrong: string[] = []
  for (const [key, text] of flat(en as Tree)) {
    const mine = have.get(key)
    if (mine === undefined) {
      if (text && !STAFF.test(key) && !SAME_EVERYWHERE.test(text)) missing.push(`${key}: ${text}`)
    } else if (holes(mine) !== holes(text)) wrong.push(key)
  }
  expect(missing).toEqual([])
  expect(wrong).toEqual([])
})
