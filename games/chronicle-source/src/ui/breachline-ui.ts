import { OPERATOR_SKINS, getSkin, isSkinId, loadEquippedSkin, type SkinId } from '../game/skins'
import type { HudSnapshot, MatchResult } from '../game/breachline'

type Actions = {
  start(): void
  resume(): void
  quit(): void
  equipSkin(id: SkinId): boolean
}

export class BreachlineUI {
  private root: HTMLElement
  private actions: Actions
  private equipped = loadEquippedSkin()
  private preview = this.equipped

  constructor(root: HTMLElement, actions: Actions) {
    this.root = root
    this.actions = actions
    this.root.innerHTML = `
      <div class="game-shell" data-screen="title">
        <div class="scanlines" aria-hidden="true"></div>
        <section class="screen screen--title" data-screen-panel="title" aria-label="Breachline main menu">
          <div class="menu-mark"><span>CSL / FIELD SYSTEM 08</span><i></i><span>OFFLINE · LOCAL SAVE</span></div>
          <div class="title-lockup"><div class="title-kicker">THE PORT WENT DARK. THE SIGNAL DIDN'T.</div><h1>BREACHLINE<span>LAST PORT</span></h1><p>One harbor. Eight waves. No extraction window.</p></div>
          <div class="menu-actions"><button class="action action--primary" data-action="start">DEPLOY CAMPAIGN <b>↗</b></button><button class="action action--quiet" data-action="skins">OPERATOR / SKINS <b>＋</b></button></div>
          <div class="briefing"><span>01 / HOLD THE GATE</span><span>02 / BREAK THE SIEGE</span><span>03 / SHUT DOWN THE WARDEN</span></div>
          <div class="title-footer"><span>BREACHLINE PROTOCOL // SINGLE-PLAYER SURVIVAL</span><span>BUILT TO RUN OFFLINE</span></div>
        </section>
        <section class="screen screen--skins" data-screen-panel="skins" aria-label="Operator skin selection" hidden>
          <div class="panel-heading"><div><span class="eyebrow">ARMORY / PERSONAL KIT</span><h2>OPERATOR SKINS</h2><p>Preview a field identity. Your choice is saved on this device.</p></div><button class="icon-button" data-action="back" aria-label="Back to title">×</button></div>
          <div class="skin-layout"><div class="skin-grid" id="skin-grid"></div><aside class="skin-inspect" id="skin-inspect"></aside></div>
          <div class="panel-footer"><span>LOCAL PROFILE // NO ACCOUNT REQUIRED</span><button class="action action--primary" data-action="equip">EQUIP THIS SKIN <b>↗</b></button></div>
        </section>
        <section class="screen screen--hud" data-screen-panel="playing" aria-label="Combat heads-up display" hidden>
          <div class="hud-top"><div class="hud-brand"><b>BREACHLINE</b><span>PORT AUTHORITY / LAST SHIFT</span></div><div class="wave-card"><span id="hud-wave">WAVE 01 / 08</span><b id="hud-remaining">HOSTILES 00</b></div><div class="hud-kills"><span>CONFIRMED</span><b id="hud-kills">000</b></div></div>
          <div class="wave-banner" id="wave-banner" aria-live="polite"></div>
          <div class="crosshair" id="crosshair"><i></i><i></i><i></i><i></i><b></b></div>
          <div class="hud-boss" id="boss-box" hidden><span>WARDEN / CORE INTEGRITY</span><div class="boss-track"><i id="boss-fill"></i></div></div>
          <div class="hud-bottom"><div class="vitals"><div class="vital-label"><span>INTEGRITY</span><b id="hud-health">100</b></div><div class="meter"><i id="health-fill"></i></div><div class="vital-label"><span>ARMOR</span><b id="hud-armor">100</b></div><div class="meter meter--armor"><i id="armor-fill"></i></div></div><div class="hud-help">W A S D <small>MOVE</small><span>SHIFT <small>SPRINT</small></span><span>SPACE <small>VAULT</small></span><span>R <small>RELOAD</small></span><span>1 / 2 <small>SWAP</small></span><span>ESC <small>PAUSE</small></span></div><div class="weapon-card"><span id="hud-status">HOLD THE LINE</span><b id="hud-ammo">30 <small>/ 180</small></b><em id="hud-weapon">R-6 CARBINE</em></div></div>
          <div class="reload-tag" id="reload-tag" hidden>RELOADING</div>
        </section>
        <section class="screen screen--modal" data-screen-panel="paused" aria-label="Game paused" hidden><div class="modal-card"><span class="eyebrow">SIGNAL HELD</span><h2>PAUSED</h2><p>Your campaign is waiting. Resume when you're ready.</p><button class="action action--primary" data-action="resume">RESUME DEPLOYMENT <b>↗</b></button><button class="action action--quiet" data-action="quit">ABORT TO TITLE</button></div></section>
        <section class="screen screen--modal" data-screen-panel="ended" aria-label="Match results" hidden><div class="modal-card"><span class="eyebrow" id="result-kicker">AFTER-ACTION REPORT</span><h2 id="result-title">CAMPAIGN ENDED</h2><p id="result-summary"></p><div class="result-stats"><span>WAVE <b id="result-wave">0 / 8</b></span><span>HOSTILES <b id="result-kills">0</b></span><span>TIME <b id="result-time">00:00</b></span></div><button class="action action--primary" data-action="start">RUN IT BACK <b>↗</b></button><button class="action action--quiet" data-action="quit">RETURN TO TITLE</button></div></section>
        <div class="hit-flash" id="hit-flash" aria-hidden="true"></div>
      </div>`
    this.root.addEventListener('click', this.handleClick)
    this.renderSkins()
    this.show('title')
  }

  private handleClick = (event: MouseEvent) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')
    if (!button) return
    const action = button.dataset.action
    if (action === 'start') this.actions.start()
    if (action === 'resume') this.actions.resume()
    if (action === 'quit') { this.actions.quit(); this.show('title') }
    if (action === 'skins') this.showSkins()
    if (action === 'back') this.show('title')
    if (action === 'select-skin' && button.dataset.skin && isSkinId(button.dataset.skin)) { this.preview = button.dataset.skin as SkinId; this.renderSkins() }
    if (action === 'equip') {
      this.equipped = this.preview
      const saved = this.actions.equipSkin(this.equipped)
      const note = this.root.querySelector<HTMLElement>('#skin-save-note')
      if (note) note.textContent = saved ? 'EQUIPPED · SAVED ON THIS DEVICE' : 'EQUIPPED FOR THIS SESSION · STORAGE UNAVAILABLE'
      this.renderSkins()
    }
  }

  private showSkins(): void { this.preview = this.equipped; this.renderSkins(); this.show('skins') }
  private show(screen: string): void {
    const shell = this.root.querySelector<HTMLElement>('.game-shell')
    if (shell) shell.dataset.screen = screen
    this.root.querySelectorAll<HTMLElement>('[data-screen-panel]').forEach((panel) => { panel.hidden = panel.dataset.screenPanel !== screen })
  }
  setState(state: 'title' | 'playing' | 'paused' | 'ended'): void { this.show(state) }
  wave(text: string): void {
    const banner = this.root.querySelector<HTMLElement>('#wave-banner')
    if (!banner) return
    banner.textContent = text
    banner.classList.remove('wave-banner--show')
    void banner.offsetWidth
    banner.classList.add('wave-banner--show')
  }
  updateHud(data: HudSnapshot): void {
    this.text('#hud-wave', `WAVE ${String(Math.max(1, data.wave)).padStart(2, '0')} / 08`)
    this.text('#hud-remaining', `HOSTILES ${String(data.remaining).padStart(2, '0')}`)
    this.text('#hud-kills', String(data.kills).padStart(3, '0'))
    this.text('#hud-health', String(data.health).padStart(3, '0'))
    this.text('#hud-armor', String(data.armor).padStart(3, '0'))
    this.text('#hud-status', data.status)
    this.text('#hud-ammo', `${data.ammo} / ${data.reserve}`)
    this.text('#hud-weapon', data.weapon)
    this.setWidth('#health-fill', data.health)
    this.setWidth('#armor-fill', data.armor)
    const boss = this.root.querySelector<HTMLElement>('#boss-box')
    if (boss) boss.hidden = !data.boss
    this.setWidth('#boss-fill', data.bossMaxHealth ? (data.bossHealth / data.bossMaxHealth) * 100 : 0)
    this.root.querySelector('#crosshair')?.classList.toggle('crosshair--aim', data.aiming)
    const reload = this.root.querySelector<HTMLElement>('#reload-tag')
    if (reload) reload.hidden = data.status !== 'RELOADING'
  }
  hit(headshot: boolean): void {
    const crosshair = this.root.querySelector<HTMLElement>('#crosshair')
    if (!crosshair) return
    crosshair.classList.toggle('crosshair--head', headshot)
    crosshair.classList.add('crosshair--hit')
    window.setTimeout(() => crosshair.classList.remove('crosshair--hit', 'crosshair--head'), 110)
  }
  results(result: MatchResult): void {
    this.show('ended')
    this.text('#result-kicker', result.won ? 'PORT SECURED / AFTER-ACTION REPORT' : 'SIGNAL LOST / AFTER-ACTION REPORT')
    this.text('#result-title', result.won ? 'THE GATE HOLDS' : 'THE PORT FELL')
    this.text('#result-summary', result.won ? 'The Warden is silent. Harbor lights are back on.' : 'The defenders are regrouping. The port is not finished with you.')
    this.text('#result-wave', `${result.wave} / 8`)
    this.text('#result-kills', String(result.kills))
    this.text('#result-time', `${String(Math.floor(result.seconds / 60)).padStart(2, '0')}:${String(result.seconds % 60).padStart(2, '0')}`)
  }
  private renderSkins(): void {
    const grid = this.root.querySelector<HTMLElement>('#skin-grid')
    const inspect = this.root.querySelector<HTMLElement>('#skin-inspect')
    if (!grid || !inspect) return
    grid.innerHTML = OPERATOR_SKINS.map((skin) => `<button class="skin-card ${skin.id === this.preview ? 'skin-card--selected' : ''}" data-action="select-skin" data-skin="${skin.id}" style="--skin-base:${skin.baseHex};--skin-accent:${skin.accentHex}" aria-pressed="${skin.id === this.preview}"><span class="skin-silhouette"><i></i><b></b><em></em></span><span class="skin-card__copy"><b>${skin.name}</b><small>${skin.role}</small></span>${skin.id === this.equipped ? '<span class="skin-equipped">EQUIPPED</span>' : ''}</button>`).join('')
    const skin = getSkin(this.preview)
    inspect.style.setProperty('--skin-base', skin.baseHex)
    inspect.style.setProperty('--skin-accent', skin.accentHex)
    inspect.innerHTML = `<div class="inspect-portrait"><span class="portrait-glow"></span><span class="portrait-operator"><i></i><b></b><em></em><strong></strong></span><span class="portrait-stamp">${skin.callsign}</span></div><span class="eyebrow">FIELD PROFILE / ${skin.callsign}</span><h3>${skin.name}</h3><p>${skin.role}. Cosmetic kit only; the campaign remains offline and local.</p><span class="save-note" id="skin-save-note">${skin.id === this.equipped ? 'CURRENTLY EQUIPPED' : 'PREVIEWING · NOT EQUIPPED'}</span>`
  }
  private text(selector: string, value: string): void { const el = this.root.querySelector<HTMLElement>(selector); if (el) el.textContent = value }
  private setWidth(selector: string, value: number): void { const el = this.root.querySelector<HTMLElement>(selector); if (el) el.style.width = `${Math.max(0, Math.min(100, value))}%` }
}
