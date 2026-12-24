import { Modal } from '../components/ui'
import { modifierKey } from '../state/navigation'

export function Shortcuts({ onClose }: { onClose: () => void }) {
  return <Modal open onClose={onClose} title="Keyboard shortcuts" description="Navigate the workspace and search the problem sheet.">
    <dl className="shortcut-list">
      <div><dt>Search all problems</dt><dd><kbd>{modifierKey}</kbd> <kbd>K</kbd></dd></div>
      <div><dt>Open this menu</dt><dd><kbd>{modifierKey}</kbd> <kbd>/</kbd></dd></div>
      <div><dt>Move through search results</dt><dd><kbd>↑</kbd> <kbd>↓</kbd></dd></div>
      <div><dt>Open the selected result</dt><dd><kbd>Enter</kbd></dd></div>
      <div><dt>Close a dialog or mobile navigation</dt><dd><kbd>Esc</kbd></dd></div>
    </dl>
  </Modal>
}
