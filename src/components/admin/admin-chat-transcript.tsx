import { ExternalLink, MessageSquare } from "lucide-react";
import { parseChatImageMessage } from "@/lib/utils/chat-image";
import { stripSystemPrefix } from "@/lib/utils/transaction-messages";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface AdminTranscriptMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  unsentAt: string | null;
}

interface AdminChatTranscriptProps {
  title: string;
  messages: AdminTranscriptMessage[];
}

export function AdminChatTranscript({ title, messages }: AdminChatTranscriptProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between gap-2 text-base">
          <span className="flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4 text-primary" />
            {title}
          </span>
          <Badge variant="secondary" className="text-[11px]">{messages.length} messages</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">No messages recorded.</p>
        ) : (
          <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1 text-xs">
            {messages.map((m) => {
              const img = parseChatImageMessage(m.body);
              const text = stripSystemPrefix(m.body);
              return (
                <div
                  key={m.id}
                  className={`rounded-lg border p-2.5 ${
                    m.unsentAt ? "border-destructive/40 bg-destructive/5" : "border-border bg-muted/20"
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-foreground">{m.senderName}</span>
                      {m.unsentAt && (
                        <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                          Unsent (original kept)
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {img ? (
                    <div className="space-y-1.5">
                      <a
                        href={img.imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        View Chat Photo <ExternalLink className="h-3 w-3" />
                      </a>
                      {img.caption && <p className="whitespace-pre-wrap break-words">{img.caption}</p>}
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words text-foreground">{text}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
