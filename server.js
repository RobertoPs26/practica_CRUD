const http = require('http');
const fs = require('fs');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: 'postgresql://postgres:12345@localhost:5432/postgres',
});

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:3000');

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream('./index.html').pipe(res);
  }

  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', async () => {
    const data = body ? JSON.parse(body) : {};
    const id = url.pathname.split('/')[2];

    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (req.method === 'GET' && url.pathname === '/devs') {
      const r = await pool.query('SELECT * FROM usuarios ORDER BY id');
      return res.end(JSON.stringify(r.rows));
    }

    if (req.method === 'POST' && url.pathname === '/devs') {
      const r = await pool.query(
        'INSERT INTO usuarios (nombre, edad, habilidades) VALUES ($1,$2,$3) RETURNING *',
        [data.nombre, data.edad, data.habilidades]
      );
      return res.end(JSON.stringify(r.rows[0]));
    }

    if (req.method === 'PUT' && id) {
      const r = await pool.query(
        'UPDATE usuarios SET nombre=$1, edad=$2, habilidades=$3 WHERE id=$4 RETURNING *',
        [data.nombre, data.edad, data.habilidades, id]
      );
      return res.end(JSON.stringify(r.rows[0]));
    }

    if (req.method === 'DELETE' && id) {
      await pool.query('DELETE FROM developers WHERE id=$1', [id]);
      return res.end(JSON.stringify({ ok: true }));
    }

    res.writeHead(404);
    res.end('{}');
  });
});

server.listen(3000, () => console.log('http://localhost:3000'));