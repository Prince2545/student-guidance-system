import { createApp } from "./app.js";
import { config } from "./config.js";

const PORT = config.port;
const app = createApp();

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[server] listening on http://127.0.0.1:${PORT}`);
});
