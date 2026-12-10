import { icon, openModal } from './ui.js'
import { ui, go } from './runtime.js'
import { openFoodPicker, openScanHub, openQuickAdd, openPlateBuilder } from './dialogs-food.js'
import { openWaterLog, openWeightLog, openExercise, openTemplateList } from './dialogs-app.js'

function row(id, iconName, label, note) {
  return `<button type="button" class="kc-quick-action" data-quick="${id}">${icon(iconName)}<span><b>${label}</b><small>${note}</small></span>${icon('chevron')}</button>`
}

// One short menu instead of many buttons on the screen.
export function openQuickActions() {
  const body = `<div class="kc-quick-actions">
    ${row('food', 'search', 'Add food', 'Search the offline food list')}
    ${row('scan', 'barcode', 'Scan', 'Barcode or nutrition label')}
    ${row('quick', 'plus', 'Quick add', 'Calories without a food entry')}
    ${row('meals', 'book', 'Saved meals', 'Repeat a meal in one tap')}
    ${row('plate', 'utensils', 'Build a plate', 'Combine several foods')}
    ${row('water', 'water', 'Log water', 'Add millilitres to the day')}
    ${row('weight', 'scale', 'Log weight', 'Keep the trend moving')}
    ${row('exercise', 'activity', 'Log exercise', 'Walking, running, gym')}
    ${row('planner', 'calendar', 'Meal planner', 'Plan the week ahead')}
  </div>`
  openModal({
    title: 'What do you want to log?',
    eyebrow: 'QUICK ACTIONS',
    subtitle: 'Everything stays on this device.',
    size: 'sm',
    body,
    onMount(modal) {
      modal.querySelectorAll('[data-quick]').forEach(button => button.addEventListener('click', () => {
        const action = button.dataset.quick
        if (action === 'planner') {
          document.querySelector('.kc-modal-backdrop')?.remove()
          document.body.classList.remove('kc-modal-open')
          go('plan')
          return
        }
        if (action === 'food') openFoodPicker({ date: ui.date })
        else if (action === 'scan') openScanHub({ date: ui.date })
        else if (action === 'quick') openQuickAdd({ date: ui.date })
        else if (action === 'meals') openTemplateList({ date: ui.date })
        else if (action === 'plate') openPlateBuilder({ date: ui.date })
        else if (action === 'water') openWaterLog({ date: ui.date })
        else if (action === 'weight') openWeightLog({ date: ui.date })
        else if (action === 'exercise') openExercise({ date: ui.date })
      }))
    },
  })
}
