import { createApp } from 'vue'
import { VrindEditor } from '@vrind/vue'
import '@vrind/vue/style.css'

import App from './App.vue'
import './style.scss'

createApp(App).component('VrindEditor', VrindEditor).mount('#app')
