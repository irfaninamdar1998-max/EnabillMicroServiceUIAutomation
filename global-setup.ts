import fs from 'fs';
import path from 'path';

export default async () => {
  const rootDir = process.cwd();

  const configDir = path.join(rootDir, 'allure-config');
  const resultsDir = path.join(rootDir, 'allure-results');
  const reportDir = path.join(rootDir, 'allure-report');

  // Ensure allure-results exists
  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir);
  }

  // ---------- ENVIRONMENT ----------
  const envFile = path.join(configDir, 'environment.properties');
  if (fs.existsSync(envFile)) {
    fs.copyFileSync(
      envFile,
      path.join(resultsDir, 'environment.properties')
    );
  }

  // ---------- EXECUTOR ----------
  const execFile = path.join(configDir, 'executor.json');
  if (fs.existsSync(execFile)) {
    fs.copyFileSync(
      execFile,
      path.join(resultsDir, 'executor.json')
    );
  }

  // // ---------- TREND (history) ----------
  // const historyFrom = path.join(reportDir, 'history');
  // const historyTo = path.join(resultsDir, 'history');

  // if (fs.existsSync(historyFrom)) {
  //   fs.mkdirSync(historyTo, { recursive: true });
  //   fs.cpSync(historyFrom, historyTo, { recursive: true });
  //   console.log('✅ Allure history copied for Trend');
  // }

  // console.log('✅ Global setup completed');
};
