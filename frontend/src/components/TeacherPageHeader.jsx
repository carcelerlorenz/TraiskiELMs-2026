function TeacherPageHeader({ eyebrow, title, description, action }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-school-red px-4 py-5 text-white shadow-lg sm:px-8 sm:py-6">
      <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-school-gold/20" />
      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-red-100">
            {description}
          </p>
        </div>
        {action}
      </div>
    </section>
  );
}

export default TeacherPageHeader;
