import React from "react";

export default function PageHeader({ title, subtitle, action, testId }) {
  return (
    <div className="flex items-start justify-between mb-6 gap-4" data-testid={testId}>
      <div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-semibold">
          {subtitle}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
          {title}
        </h1>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
