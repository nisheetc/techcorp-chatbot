"use client";

import { DownloadIcon } from "@/components/ui/icons";
import {
  sessionUsageExportFilename,
  sessionUsageToCsv,
  sessionUsageToJson,
} from "@/lib/usage/export";
import type { SessionUsage } from "@/lib/usage/types";

function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

type UsageExportProps = {
  usage: SessionUsage;
};

export function UsageExport({ usage }: UsageExportProps) {
  const handleCsvExport = () => {
    downloadTextFile(
      sessionUsageToCsv(usage),
      sessionUsageExportFilename("csv"),
      "text/csv;charset=utf-8",
    );
  };

  const handleJsonExport = () => {
    downloadTextFile(
      sessionUsageToJson(usage),
      sessionUsageExportFilename("json"),
      "application/json;charset=utf-8",
    );
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={handleCsvExport}
        className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-slate-100"
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        CSV
      </button>
      <button
        type="button"
        onClick={handleJsonExport}
        className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/10 hover:text-slate-100"
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        JSON
      </button>
    </div>
  );
}
