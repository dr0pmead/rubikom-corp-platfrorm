import fs from "node:fs";
import https from "node:https";
import { parse } from "node:url";
import next from "next";

const port = parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOSTNAME || "localhost";

const certPath = process.env.RPLUS_DEV_TLS_CERT || "certs/localhost.pem";
const keyPath = process.env.RPLUS_DEV_TLS_KEY || "certs/localhost-key.pem";

if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
  console.error(
    `Missing TLS files. Generate via mkcert and place them at:\n- ${certPath}\n- ${keyPath}\n`,
  );
  process.exit(1);
}

const tlsOptions = {
  cert: fs.readFileSync(certPath),
  key: fs.readFileSync(keyPath),
};

const app = next({ dev: true, hostname, port });
const handle = app.getRequestHandler();

await app.prepare();

https
  .createServer(tlsOptions, (req, res) => {
    const parsedUrl = parse(req.url ?? "/", true);
    handle(req, res, parsedUrl);
  })
  .listen(port, hostname, () => {
    console.log(`> Admin panel ready on https://${hostname}:${port}`);
  });

