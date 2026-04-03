import { keyboard, mouse, Key, Point, screen as nutScreen } from '@nut-tree-fork/nut-js'
import { exec } from 'child_process'

// Configure nut-js speed
keyboard.config.autoDelayMs = 20

export const SystemAction = {
  // TYPE: types text out on the keyboard
  async typeText(text) {
    if (!text) return
    try {
      await keyboard.type(text)
    } catch (err) {
      console.warn('Typetext block error', err)
    }
  },

  // KEYCMD: triggers a hotkey combo like [Key.LeftSuper, Key.D] To show desktop
  async triggerKeyCombination(keys) {
    try {
      await keyboard.pressKey(...keys)
      await keyboard.releaseKey(...keys)
    } catch (err) {
      console.warn('triggerKeyCombination err', err)
    }
  },

  // MOUSE_MOVE: Relative mouse movement via coordinates
  async moveMouse(dx, dy) {
    try {
      const currentPos = await mouse.getPosition()
      await mouse.setPosition(new Point(currentPos.x + dx, currentPos.y + dy))
    } catch (err) {
      console.warn('moveMouse err', err)
    }
  },

  // CLICK: triggers left or right click
  async clickMouse(right = false) {
    try {
      if (right) await mouse.rightClick()
      else await mouse.leftClick()
    } catch (err) {
      console.warn('clickMouse err', err)
    }
  },

  // APP_OPEN: runs system execute default (like 'calc' or 'notepad')
  async openApp(appName) {
    try {
      exec(`start ${appName}`, (err) => {
        if (err) console.warn('openApp err', err)
      })
    } catch (err) {
      console.warn('openApp err', err)
    }
  },

  // MEDIA_VOL_UP / DOWN
  async volumeUp() { await this.triggerKeyCombination([Key.AudioVolUp]) },
  async volumeDown() { await this.triggerKeyCombination([Key.AudioVolDown]) },
  async volumeMute() { await this.triggerKeyCombination([Key.AudioMute]) },
  async playPause() { await this.triggerKeyCombination([Key.AudioPlay]) }
}
