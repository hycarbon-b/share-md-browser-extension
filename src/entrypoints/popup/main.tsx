import { mountQuickPanel } from '../../components/quick-export/panel'
import { APP_NAME } from '../../platform/branding'
import './style.css'

document.title = APP_NAME
const root = document.getElementById('root')!
mountQuickPanel(root.attachShadow({ mode: 'open' }), false)
