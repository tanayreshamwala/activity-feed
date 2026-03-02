import { createServer } from "node:http";
import { connectMongo } from "./shared/mongo.js";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3001);

await connectMongo();

const app = createApp();
const server = createServer(app);

server.listen(port, () => {
  console.log(`server_listening port=${port}`);
});
