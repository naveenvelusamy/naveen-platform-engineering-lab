"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { SavedProgress } from "@/lib/learning/progress";
import { useSavedProgress } from "./use-saved-progress";
import ThemeSelector from "../../theme-selector";
import styles from "./lesson-lab.module.css";

import { buildBeginnerPath } from "./content/beginner-path";
import { legacyLessons } from "./content/legacy-lessons";
import { lessons } from "./content/chapter-one";

type WorkerStatus = "loading" | "ready" | "running" | "error";
type WorkerResponse =
  | { type: "ready"; pythonVersion: string }
  | { type: "result"; id: number; ok: boolean; output: string }
  | { type: "error"; message: string };
const beginnerPath = buildBeginnerPath(lessons);
const steps = [...lessons, ...legacyLessons];
const beginnerIds = new Set(lessons.map((lesson) => lesson.id));
const starterCode = Object.fromEntries(steps.map((lesson) => [lesson.id, lesson.example]));

export default function LessonLab({ initialProgress, learnerName, accountId }: { initialProgress: SavedProgress; learnerName: string; accountId: string }) {
  const { saveStatus, saveChange, retrySave } = useSavedProgress(accountId);
  const [activeStepId, setActiveStepId] = useState(() => lessons.find((lesson) => !initialProgress.completed.includes(lesson.id))?.id ?? steps[0].id);
  const [completed, setCompleted] = useState<Set<string>>(() => new Set(initialProgress.completed));
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizMessage, setQuizMessage] = useState("");
  const [codeByStep, setCodeByStep] = useState<Record<string, string>>(starterCode);
  const [output, setOutput] = useState("Your program output will appear here.");
  const [runnerStatus, setRunnerStatus] = useState<WorkerStatus>("loading");
  const [pythonVersion, setPythonVersion] = useState("");
  const [quizPassed, setQuizPassed] = useState<Set<string>>(() => new Set(initialProgress.quizzes));
  const [attemptedExercises, setAttemptedExercises] = useState<Set<string>>(() => new Set(initialProgress.practices));
  const [prediction, setPrediction] = useState("");
  const [showExpected, setShowExpected] = useState(false);
  const [observedLessonId, setObservedLessonId] = useState("");
  const [inputByStep, setInputByStep] = useState<Record<string, string>>(() => Object.fromEntries(steps.map((lesson) => [lesson.id, lesson.stdin ?? ""])));
  const [editorTask, setEditorTask] = useState("Example");
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const runLessonIdRef = useRef("");
  const timeoutRef = useRef<number | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const activeStep = steps.find((step) => step.id === activeStepId) ?? steps[0];
  const activeCode = codeByStep[activeStep.id] ?? "";
  const teaching = activeStep.teaching;
  const showProgramInput = lessons.findIndex((lesson) => lesson.id === activeStep.id) >= 5;
  const doneCount = lessons.filter((lesson) => completed.has(lesson.id)).length;
  const quizCount = lessons.filter((lesson) => quizPassed.has(lesson.id)).length;
  const practiceCount = lessons.reduce((count, lesson) => count + lesson.exercises.filter((_, index) => attemptedExercises.has(`${lesson.id}-${index}`)).length, 0);
  const progress = Math.round((doneCount / lessons.length) * 100);
  const createWorker = useCallback(() => {
    workerRef.current?.terminate();
    const worker = new Worker("/python.worker.js", {
      type: "module",
    });
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const { data } = event;
      if (workerRef.current !== worker) return;
      if (data.type === "ready") {
        setPythonVersion(data.pythonVersion);
        setRunnerStatus("ready");
      } else if (data.type === "result") {
        if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
        if (data.id !== requestIdRef.current) return;
        setOutput(data.output || "(Program finished without producing output.)");
        if (data.ok) setObservedLessonId(runLessonIdRef.current);
        setRunnerStatus("ready");
      } else {
        setOutput(data.message);
        setRunnerStatus("error");
      }
    };

    worker.onerror = (event) => {
      if (workerRef.current !== worker) return;
      setOutput(`Python worker failed to load: ${event.message || "Unknown worker error"}`);
      setRunnerStatus("error");
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    createWorker();
    return () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [createWorker]);

  function completeAndContinue() {
    setCompleted((previous) => new Set(previous).add(activeStep.id));
    saveChange({ kind: "lesson", itemId: activeStep.id, checked: true });
    const nextStep = steps[steps.findIndex((step) => step.id === activeStep.id) + 1];
    if (nextStep && (!beginnerIds.has(activeStep.id) || beginnerIds.has(nextStep.id))) selectStep(nextStep.id);
  }

  function selectStep(stepId: string) {
    setActiveStepId(stepId);
    setOutput("Run the example or edit it to try your own Python.");
    setQuizMessage("");
    setQuizChoice(null);
    setPrediction("");
    setShowExpected(false);
    setEditorTask("Saved workspace");
  }

  function editCode(value: string) {
    setCodeByStep((previous) => ({ ...previous, [activeStep.id]: value }));
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Tab") {
      event.preventDefault();
      const editor = event.currentTarget;
      const cursor = editor.selectionStart;
      const nextCode = `${activeCode.slice(0, cursor)}    ${activeCode.slice(editor.selectionEnd)}`;
      editCode(nextCode);
      requestAnimationFrame(() => editorRef.current?.setSelectionRange(cursor + 4, cursor + 4));
    } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      runCode();
    }
  }

  function runCode() {
    if (runnerStatus !== "ready" || !workerRef.current || !activeCode.trim()) return;
    const id = ++requestIdRef.current;
    runLessonIdRef.current = activeStep.id;
    setRunnerStatus("running");
    setOutput("Running your Python program…");
    workerRef.current.postMessage({ type: "run", id, code: activeCode, stdin: inputByStep[activeStep.id] ?? "" });
    timeoutRef.current = window.setTimeout(() => {
      const worker = workerRef.current;
      if (!worker || id !== requestIdRef.current) return;
      worker.terminate();
      workerRef.current = null;
      timeoutRef.current = null;
      setOutput("Execution stopped after 8 seconds. Check for an infinite loop, then try again.");
      setRunnerStatus("loading");
      createWorker();
    }, 8000);
  }

  function stopCode() {
    requestIdRef.current += 1;
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
    setOutput("Execution stopped. Restarting the Python runtime…");
    setRunnerStatus("loading");
    createWorker();
  }

  function submitQuiz() {
    if (quizChoice === null) return;
    const correct = quizChoice === activeStep.quiz.answer;
    setQuizMessage(`${correct ? "Correct. " : "Try again. "}${activeStep.quiz.options[quizChoice].explanation}`);
    if (correct) {
      setQuizPassed((previous) => new Set(previous).add(activeStep.id));
      saveChange({ kind: "quiz", itemId: activeStep.id, checked: true });
    }
  }

  function loadExercise(index: number) {
    editCode(activeStep.exercises[index].starter);
    setInputByStep((previous) => ({ ...previous, [activeStep.id]: activeStep.exercises[index].stdin ?? "" }));
    setEditorTask(activeStep.exercises[index].title);
    setOutput("Exercise loaded. Predict the result, write your code, then run and compare with the expected result.");
    editorRef.current?.focus();
  }

  return (
    <main className={styles.lab}>
      <aside className={styles.sidebar} aria-label="Python learning lab">
        <Link className={styles.backLink} href="/#about">← <span>Back to portfolio</span></Link>
        <Link className={styles.brand} href="/" aria-label="Naveen Velusamy home">
          <span className={styles.brandMark}>N</span>
          <span>Learning Lab</span>
        </Link>
        <div className={styles.courseTitle}>
          <span>PYTHON FOR DEVOPS</span>
          <h2>01 — Python Fundamentals</h2>
        </div>
        <div className={styles.progressBlock}>
          <div className={styles.progressHeading}><span>Lab progress</span><strong>{progress}%</strong></div>
          <div className={styles.progressTrack} role="progressbar" aria-label="Lab progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <div className={styles.stats}>
            <div><strong>{doneCount}</strong><span>Done</span></div>
            <div><strong>{quizCount}/{lessons.length}</strong><span>Quizzes</span></div>
            <div><strong>{practiceCount}/{lessons.length * 2}</strong><span>Practiced</span></div>
          </div>
        </div>
        <nav className={styles.stepNav} aria-label="Lab steps">
          <p className={styles.navLabel}>BEGINNER LEARNING PATH</p>
          {steps.map((step, index) => {
            return (
              <button
                className={`${styles.stepButton} ${activeStep.id === step.id ? styles.stepActive : ""}`}
                type="button"
                key={step.id}
                disabled={runnerStatus === "running"}
                onClick={() => selectStep(step.id)}
                aria-current={activeStep.id === step.id ? "step" : undefined}
              >
                <span className={`${styles.stepIcon} ${completed.has(step.id) ? styles.stepDone : ""}`}>
                  {completed.has(step.id) ? "✓" : beginnerIds.has(step.id) ? String(index + 1).padStart(2, "0") : "+"}
                </span>
                <span className={styles.stepText}>
                  <small>{beginnerIds.has(step.id) ? "Beginner" : "Optional · earlier edition"}</small>
                  <span>{step.title}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <section className={styles.accountPanel} aria-label="Your learning account">
          <p>Signed in as {learnerName}</p>
          <p className={saveStatus === "error" ? styles.saveError : styles.saveNotice} role="status">
            {saveStatus === "saved" ? "Progress saved to your account" : saveStatus === "saving" ? "Saving progress…" : "Progress is not saved yet. Check your connection and retry. If your session expired or your account changed, reopen the lab after signing in."}
          </p>
          {saveStatus === "error" ? <button type="button" className={styles.clearButton} onClick={() => void retrySave()}>Retry saving</button> : null}
          <form action="/learning/auth/signout" method="post"><button className={styles.clearButton} type="submit">Sign out</button></form>
        </section>
        <div className={styles.sidebarFooter}>
          <ThemeSelector />
          <span>Theme</span>
          <Link href="/engineering-work">Engineering work ↗</Link>
        </div>
      </aside>

      <section className={styles.workspace}>
        <header className={styles.lessonHeader}>
          <div>
            <p className={styles.kicker}>PYTHON FUNDAMENTALS <span>·</span> {beginnerIds.has(activeStep.id) ? `LESSON ${String(lessons.findIndex((step) => step.id === activeStep.id) + 1).padStart(2, "0")}` : "OPTIONAL TOPIC"}</p>
            {teaching ? <span className={styles.levelBadge}>Beginner</span> : null}
            <h1>{activeStep.title}</h1>
          </div>
          <div className={styles.headerBadge}><span /> {runnerStatus === "ready" ? `Python ${pythonVersion} ready` : runnerStatus === "running" ? "Program running" : runnerStatus === "error" ? "Runtime error" : "Loading Python runtime"}</div>
        </header>
        <article className={styles.lessonContent} key={activeStep.id}>
          {(!teaching || activeStep.id === "why-python") ? <p className={styles.lead}>{activeStep.explanation}</p> : null}
          {teaching ? (
            <>
              <section className={styles.learningSection} aria-labelledby="what-python">
                <h2 id="what-python">{activeStep.id === "why-python" ? "What is Python?" : "What is it?"}</h2><p>{teaching.what}</p>
                <h3>Why do we need it?</h3><p>{teaching.why}</p>
              </section>
              <section className={styles.learningSection} aria-labelledby="first-instruction">
                <h2 id="first-instruction">{activeStep.id === "why-python" ? "Your first instruction" : "A small example"}</h2>
                <pre><code>{activeStep.example}</code></pre><p>{activeStep.walkthrough}</p>
                <h3>Understand the code</h3>
                <ul>{teaching.syntax.map((part) => <li key={part.code}><code>{part.code}</code> — {part.meaning}</li>)}</ul>
              </section>
              <section className={styles.learningSection} aria-labelledby="predict-output">
                <h2 id="predict-output">Predict the output</h2>
                <p>{teaching.prediction}</p>
                <label htmlFor="output-prediction">My prediction</label>
                <input className={styles.predictionInput} id="output-prediction" value={prediction} onChange={(event) => setPrediction(event.target.value)} placeholder="Type what you expect to see" />
                <button className={styles.primaryButton} type="button" onClick={() => setShowExpected(true)}>Compare with expected output</button>
                {showExpected ? <div className={styles.expectedOutput}><p className={styles.kicker}>EXPECTED OUTPUT</p><pre>{teaching.expected}</pre><p>Compare this result with your prediction. Explain any difference before moving on.</p></div> : null}
              </section>
              <section className={styles.learningSection} aria-labelledby="run-observe">
                <h2 id="run-observe">Run and observe</h2>
                <p>The Python editor below contains the example. Press Run, then look at OUTPUT. Does the result match your prediction? Change one value and predict again.</p>
                <button className={styles.primaryButton} type="button" onClick={() => { editorRef.current?.focus(); editorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }}>Go to the editor</button>
                {observedLessonId === activeStep.id ? <p role="status">Your program ran. Compare the result with what you expected, then try a small change.</p> : null}
              </section>
              {teaching.extras?.map((extra) => <section className={styles.learningSection} key={extra.title}>
                <h2>{extra.title}</h2><p>{extra.explanation}</p><pre><code>{extra.code}</code></pre>
                <p>Predict this result before trying it. Loading the example replaces the current editor text.</p>
                <button className={styles.primaryButton} type="button" disabled={runnerStatus === "running"} onClick={() => { editCode(extra.code); setEditorTask(extra.title); setOutput("Example loaded. Predict its output, then Run."); }}>Try this example</button>
                <details><summary>Compare the expected output</summary><pre>{extra.expected}</pre></details>
              </section>)}
              <div className={styles.callout}><strong>Where this helps in automation</strong><p>{activeStep.useCase}</p></div>
              <h2>Now it’s your turn</h2>
              <p>Try the everyday exercise first, then apply the same idea to the automation exercise. Work from the requirement, predict the result, and write your own code.</p>
              <p>Loading practice replaces the current code. Copy any work you want to keep first. Open hints only when you need them; they do not open automatically.</p>
            </>
          ) : (
            <>
              <h2>Learning outcomes</h2>
              <ul>{activeStep.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul>
              <h2>Syntax in action</h2>
              <pre><code>{activeStep.example}</code></pre>
              <p>{activeStep.walkthrough}</p>
              <div className={styles.callout}><strong>DevOps use case</strong><p>{activeStep.useCase}</p></div>
              <h2>Practice independently</h2>
              <p>Load an exercise to replace the current editor text. Copy any work you want to keep first. Open hints as needed, then compare your output yourself.</p>
            </>
          )}
          {activeStep.exercises.map((exercise, index) => {
            const exerciseId = `${activeStep.id}-${index}`;
            return (
              <section key={exerciseId} className={styles.callout} aria-label={exercise.title}>
                <h3>{exercise.title}</h3>
                <p>{exercise.prompt}</p>
                <button type="button" className={styles.primaryButton} disabled={runnerStatus === "running"} onClick={() => loadExercise(index)}>{exercise.starter.trim() ? "Load exercise starter" : "Start with an empty editor"}</button>
                <details><summary>Hint 1: getting started</summary><p>{exercise.hints[0]}</p>
                  <details><summary>Hint 2: next step</summary><p>{exercise.hints[1]}</p>
                    {exercise.hints[2] ? <details><summary>Hint 3: bring it together</summary><p>{exercise.hints[2]}</p></details> : null}
                  </details>
                </details>
                <details><summary>Expected result (compare after trying)</summary><pre>{exercise.expected}</pre></details>
                <label><input type="checkbox" checked={attemptedExercises.has(exerciseId)} onChange={(event) => {
                  saveChange({ kind: "practice", itemId: exerciseId, checked: event.target.checked });
                  setAttemptedExercises((previous) => {
                    const next = new Set(previous);
                    if (event.target.checked) next.add(exerciseId); else next.delete(exerciseId);
                    return next;
                  });
                }} /> I ran my code and compared the result.</label>
              </section>
            );
          })}
          {teaching ? <section className={styles.learningSection}><h2>If something goes wrong</h2><ul>{teaching.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul><p>After fixing one thing, run the program again. A mistake is useful feedback while you learn.</p></section> : null}
          <h2>Quick quiz</h2>
          <fieldset className={styles.quizOptions}>
            <legend>{activeStep.quiz.question}</legend>
            {activeStep.quiz.options.map((option, index) => (
              <label className={`${styles.quizOption} ${quizChoice === index ? styles.quizSelected : ""}`} key={option.text}>
                <input type="radio" name={`quiz-${activeStep.id}`} checked={quizChoice === index} onChange={() => { setQuizChoice(index); setQuizMessage(""); }} />
                <span className={styles.radioMark} /><span>{option.text}</span>
              </label>
            ))}
          </fieldset>
          <button className={styles.primaryButton} type="button" disabled={quizChoice === null} onClick={submitQuiz}>Check answer</button>
          {quizMessage ? <p className={styles.quizFeedback} role="status">{quizMessage}</p> : null}
          {teaching ? <section className={styles.learningSection}><h2>What you learned</h2><p>{teaching.recap}</p><ul>{activeStep.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul></section> : null}
          <p>Practice reviews are your own confirmation, not automatic grading. Lesson completion, quiz passes, and exercise reviews are saved to your account. Code and program input stay in this page session.</p>
          <p>Complete both practice reviews and pass this lesson’s quiz to mark it complete.</p>
          <button className={styles.primaryButton} type="button" disabled={runnerStatus === "running" || (!completed.has(activeStep.id) && (!quizPassed.has(activeStep.id) || !activeStep.exercises.every((_, index) => attemptedExercises.has(`${activeStep.id}-${index}`))))} onClick={completeAndContinue}>
            {completed.has(activeStep.id) ? "Lesson complete ✓" : "Mark lesson complete"}
          </button>
          {teaching ? <details className={styles.learningSection}>
            <summary>Your beginner learning path</summary>
            <ol className={styles.curriculumPath}>{beginnerPath.map((lesson, index) => <li key={lesson.id}><strong>{String(index + 1).padStart(2, "0")} · {lesson.topic}</strong><p>{lesson.focus}</p></li>)}</ol>
            <p>Previously completed topics remain complete. New lessons have their own practice and quiz. Optional modules and JSON material from the earlier edition remains available in the sidebar.</p>
            <p>After fundamentals: modules, virtual environments, files, JSON, APIs, testing, and DevOps automation. Each future stage will build on what you can already write independently.</p>
          </details> : null}
          {doneCount === lessons.length ? <p className={styles.finishNote}>Chapter 1 complete. Revisit any lesson to practice again.</p> : null}
        </article>

        <section className={`${styles.runner} ${showProgramInput ? styles.runnerWithInput : ""}`} aria-label="Python code editor and output">
          <div className={styles.runnerHeader}>
            <div className={styles.runnerTitle}><span className={styles.terminalDot} /> Python editor · {editorTask} <span className={styles.runtimeTag}>{runnerStatus === "ready" ? `PYTHON ${pythonVersion}` : runnerStatus.toUpperCase()}</span></div>
            <div className={styles.runnerActions}>
              <button className={styles.clearButton} type="button" onClick={() => { editCode(starterCode[activeStep.id]); setInputByStep((previous) => ({ ...previous, [activeStep.id]: activeStep.stdin ?? "" })); setEditorTask("Example"); }} disabled={runnerStatus === "running"}>Reset example</button>
              {runnerStatus === "running" ? (
                <button className={styles.stopButton} type="button" onClick={stopCode}>Stop</button>
              ) : runnerStatus === "error" ? (
                <button className={styles.runButton} type="button" onClick={() => { setRunnerStatus("loading"); createWorker(); }}>Retry Python</button>
              ) : (
                <button className={styles.runButton} type="button" onClick={runCode} disabled={runnerStatus !== "ready" || !activeCode.trim()}>
                  {runnerStatus === "loading" ? "Loading Python…" : "▶ Run"}
                </button>
              )}
            </div>
          </div>
          <label className={styles.editorLabel} htmlFor="python-code">Python source code</label>
          <textarea
            id="python-code"
            ref={editorRef}
            className={styles.codeEditor}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            value={activeCode}
            onChange={(event) => editCode(event.target.value)}
            onKeyDown={handleEditorKeyDown}
            aria-label="Edit Python program"
          />
          {showProgramInput ? <div className={styles.programInput}>
            <label htmlFor="program-input">Program input (for input calls)</label>
            <textarea id="program-input" value={inputByStep[activeStep.id] ?? ""} rows={2} spellCheck={false} disabled={runnerStatus === "running"} onChange={(event) => setInputByStep((previous) => ({ ...previous, [activeStep.id]: event.target.value }))} aria-describedby="input-help" />
            <p id="input-help">Enter answers before Run, one per line. Input is read in order; an empty box supplies no answers. Answers are not echoed into output. Input text is not saved after a page reload.</p>
          </div> : null}
          <div className={styles.outputHeader}><span>OUTPUT</span><button className={styles.clearButton} type="button" onClick={() => setOutput("")}>Clear output</button></div>
          <pre className={styles.programOutput} aria-live="polite" aria-label="Program output">{output}</pre>
          <p className={styles.runnerDisclaimer}>Real Python runs locally in your browser using WebAssembly. Code is not sent to a server. This is not a Linux shell; third-party package installs and OS commands are unavailable.</p>
        </section>
      </section>
    </main>
  );
}
