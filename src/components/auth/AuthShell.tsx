import type { ReactNode } from 'react';
import styles from './auth.module.css';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className={styles.shell}>
      <section className={styles.content}>
        <div className={styles.formWrap}>{children}</div>
      </section>
    </main>
  );
}
