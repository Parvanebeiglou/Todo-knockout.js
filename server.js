const express = require('express');
const cors = require('cors');
const fs = require('fs');

const app = express();

app.use(cors());
app.use(express.json());

app.post('/api/todos', (req, res) => {
  fs.writeFileSync(
    'todos.json',
    JSON.stringify(req.body, null, 2)
  );

  res.json({ message: 'Upload successful!' });
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});