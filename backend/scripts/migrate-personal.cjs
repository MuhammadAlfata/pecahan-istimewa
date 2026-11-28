const mongoose = require('mongoose');
const Session = require('../models/Session');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI must be explicitly supplied.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const historical = { verification: { $exists: false } };
  if (!process.argv.includes('--apply')) {
    console.log(`${await Session.countDocuments(historical)} historical personal records eligible for classification.`);
    return;
  }
  const result = await Session.updateMany(historical, [{
    $set: {
      verification: 'legacy-unverified',
      assessmentMode: { $ifNull: ['$assessmentMode', 'personal'] },
      schemaVersion: { $ifNull: ['$schemaVersion', 1] },
    },
  }], { updatePipeline: true });
  console.log(`${result.modifiedCount} historical personal records classified.`);
}

main().catch((error) => {
  console.error('Migration failed:', error.name === 'Error' && !process.env.MONGODB_URI ? error.message : error.name);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
