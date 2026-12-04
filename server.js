const express = require('express');
const cors = require('cors');
const fs = require('fs');

const app = express();

app.use(cors());
app.use(express.json());

app.post('/api/todos', (req, res) => {
  fs.writeFileSync('todos.json', JSON.stringify(req.body, null, 2));

  res.json({ message: 'Upload successful!' });
});

app.get('/api/todos', (req, res) => {
  try {
    if (!fs.existsSync('todos.json')) {
      return res.json([]);
    }

    const todos = JSON.parse(fs.readFileSync('todos.json', 'utf8'));

    res.json(todos);
  } catch (error) {
    res.status(500).json({
      error: 'Could not read todos.',
    });
  }
});
app.listen(3000, () => {
  console.log('Server running on port 3000');
});
