const express = require('express');
const path = require('node:path');
const site = path.resolve(__dirname, '../.preview/site');
const app = express();
app.disable('x-powered-by');
app.use(express.static(site, {index:'index.html'}));
app.get(['/auth','/dashboard','/payment','/cards','/cards/gallery','/admin'], (_, res) => {
  res.sendFile(path.join(site,'index.html'));
});
app.listen(3000,'0.0.0.0');
