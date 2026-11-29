import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

/**
 * Before the journey: the backend readies the TEST database (current migrations, app_api login,
 * the e2e planner's company). It reads Backend/.env.test and refuses the live database.
 */
export default function globalSetup(): void {
  execSync('npm run e2e:prepare', {
    cwd: resolve(import.meta.dirname, '..', process.env.E2E_BACKEND_DIR ?? '../Backend'),
    stdio: 'inherit',
  });
}
