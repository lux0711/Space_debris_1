// server.js
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = 3000;

// Serve static files (e.g., HTML, CSS, JS)
app.use(express.static('public'));

// Endpoint to get debris data (checks project root or data/)
app.get('/debris-data', (req, res) => {
  const rootJson = path.join(__dirname, 'predicted_positions.json');
  const dataJson = path.join(__dirname, 'data', 'predicted_positions.json');
  const debrisDataPath = fs.existsSync(rootJson) ? rootJson : dataJson;
  fs.readFile(debrisDataPath, 'utf-8', (err, data) => {
    if (err) {
      console.error('Error reading JSON file:', err);
      return res.status(500).send('Error reading data');
    }
    res.json(JSON.parse(data));
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
