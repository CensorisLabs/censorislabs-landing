import './app.css'
import { startReadingTracker } from './tracker.js'
import { enableEgg } from '../../shared/egg.js'

startReadingTracker(document.querySelector('#app'))

// A hidden historical note, unlocked by the Konami code.
enableEgg({
  appId: 'reading-tracker',
  facts: [
    { year: '1455', text: 'The Gutenberg Bible\u2019s print run of roughly 180 copies produced in one workshop what a scriptorium would have needed years to write.' },
    { year: '1935', text: 'Allen Lane started Penguin in 1935 because he could not find anything cheap enough to read on a train platform. Paperbacks stopped being a compromise.' },
    { year: '1876', text: 'Melvil Dewey published his classification in 1876: ten classes, decimal subdivision, and a numbering scheme that still decides where most libraries put your book.' }
  ]
})
