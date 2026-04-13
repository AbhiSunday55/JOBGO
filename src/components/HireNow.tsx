import * as React from "react";
import { useState, useEffect } from "react";
import { User } from "firebase/auth";
import { db, OperationType, handleFirestoreError } from "@/src/lib/firebase";
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, updateDoc, doc } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Briefcase, MapPin, Building2, Clock, Plus, Search, Filter } from "lucide-react";
import { format } from "date-fns";

export default function HireNow({ user, userRole }: { user: User, userRole: string | null }) {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Job Posting State
  const [newJob, setNewJob] = useState({
    title: "",
    company: "",
    location: "",
    description: "",
    type: "full-time",
  });
  const [posting, setPosting] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setJobs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, "jobs"));

    return () => unsubscribe();
  }, []);

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJob.title || !newJob.company || !newJob.location || !newJob.description) {
      toast.error("Please fill in all fields.");
      return;
    }

    setPosting(true);
    try {
      await addDoc(collection(db, "jobs"), {
        ...newJob,
        recruiterId: user.uid,
        createdAt: serverTimestamp(),
      });
      toast.success("Job posted successfully!");
      setIsDialogOpen(false);
      setNewJob({ title: "", company: "", location: "", description: "", type: "full-time" });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, "jobs");
    } finally {
      setPosting(false);
    }
  };

  const handleBecomeRecruiter = async () => {
    try {
      await updateDoc(doc(db, "users", user.uid), { role: "recruiter" });
      toast.success("You are now a Recruiter! You can post jobs.");
      window.location.reload(); // Refresh to update role in App state
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, "users");
    }
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Job Portal</h2>
          <p className="text-zinc-500">Discover your next career move or find top talent.</p>
        </div>

        <div className="flex gap-3">
          {userRole === 'recruiter' ? (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-zinc-900 text-white hover:bg-zinc-800">
                  <Plus className="mr-2 h-4 w-4" />
                  Post a Job
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Post a New Job</DialogTitle>
                </DialogHeader>
                <form onSubmit={handlePostJob} className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Job Title</Label>
                    <Input 
                      placeholder="e.g. Senior Frontend Engineer" 
                      value={newJob.title}
                      onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Company</Label>
                      <Input 
                        placeholder="Google" 
                        value={newJob.company}
                        onChange={(e) => setNewJob({...newJob, company: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <Input 
                        placeholder="Remote or City" 
                        value={newJob.location}
                        onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Job Description</Label>
                    <Textarea 
                      placeholder="Describe the role, requirements, and benefits..." 
                      rows={6}
                      value={newJob.description}
                      onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                    />
                  </div>
                  <Button type="submit" disabled={posting} className="w-full bg-zinc-900 text-white">
                    {posting ? "Posting..." : "Post Job Opportunity"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          ) : (
            <Button variant="outline" onClick={handleBecomeRecruiter}>
              Become a Recruiter
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input 
            className="pl-10 h-12 rounded-xl" 
            placeholder="Search by title, company, or location..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button variant="outline" className="h-12 rounded-xl px-6">
          <Filter className="mr-2 h-4 w-4" />
          Filters
        </Button>
      </div>

      <ScrollArea className="h-[600px]">
        <div className="grid grid-cols-1 gap-4 pr-4 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            Array(6).fill(0).map((_, i) => (
              <Card key={i} className="animate-pulse bg-zinc-100 h-48" />
            ))
          ) : filteredJobs.length === 0 ? (
            <div className="col-span-full py-20 text-center text-zinc-400">
              <Briefcase size={48} className="mx-auto mb-4 opacity-20" />
              <p>No jobs found matching your search.</p>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <Card key={job.id} className="group overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <Badge variant="secondary" className="bg-zinc-100 text-zinc-600 uppercase text-[10px] font-bold">
                      {job.type}
                    </Badge>
                    <span className="text-[10px] text-zinc-400">
                      {job.createdAt?.toDate ? format(job.createdAt.toDate(), 'MMM d') : 'New'}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-xl group-hover:text-zinc-900">{job.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1">
                    <Building2 size={14} />
                    {job.company}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="mb-4 flex items-center gap-3 text-sm text-zinc-500">
                    <div className="flex items-center gap-1">
                      <MapPin size={14} />
                      {job.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      Full-time
                    </div>
                  </div>
                  <p className="line-clamp-3 text-sm text-zinc-600 mb-6">
                    {job.description}
                  </p>
                  <Button className="w-full bg-zinc-50 text-zinc-900 hover:bg-zinc-900 hover:text-white transition-colors">
                    Apply Now
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
