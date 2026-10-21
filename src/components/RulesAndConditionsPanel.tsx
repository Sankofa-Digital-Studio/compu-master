"use client";

export default function RulesAndConditionsPanel() {
  return (
    <>
      <section aria-labelledby="rules-heading" className="mt-8">
        <h2 id="rules-heading" className="sr-only">
          Session Rules & Discipline
        </h2>
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-2 xl:grid-cols-4">
          <div className="sankofa-card--glass rounded-[1.5rem] p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-amber-50">Be On Time</h3>
            <p className="text-sm leading-6 text-amber-100/75">
              The official timer begins promptly. Consistent timing builds exam stamina and focus.
            </p>
          </div>
          <div className="sankofa-card--glass rounded-[1.5rem] p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-amber-50">Timer Means Timer</h3>
            <p className="text-sm leading-6 text-amber-100/75">
              Timed gates simulate exam pressure. Leaving or refreshing does not pause the session clock.
            </p>
          </div>
          <div className="sankofa-card--glass rounded-[1.5rem] p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-amber-50">Ask Early</h3>
            <p className="text-sm leading-6 text-amber-100/75">
              Ask for clarification early during practice. Guided sessions build the independence you need for exams.
            </p>
          </div>
          <div className="sankofa-card--glass rounded-[1.5rem] p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-amber-50">Device Discipline</h3>
            <p className="text-sm leading-6 text-amber-100/75">
              Until the internal exam, devices are for study and research only. Focused work produces faster mastery.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="conditions-heading"
        className="sankofa-card--glass mt-10 rounded-[2rem] p-6 shadow-sm"
      >
        <h2 id="conditions-heading" className="mb-4 text-2xl font-bold text-amber-50">
          Conditions Of Use
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[1.25rem] border border-amber-400/15 bg-black/30 p-4 text-sm leading-6 text-amber-100/80">
            Progression is evidence-based. Gates unlock as soon as prerequisite tasks demonstrate mastery.
          </div>
          <div className="rounded-[1.25rem] border border-amber-400/15 bg-black/30 p-4 text-sm leading-6 text-amber-100/80">
            This platform is dedicated to practical application, error recovery, timing, and tangible proof.
          </div>
          <div className="rounded-[1.25rem] border border-amber-400/15 bg-black/30 p-4 text-sm leading-6 text-amber-100/80">
            Active engagement in guided practice unlocks targeted reinforcement tasks on the same concept.
          </div>
          <div className="rounded-[1.25rem] border border-amber-400/15 bg-black/30 p-4 text-sm leading-6 text-amber-100/80">
            Focus on genuine understanding over routine motion. Reach the required standard here so exam day is controlled and calm.
          </div>
        </div>
      </section>
    </>
  );
}
