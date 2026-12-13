import { mountQuickPanel } from '../../components/quick-export/panel'
import './style.css'

const root = document.getElementById('root')!
mountQuickPanel(root.attachShadow({ mode: 'open' }), false)
