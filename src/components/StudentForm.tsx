import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { collection, addDoc, doc, updateDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { CheckCircle2, Loader2, ArrowRight, ArrowLeft } from "lucide-react";

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const step1Schema = z.object({
  name: z.string().min(4, "Name must be at least 4 characters"),
  phone: z.string().regex(/^\d{10}$/, "Phone number must be exactly 10 digits"),
  stream: z.enum(["Science", "Commerce", "Humanities", "Other"], {
    message: "Please select a stream",
  }),
  science_type: z.string().optional(),
}).refine((data) => {
  if (data.stream === "Science" && !data.science_type) {
    return false;
  }
  return true;
}, {
  message: "Please select a science stream",
  path: ["science_type"],
});

const step2Schema = z.object({
  age: z.string().optional().refine(val => !val || (Number(val) >= 10 && Number(val) <= 100), "Age must be between 10 and 100"),
  district: z.string().optional(),
  school: z.string().optional(),
  preferred_city: z.string().optional(),
  interested_course: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;

const KERALA_DISTRICTS = [
  "Thiruvananthapuram", "Kollam", "Pathanamthitta", "Alappuzha", "Kottayam", "Idukki",
  "Ernakulam", "Thrissur", "Palakkad", "Malappuram", "Kozhikode", "Wayanad", "Kannur", "Kasaragod"
];

export default function StudentForm() {
  const [step, setStep] = useState(1);
  const [docId, setDocId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form1 = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      name: "",
      phone: "",
      stream: undefined,
      science_type: "",
    },
  });

  const form2 = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      age: "",
      district: "",
      school: "",
      preferred_city: "",
      interested_course: "",
    },
  });

  const watchStream = form1.watch("stream");

  const onSubmitStep1 = async (data: Step1Data) => {
    setIsSubmitting(true);
    try {
      const cleanData = Object.fromEntries(
        Object.entries(data).filter(([_, v]) => v !== "" && v !== undefined)
      );

      const docRef = await addDoc(collection(db, "students"), {
        ...cleanData,
        created_at: new Date().toISOString(),
        step: 1,
      });
      
      setDocId(docRef.id);
      setStep(2);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, "students");
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmitStep2 = async (data: Step2Data) => {
    if (!docId) return;
    setIsSubmitting(true);
    try {
      const docRef = doc(db, "students", docId);
      
      const cleanData: Record<string, any> = Object.fromEntries(
        Object.entries(data).filter(([_, v]) => v !== "" && v !== undefined)
      );

      if (cleanData.age) {
        cleanData.age = Number(cleanData.age);
      }

      await updateDoc(docRef, {
        ...cleanData,
        step: 2,
      });
      
      setStep(3);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${docId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative font-sans">
      {/* Progress Bar */}
      {step < 3 && (
        <div className="mb-10">
          <div className="flex justify-between text-xs uppercase tracking-widest font-medium text-zinc-400 mb-3">
            <span className={step >= 1 ? "text-zinc-900" : ""}>01. Basic Info</span>
            <span className={step >= 2 ? "text-zinc-900" : ""}>02. Preferences</span>
          </div>
          <div className="h-1 bg-zinc-100 w-full overflow-hidden">
            <motion.div
              className="h-full bg-zinc-900"
              initial={{ width: "0%" }}
              animate={{ width: step === 1 ? "50%" : "100%" }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
            />
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="step1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <form onSubmit={form1.handleSubmit(onSubmitStep1)} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">Full Name</label>
                <input
                  {...form1.register("name")}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                  placeholder="Enter your full name"
                />
                {form1.formState.errors.name && (
                  <p className="mt-2 text-xs text-red-500">{form1.formState.errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">Phone Number</label>
                <div className="relative">
                  <span className="absolute left-4 top-3.5 text-zinc-400 text-sm">+91</span>
                  <input
                    {...form1.register("phone")}
                    className="w-full pl-12 pr-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                    placeholder="9876543210"
                    maxLength={10}
                  />
                </div>
                {form1.formState.errors.phone && (
                  <p className="mt-2 text-xs text-red-500">{form1.formState.errors.phone.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-3">Stream in +2</label>
                <div className="grid grid-cols-2 gap-3">
                  {["Science", "Commerce", "Humanities", "Other"].map((stream) => (
                    <label
                      key={stream}
                      className={`cursor-pointer border p-4 text-center transition-all ${
                        watchStream === stream
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-zinc-50 hover:border-zinc-400 text-zinc-600"
                      }`}
                    >
                      <input
                        type="radio"
                        value={stream}
                        {...form1.register("stream")}
                        className="hidden"
                      />
                      <span className="text-sm font-medium">{stream}</span>
                    </label>
                  ))}
                </div>
                {form1.formState.errors.stream && (
                  <p className="mt-2 text-xs text-red-500">{form1.formState.errors.stream.message}</p>
                )}
              </div>

              {watchStream === "Science" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="pt-2"
                >
                  <label className="block text-sm font-medium text-zinc-900 mb-3">Science Specialization</label>
                  <div className="grid grid-cols-2 gap-3">
                    {["Computer Science", "Bio Science"].map((type) => (
                      <label
                        key={type}
                        className={`cursor-pointer border p-3 text-center transition-all ${
                          form1.watch("science_type") === type
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-zinc-50 hover:border-zinc-400 text-zinc-600"
                        }`}
                      >
                        <input
                          type="radio"
                          value={type}
                          {...form1.register("science_type")}
                          className="hidden"
                        />
                        <span className="text-sm font-medium">{type}</span>
                      </label>
                    ))}
                  </div>
                  {form1.formState.errors.science_type && (
                    <p className="mt-2 text-xs text-red-500">{form1.formState.errors.science_type.message}</p>
                  )}
                </motion.div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-zinc-900 text-white py-4 font-medium text-sm hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed mt-8"
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Continue"}
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="step2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            <form onSubmit={form2.handleSubmit(onSubmitStep2)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-zinc-900 mb-2">Age</label>
                  <input
                    type="number"
                    {...form2.register("age")}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                    placeholder="17"
                  />
                  {form2.formState.errors.age && (
                    <p className="mt-2 text-xs text-red-500">{form2.formState.errors.age.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-900 mb-2">District</label>
                  <select
                    {...form2.register("district")}
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all appearance-none"
                  >
                    <option value="">Select District</option>
                    {KERALA_DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">School Name</label>
                <input
                  {...form2.register("school")}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                  placeholder="Your +2 School"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">Preferred City</label>
                <input
                  {...form2.register("preferred_city")}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                  placeholder="e.g. Kochi, Bangalore"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-900 mb-2">Interested Course</label>
                <input
                  {...form2.register("interested_course")}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 focus:bg-white focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none transition-all"
                  placeholder="e.g. Bca, Bcom"
                />
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-6 py-4 font-medium text-sm text-zinc-600 bg-zinc-100 hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-zinc-900 text-white py-4 font-medium text-sm hover:bg-zinc-800 transition-all flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Application"}
                  {!isSubmitting && <CheckCircle2 className="w-4 h-4" />}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="step3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="w-20 h-20 bg-zinc-100 rounded-full flex items-center justify-center mx-auto mb-8">
              <CheckCircle2 className="w-10 h-10 text-zinc-900" />
            </div>
            <h3 className="text-2xl font-medium text-zinc-900 mb-4">Application Received</h3>
            <p className="text-zinc-500 mb-10 font-light max-w-sm mx-auto">
              Your details have been saved. Our counselors will reach out to you shortly.
            </p>
            
            <a
              href="https://wa.me/380974517173?text=Hi!%20I%20just%20registered%20on%20NextStep%20Kerala%20and%20need%20guidance."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-zinc-900 text-white px-8 py-4 font-medium text-sm hover:bg-zinc-800 transition-all"
            >
              Chat on WhatsApp
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
