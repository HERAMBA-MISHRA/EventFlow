export function requireIsolatedDatabase() {
  const uri = process.env.EVENTFLOW_TEST_MONGODB_URI;
  if (!uri || !/^mongodb:\/\/127\.0\.0\.1:\d+\/\?replicaSet=testset$/.test(uri) ||
      uri !== process.env.MONGODB_URI || process.env.MONGODB_DB_NAME !== 'eventflow_automated_test' ||
      process.env.NODE_ENV !== 'test') {
    throw new Error('Database tests require the disposable replica set. Run through npm test.');
  }
}
