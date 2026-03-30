process.env.PORT = '3001';
const { server } = require('./server');
const http = require('http');

setTimeout(() => {
  const body = JSON.stringify({ name: 'Test School', address: '456 Elm St', latitude: 28.6139, longitude: 77.2090 });
  const postReq = http.request(
    { hostname: 'localhost', port: 3001, path: '/addSchool', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
    (res) => {
      let b = '';
      res.on('data', (d) => (b += d));
      res.on('end', () => {
        console.log('[POST /addSchool] Status:', res.statusCode, '| Body:', b);
        http.get('http://localhost:3001/listSchools?latitude=28.6139&longitude=77.2090', (r) => {
          let rb = '';
          r.on('data', (d) => (rb += d));
          r.on('end', () => {
            console.log('[GET /listSchools] Status:', r.statusCode, '| Body:', rb);
            server.close(() => process.exit(0));
          });
        });
      });
    }
  );
  postReq.write(body);
  postReq.end();
}, 500);
