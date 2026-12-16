import { h, type FunctionalComponent } from 'vue'
import UiLabel from '../../UI/UiLabel.vue'

/**
 * A help text where [[Name]] marks a name the reader will look for on screen:
 * a label, or bold inside a warning box (`strong`), as on the help board.
 */
const HelpMarkedText: FunctionalComponent<{ text: string; strong?: boolean }> = ({ text, strong }) =>
  text.split(/(\[\[[^\]]+\]\])/).filter(Boolean).map(part => {
    if (!part.startsWith('[[')) return part
    const name = part.slice(2, -2)
    return strong ? h('strong', name) : h(UiLabel, () => name)
  })
HelpMarkedText.props = { text: { type: String, required: true }, strong: Boolean }

export default HelpMarkedText
