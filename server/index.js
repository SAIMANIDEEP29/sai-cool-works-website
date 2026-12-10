const app = require('./app');
const { initDatabase } = require('./db');

const PORT = Number(process.env.PORT || 5000);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Sai Cool Works server listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
