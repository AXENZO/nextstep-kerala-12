import React, { useState, useEffect } from "react";
import { collection, query, onSnapshot, orderBy } from "firebase/firestore";
import { db, auth } from "../lib/firebase";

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
import { motion } from "framer-motion";
import { 
  Users, BookOpen, MapPin, Download, Search, 
  LogOut, Lock, ShieldCheck, Filter, Loader2
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import Papa from "papaparse";
import { utils, writeFile } from "xlsx";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "2003";

export default function Admin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [streamFilter, setStreamFilter] = useState("All");

  useEffect(() => {
    if (!isLoggedIn) return;

    const q = query(collection(db, "students"), orderBy("created_at", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStudents(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "students");
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isLoggedIn]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setIsLoggedIn(true);
    } else {
      alert("Invalid credentials");
      setPassword("");
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUsername("");
    setPassword("");
  };

  const exportToCSV = () => {
    const csv = Papa.unparse(students.map(s => ({
      Name: s.name,
      Phone: s.phone,
      Stream: s.stream,
      "Science Type": s.science_type || "N/A",
      Age: s.age || "N/A",
      District: s.district || "N/A",
      School: s.school || "N/A",
      "Preferred City": s.preferred_city || "N/A",
      "Interested Course": s.interested_course || "N/A",
      "Registered At": new Date(s.created_at).toLocaleString(),
      "Form Completed": s.step === 2 ? "Yes" : "No"
    })));
    
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `students_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportToExcel = () => {
    const data = students.map(s => ({
      Name: s.name,
      Phone: s.phone,
      Stream: s.stream,
      "Science Type": s.science_type || "N/A",
      Age: s.age || "N/A",
      District: s.district || "N/A",
      School: s.school || "N/A",
      "Preferred City": s.preferred_city || "N/A",
      "Interested Course": s.interested_course || "N/A",
      "Registered At": new Date(s.created_at).toLocaleString(),
      "Form Completed": s.step === 2 ? "Yes" : "No"
    }));

    const worksheet = utils.json_to_sheet(data);
    const workbook = utils.book_new();
    utils.book_append_sheet(workbook, worksheet, "Students");
    writeFile(workbook, `students_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  // Filtered Data
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.phone.includes(searchTerm);
    const matchesStream = streamFilter === "All" || s.stream === streamFilter;
    return matchesSearch && matchesStream;
  });

  // Analytics Data
  const streamData = [
    { name: "Science", value: students.filter(s => s.stream === "Science").length },
    { name: "Commerce", value: students.filter(s => s.stream === "Commerce").length },
    { name: "Humanities", value: students.filter(s => s.stream === "Humanities").length },
    { name: "Other", value: students.filter(s => s.stream === "Other").length },
  ];

  const COLORS = ['#18181b', '#52525b', '#a1a1aa', '#e4e4e7'];

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4 font-sans">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-8 border border-zinc-200 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-zinc-100 flex items-center justify-center mx-auto mb-6">
            <Lock className="w-6 h-6 text-zinc-900" />
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-zinc-900 mb-2">Admin Login</h2>
          <p className="text-zinc-500 font-light mb-8">Enter your credentials to access the dashboard</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="text-left">
              <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 border border-zinc-200 focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none bg-zinc-50"
                placeholder="Admin"
                required
              />
            </div>
            <div className="text-left">
              <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-zinc-200 focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none bg-zinc-50"
                placeholder="••••"
                required
              />
            </div>
            <button type="submit" className="w-full bg-zinc-900 text-white py-4 font-medium text-sm hover:bg-zinc-800 transition-all mt-4">
              Login
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-zinc-900 selection:text-white">
      {/* Topbar */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-zinc-900" />
            <span className="font-bold text-xl tracking-tight">Admin.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-500 font-light hidden sm:block">Admin</span>
            <button onClick={handleLogout} className="p-2 text-zinc-400 hover:text-zinc-900 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="bg-white p-6 border border-zinc-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-zinc-500 font-light text-sm uppercase tracking-wider">Total Students</h3>
              <Users className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-4xl font-medium tracking-tighter text-zinc-900">{students.length}</p>
          </div>
          <div className="bg-white p-6 border border-zinc-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-zinc-500 font-light text-sm uppercase tracking-wider">Science Stream</h3>
              <BookOpen className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-4xl font-medium tracking-tighter text-zinc-900">{streamData[0].value}</p>
          </div>
          <div className="bg-white p-6 border border-zinc-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-zinc-500 font-light text-sm uppercase tracking-wider">Commerce Stream</h3>
              <BookOpen className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-4xl font-medium tracking-tighter text-zinc-900">{streamData[1].value}</p>
          </div>
          <div className="bg-white p-6 border border-zinc-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-zinc-500 font-light text-sm uppercase tracking-wider">Completed Form</h3>
              <MapPin className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-4xl font-medium tracking-tighter text-zinc-900">{students.filter(s => s.step === 2).length}</p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
          <div className="bg-white p-8 border border-zinc-200">
            <h3 className="text-lg font-medium tracking-tight text-zinc-900 mb-8">Stream Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={streamData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                    {streamData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '0', border: '1px solid #e4e4e7', boxShadow: 'none' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-6">
              {streamData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 text-sm text-zinc-600 font-light">
                  <span className="w-2 h-2" style={{ backgroundColor: COLORS[index] }} />
                  {entry.name}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-8 border border-zinc-200">
            <h3 className="text-lg font-medium tracking-tight text-zinc-900 mb-8">Recent Registrations</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={streamData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 12 }} />
                  <Tooltip cursor={{ fill: '#f4f4f5' }} contentStyle={{ borderRadius: '0', border: '1px solid #e4e4e7', boxShadow: 'none' }} />
                  <Bar dataKey="value" fill="#18181b" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white border border-zinc-200 overflow-hidden">
          <div className="p-6 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-lg font-medium tracking-tight text-zinc-900">Student Database</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search name or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 pr-4 py-2 border border-zinc-200 focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none text-sm w-full sm:w-64 bg-zinc-50"
                />
              </div>
              <div className="relative">
                <Filter className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                <select
                  value={streamFilter}
                  onChange={(e) => setStreamFilter(e.target.value)}
                  className="pl-9 pr-8 py-2 border border-zinc-200 focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 outline-none text-sm appearance-none bg-zinc-50"
                >
                  <option value="All">All Streams</option>
                  <option value="Science">Science</option>
                  <option value="Commerce">Commerce</option>
                  <option value="Humanities">Humanities</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <button
                onClick={exportToCSV}
                className="flex items-center justify-center gap-2 bg-zinc-100 text-zinc-900 px-4 py-2 text-sm font-medium hover:bg-zinc-200 transition-colors"
              >
                <Download className="w-4 h-4" /> CSV
              </button>
              <button
                onClick={exportToExcel}
                className="flex items-center justify-center gap-2 bg-zinc-900 text-white px-4 py-2 text-sm font-medium hover:bg-zinc-800 transition-colors"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-zinc-600">
              <thead className="bg-zinc-50 text-zinc-500 font-medium border-b border-zinc-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Stream</th>
                  <th className="px-6 py-4">Course Interest</th>
                  <th className="px-6 py-4">City</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <Loader2 className="w-5 h-5 animate-spin text-zinc-900 mx-auto" />
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-zinc-500 font-light">
                      No students found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-zinc-900">{student.name}</td>
                      <td className="px-6 py-4 font-mono text-xs">{student.phone}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-1 bg-zinc-100 text-zinc-900 text-xs font-medium">
                          {student.stream}
                        </span>
                        {student.science_type && <span className="block text-xs text-zinc-400 mt-1">{student.science_type}</span>}
                      </td>
                      <td className="px-6 py-4">{student.interested_course || "-"}</td>
                      <td className="px-6 py-4">{student.preferred_city || "-"}</td>
                      <td className="px-6 py-4">
                        {student.step === 2 ? (
                          <span className="inline-flex items-center gap-1.5 text-zinc-900 text-xs font-medium">
                            <span className="w-1.5 h-1.5 bg-zinc-900" /> Completed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400 text-xs font-medium">
                            <span className="w-1.5 h-1.5 bg-zinc-300" /> Step 1 Only
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
