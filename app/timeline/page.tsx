import { Suspense } from "react";
import { TimelineView } from "@/components/timeline-view";

export default function TimelinePage() {
  return (
    <Suspense fallback={<p className="m">불러오는 중…</p>}>
      <TimelineView />
    </Suspense>
  );
}
