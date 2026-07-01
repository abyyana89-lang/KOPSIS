const https = require('https');

const sheetId = '18py-CCszUoT7r2E0YNcsYfeal6GD-8Q3yTEMf3NgyzA';
const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=PEMBAYARAN`;

https.get(url, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log(data.split('\n')[0]);
    console.log(data.split('\n')[1]);
  });
}).on('error', (err) => {
  console.error(err);
});
