const express = require('express');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(express.json());

// Haversine formula to calculate distance in km
function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// POST /addSchool
app.post('/addSchool', async (req, res) => {
  const { name, address, latitude, longitude } = req.body;

  if (!name || !address || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: 'All fields (name, address, latitude, longitude) are required.' });
  }
  if (typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({ error: 'Name must be a non-empty string.' });
  }
  if (typeof address !== 'string' || address.trim() === '') {
    return res.status(400).json({ error: 'Address must be a non-empty string.' });
  }
  if (isNaN(latitude) || latitude < -90 || latitude > 90) {
    return res.status(400).json({ error: 'Latitude must be a number between -90 and 90.' });
  }
  if (isNaN(longitude) || longitude < -180 || longitude > 180) {
    return res.status(400).json({ error: 'Longitude must be a number between -180 and 180.' });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)',
      [name.trim(), address.trim(), parseFloat(latitude), parseFloat(longitude)]
    );
    res.status(201).json({ message: 'School added successfully.', schoolId: result.insertId });
  } catch (err) {
    res.status(500).json({ error: 'Database error.', details: err.message });
  }
});

// GET /listSchools
app.get('/listSchools', async (req, res) => {
  const { latitude, longitude } = req.query;

  if (latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: 'latitude and longitude query parameters are required.' });
  }
  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);
  if (isNaN(userLat) || userLat < -90 || userLat > 90) {
    return res.status(400).json({ error: 'Latitude must be a number between -90 and 90.' });
  }
  if (isNaN(userLon) || userLon < -180 || userLon > 180) {
    return res.status(400).json({ error: 'Longitude must be a number between -180 and 180.' });
  }

  try {
    const [schools] = await pool.execute('SELECT * FROM schools');
    const sorted = schools
      .map((school) => ({
        ...school,
        distance_km: parseFloat(getDistance(userLat, userLon, school.latitude, school.longitude).toFixed(2)),
      }))
      .sort((a, b) => a.distance_km - b.distance_km);

    res.json({ count: sorted.length, schools: sorted });
  } catch (err) {
    res.status(500).json({ error: 'Database error.', details: err.message });
  }
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, server };
