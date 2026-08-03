import { createApp } from 'vue'
import { VrindEditor } from '@nobeta/vrind'
import '@nobeta/vrind/style.css'

import App from './App.vue'
import './style.scss'

createApp(App).component('VrindEditor', VrindEditor).mount('#app')
