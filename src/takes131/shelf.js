import { tr } from '../i18n/index.js'

// Only user-selected files are eligible. Never read a network response or a bundled
// clip into storage. Opening a shot looks up its label only, never its blob.
function store(kind, key, data) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('element-museum-takes', 1)
    open.onupgradeneeded = () => {
      open.result.createObjectStore('names')
      open.result.createObjectStore('local')
    }
    open.onerror = () => reject(open.error)
    open.onblocked = () => reject(new Error('blocked'))
    open.onsuccess = () => {
      const db = open.result
      try {
        const write = kind === 'save' || kind === 'remove'
        const tx = db.transaction(['names', 'local'], write ? 'readwrite' : 'readonly')
        const names = tx.objectStore('names')
        const files = tx.objectStore('local')
        let read
        tx.oncomplete = () => resolve(read?.result)
        tx.onabort = () => reject(tx.error)
        try {
          if (kind === 'save') {
            files.put(data, key)
            names.put(data.name, key)
          } else if (kind === 'remove') {
            names.delete(key)
            files.delete(key)
          } else read = (kind === 'label' ? names : files).get(key)
        } catch (e) {
          tx.abort()
          reject(e)
        }
      } catch (e) {
        reject(e)
      } finally {
        db.close()
      }
    }
  })
}

export function shelf(panel, { load, exit }) {
  const host = document.createElement('div')
  host.className = 'take-shelf'
  host.innerHTML = `<button class="shelf-save" hidden>${tr('保存到此浏览器', 'Save in this browser')}</button>
  <button class="shelf-open" hidden>${tr('打开已存原片', 'Open saved file')}</button>
  <button class="shelf-remove" hidden>${tr('移除存档', 'Remove copy')}</button>
  <button class="shelf-close" hidden>${tr('关闭本机原片', 'Close local file')}</button>
  <span role="status"></span><small>${tr('仅保存有权使用的文件和起点。副本在此浏览器的站点数据中，清理数据会移除副本。不上传。', 'Save only authorised files and their start times. Copies stay in browser site data and may be cleared. Nothing is uploaded.')}</small>`
  panel.after(host)
  const [save, open, remove, close] = host.querySelectorAll('button')
  const message = host.querySelector('span')
  let version = 0,
    key,
    nativeFile,
    offset,
    confirm = false
  function reset() {
    confirm = false
    remove.textContent = tr('移除存档', 'Remove copy')
  }
  const update = (name) => {
    open.hidden = remove.hidden = !name
    open.title = name || ''
    reset()
  }
  async function run(kind, data) {
    const id = ++version
    const items = [save, open, remove]
    items.forEach((b) => (b.disabled = true))
    try {
      const answer = await store(kind, key, data)
      if (id !== version) return
      if (kind === 'read' && answer) {
        load(answer.file, answer.offset, answer.name)
        message.textContent = tr('使用已存起点，音轨未核实。', 'Using saved start. Audio unverified.')
      } else {
        const name = kind === 'save' ? data.name : kind === 'label' ? answer : null
        update(name)
        message.textContent = name
          ? tr('已存 · ', 'Saved · ') + name
          : kind === 'remove'
            ? tr('已移除本地副本。', 'Local copy removed.')
            : ''
      }
    } catch (e) {
      if (id !== version) return
      message.textContent =
        e.name === 'QuotaExceededError'
          ? tr('空间不足，未写入。', 'Not enough space. No changes saved.')
          : tr(
              '本机存档不可用，可临时载入。',
              'Storage unavailable. You can still open a file for this session.',
            )
    } finally {
      if (id === version) items.forEach((b) => (b.disabled = false))
    }
  }
  save.onclick = () => {
    if (!nativeFile) return
    run('save', { file: nativeFile, offset: offset(), name: nativeFile.name })
  }
  open.onclick = () => run('read')
  remove.onclick = () => {
    if (confirm) run('remove')
    else {
      confirm = true
      remove.textContent = tr('确认移除副本', 'Confirm removal')
    }
  }
  remove.onblur = reset
  close.onclick = exit
  return {
    set(shot) {
      key = (location.protocol === 'file:' ? location.pathname : '') + '|' + shot
      message.textContent = ''
      nativeFile = null
      save.hidden = close.hidden = true
      update()
      run('label')
    },
    attach(file, getOffset) {
      nativeFile = file
      offset = getOffset
      close.hidden = !file
      save.hidden = true
      reset()
    },
    ready() {
      save.hidden = !nativeFile
    },
    destroy() {
      version++
      host.remove()
      nativeFile = null
    },
  }
}
