import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { User } from "firebase/auth";
import { db, OperationType, handleFirestoreError } from "@/src/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { checkATS, suggestWords } from "@/src/lib/gemini";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Download, Sparkles, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { motion } from "motion/react";

// Re-importing Textarea correctly
import { Textarea as TextareaUI } from "@/components/ui/textarea";

export default function ResumeMaker({ user }: { user: User }) {
  const [resumeData, setResumeData] = useState({
    name: user.displayName || "",
    email: user.email || "",
    phone: "",
    summary: "",
    experience: "",
    education: "",
    skills: "",
  });
  const [jobDescription, setJobDescription] = useState("");
  const [atsResult, setAtsResult] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const resumeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadResume = async () => {
      try {
        const docRef = doc(db, "resumes", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setResumeData(docSnap.data().content);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "resumes");
      }
    };
    loadResume();
  }, [user.uid]);

  const handleSave = async () => {
    try {
      await setDoc(doc(db, "resumes", user.uid), {
        userId: user.uid,
        content: resumeData,
        updatedAt: serverTimestamp(),
      });
      toast.success("Resume saved successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "resumes");
    }
  };

  const handleATSCheck = async () => {
    if (!jobDescription) {
      toast.error("Please provide a job description for ATS checking.");
      return;
    }
    setAnalyzing(true);
    try {
      const resumeText = JSON.stringify(resumeData);
      const result = await checkATS(resumeText, jobDescription);
      setAtsResult(result);
      toast.success("ATS Analysis complete!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to analyze resume.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSuggest = async (field: string) => {
    setSuggesting(true);
    try {
      const context = resumeData[field as keyof typeof resumeData];
      const result = await suggestWords(context, "Professional");
      setSuggestions(result);
    } catch (error) {
      console.error(error);
      toast.error("Failed to get suggestions.");
    } finally {
      setSuggesting(false);
    }
  };

  const downloadPDF = async () => {
    if (!resumeRef.current) return;
    const canvas = await html2canvas(resumeRef.current);
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
    pdf.save(`${resumeData.name}_Resume.pdf`);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Resume Details</CardTitle>
            <CardDescription>Fill in your professional information.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input 
                  value={resumeData.name} 
                  onChange={(e) => setResumeData({...resumeData, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input 
                  value={resumeData.phone} 
                  onChange={(e) => setResumeData({...resumeData, phone: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Professional Summary</Label>
                <Button variant="ghost" size="sm" onClick={() => handleSuggest('summary')} disabled={suggesting}>
                  {suggesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 mr-1" />}
                  AI Suggest
                </Button>
              </div>
              <TextareaUI 
                value={resumeData.summary} 
                onChange={(e) => setResumeData({...resumeData, summary: e.target.value})}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>Work Experience</Label>
              <TextareaUI 
                value={resumeData.experience} 
                onChange={(e) => setResumeData({...resumeData, experience: e.target.value})}
                rows={6}
              />
            </div>
            <div className="space-y-2">
              <Label>Education</Label>
              <TextareaUI 
                value={resumeData.education} 
                onChange={(e) => setResumeData({...resumeData, education: e.target.value})}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label>Skills (comma separated)</Label>
              <Input 
                value={resumeData.skills} 
                onChange={(e) => setResumeData({...resumeData, skills: e.target.value})}
              />
            </div>
            <Button onClick={handleSave} className="w-full">Save Resume</Button>
          </CardContent>
        </Card>

        <Card className="border-zinc-900/10 bg-zinc-900/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-zinc-900" />
              AI ATS Checker
            </CardTitle>
            <CardDescription>Paste the job description to check your compatibility.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <TextareaUI 
              placeholder="Paste job description here..." 
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="bg-white"
              rows={5}
            />
            <Button onClick={handleATSCheck} disabled={analyzing} className="w-full bg-zinc-900 text-white">
              {analyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              Check ATS Compatibility
            </Button>

            {atsResult && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-xl border bg-white p-4 shadow-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-semibold uppercase tracking-wider text-zinc-500">ATS Score</span>
                  <Badge variant={atsResult.score > 70 ? "default" : "destructive"} className="text-lg py-1 px-3">
                    {atsResult.score}%
                  </Badge>
                </div>
                <p className="mb-4 text-sm text-zinc-600">{atsResult.feedback}</p>
                <div>
                  <span className="text-xs font-bold uppercase text-zinc-400">Missing Keywords</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {atsResult.missingKeywords.map((kw: string, i: number) => (
                      <Badge key={i} variant="outline" className="bg-zinc-50">{kw}</Badge>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Live Preview</h2>
          <Button onClick={downloadPDF} variant="outline" className="gap-2">
            <Download size={18} />
            Download PDF
          </Button>
        </div>

        <ScrollArea className="h-[800px] rounded-2xl border bg-white shadow-xl">
          <div ref={resumeRef} className="p-12 font-serif text-zinc-900">
            <div className="mb-8 border-b-2 border-zinc-900 pb-6 text-center">
              <h1 className="text-4xl font-bold uppercase tracking-widest">{resumeData.name || "YOUR NAME"}</h1>
              <div className="mt-2 flex justify-center gap-4 text-sm text-zinc-600">
                <span>{resumeData.email}</span>
                <span>•</span>
                <span>{resumeData.phone || "Phone Number"}</span>
              </div>
            </div>

            <div className="space-y-8">
              <section>
                <h3 className="mb-2 text-lg font-bold uppercase tracking-wider text-zinc-900">Professional Summary</h3>
                <p className="text-sm leading-relaxed text-zinc-700">{resumeData.summary || "Your professional summary will appear here..."}</p>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-bold uppercase tracking-wider text-zinc-900">Work Experience</h3>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                  {resumeData.experience || "Your work history..."}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-bold uppercase tracking-wider text-zinc-900">Education</h3>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                  {resumeData.education || "Your educational background..."}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-bold uppercase tracking-wider text-zinc-900">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {resumeData.skills.split(',').map((skill, i) => (
                    skill.trim() && <Badge key={i} variant="secondary" className="bg-zinc-100 text-zinc-900">{skill.trim()}</Badge>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
