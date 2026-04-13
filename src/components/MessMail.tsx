import * as React from "react";
import { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { db, OperationType, handleFirestoreError } from "@/src/lib/firebase";
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy, getDocs } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Send, Inbox, SendHorizontal, Search, User as UserIcon } from "lucide-react";
import { format } from "date-fns";

export default function MessMail({ user }: { user: User }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [sentMessages, setSentMessages] = useState<any[]>([]);
  const [view, setView] = useState<'inbox' | 'sent' | 'compose'>('inbox');
  const [recipientEmail, setRecipientEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const qInbox = query(
      collection(db, "messages"),
      where("receiverId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const qSent = query(
      collection(db, "messages"),
      where("senderId", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubInbox = onSnapshot(qInbox, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, "messages"));

    const unsubSent = onSnapshot(qSent, (snapshot) => {
      setSentMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => handleFirestoreError(err, OperationType.LIST, "messages"));

    return () => {
      unsubInbox();
      unsubSent();
    };
  }, [user.uid]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail || !subject || !body) {
      toast.error("Please fill in all fields.");
      return;
    }

    setSending(true);
    try {
      // Find user by email
      const userQuery = query(collection(db, "users"), where("email", "==", recipientEmail));
      const userSnapshot = await getDocs(userQuery);
      
      if (userSnapshot.empty) {
        toast.error("User not found with this email.");
        setSending(false);
        return;
      }

      const receiverId = userSnapshot.docs[0].id;

      await addDoc(collection(db, "messages"), {
        senderId: user.uid,
        senderEmail: user.email,
        senderName: user.displayName,
        receiverId,
        subject,
        body,
        read: false,
        createdAt: serverTimestamp(),
      });

      toast.success("Message sent successfully!");
      setRecipientEmail("");
      setSubject("");
      setBody("");
      setView('sent');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "messages");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[700px] gap-6 overflow-hidden rounded-2xl border bg-white shadow-xl">
      <div className="w-64 border-r bg-zinc-50 p-4">
        <div className="space-y-2">
          <Button 
            variant={view === 'compose' ? 'default' : 'ghost'} 
            className="w-full justify-start gap-2 bg-zinc-900 text-white hover:bg-zinc-800"
            onClick={() => setView('compose')}
          >
            <Send size={18} />
            Compose
          </Button>
          <Separator className="my-4" />
          <Button 
            variant={view === 'inbox' ? 'secondary' : 'ghost'} 
            className="w-full justify-start gap-2"
            onClick={() => setView('inbox')}
          >
            <Inbox size={18} />
            Inbox
            {messages.filter(m => !m.read).length > 0 && (
              <Badge className="ml-auto bg-zinc-900">{messages.filter(m => !m.read).length}</Badge>
            )}
          </Button>
          <Button 
            variant={view === 'sent' ? 'secondary' : 'ghost'} 
            className="w-full justify-start gap-2"
            onClick={() => setView('sent')}
          >
            <SendHorizontal size={18} />
            Sent
          </Button>
        </div>
      </div>

      <div className="flex-1 p-6">
        {view === 'compose' ? (
          <div className="mx-auto max-w-2xl space-y-6">
            <h2 className="text-2xl font-bold tracking-tight">New Message</h2>
            <form onSubmit={handleSendMessage} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">To (Email)</label>
                <Input 
                  placeholder="recipient@example.com" 
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Subject</label>
                <Input 
                  placeholder="Regarding the job application..." 
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Message</label>
                <Textarea 
                  placeholder="Write your message here..." 
                  rows={10}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={sending} className="w-full bg-zinc-900 text-white">
                {sending ? "Sending..." : "Send Message"}
              </Button>
            </form>
          </div>
        ) : (
          <div className="h-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold tracking-tight">
                {view === 'inbox' ? 'Inbox' : 'Sent Messages'}
              </h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input className="pl-10" placeholder="Search messages..." />
              </div>
            </div>

            <ScrollArea className="h-[580px]">
              <div className="space-y-2 pr-4">
                {(view === 'inbox' ? messages : sentMessages).length === 0 ? (
                  <div className="flex h-64 flex-col items-center justify-center text-zinc-400">
                    <Inbox size={48} className="mb-4 opacity-20" />
                    <p>No messages yet.</p>
                  </div>
                ) : (
                  (view === 'inbox' ? messages : sentMessages).map((msg) => (
                    <Card key={msg.id} className="cursor-pointer transition-colors hover:bg-zinc-50">
                      <CardContent className="flex items-center gap-4 p-4">
                        <Avatar>
                          <AvatarFallback className="bg-zinc-100 text-zinc-900">
                            <UserIcon size={18} />
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 overflow-hidden">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-zinc-900">
                              {view === 'inbox' ? msg.senderName || msg.senderEmail : `To: ${msg.receiverId}`}
                            </span>
                            <span className="text-xs text-zinc-400">
                              {msg.createdAt?.toDate ? format(msg.createdAt.toDate(), 'MMM d, h:mm a') : 'Just now'}
                            </span>
                          </div>
                          <p className="font-medium text-zinc-800">{msg.subject}</p>
                          <p className="truncate text-sm text-zinc-500">{msg.body}</p>
                        </div>
                        {view === 'inbox' && !msg.read && (
                          <div className="h-2 w-2 rounded-full bg-zinc-900" />
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  );
}
