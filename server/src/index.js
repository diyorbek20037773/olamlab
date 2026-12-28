import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig(process.env);
const log = (entry) => console.log(JSON.stringify({ t: new Date().toISOString(), ...entry }));
const server = createApp(config, { log });

server.listen(config.port, config.host, () => {
  const providers = Object.keys(config.keys).filter((k) => config.keys[k]);
  log({ msg: 'started', host: config.host, port: config.port, providers });
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
