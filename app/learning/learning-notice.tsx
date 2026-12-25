import Link from "next/link";
import ThemeSelector from "../theme-selector";
import styles from "../topics/python-setup/lesson-lab.module.css";

export default function LearningNotice({ title, children }: { title: string; children: React.ReactNode }) {
  return <main className={`${styles.lab} ${styles.authPage}`}>
    <section className={styles.authCard}>
      <div className={styles.authControls}>
        <Link className={styles.backLink} href="/">← Back to portfolio</Link>
        <ThemeSelector />
      </div>
      <p className={styles.kicker}>LEARNING LAB</p>
      <h1>{title}</h1>
      {children}
    </section>
  </main>;
}
