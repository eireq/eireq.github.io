import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import { registerOffline } from "./pwa/register.js";
import "./assets/main.css";

createApp(App).use(router).mount("#app");
registerOffline();
