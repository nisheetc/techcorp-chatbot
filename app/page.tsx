import { ChatShell } from "@/components/chat/ChatShell";
import { getDefaultModelId, getModels } from "@/lib/models/config";

export default function Home() {
  const models = getModels();
  const defaultModelId = getDefaultModelId();

  return (
    <main className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <ChatShell models={models} defaultModelId={defaultModelId} />
    </main>
  );
}
