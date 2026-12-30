import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCollection, useDocument } from "react-firebase-hooks/firestore";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
  query,
  orderBy,
  writeBatch,
} from "firebase/firestore";
import { db, auth, getUserCollection, getUserDoc } from "../lib/firebase";
import { Student } from "../types";
import {
  Trash2,
  Edit,
  Plus,
  FileUp,
  Search,
  Download,
  X,
  Printer,
  Loader2,
  Table,
  Check,
  Mail,
  FileText,
  MoreVertical,
  AlertCircle,
  FileDown,
  ShieldCheck,
} from "lucide-react";
import {
  cn,
  formatGrade,
  OperationType,
  handleFirestoreError,
  calculateAverage,
  getActiveSubjects,
} from "../lib/utils";
import { addActivityLog } from "../lib/activity";
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import { useKeyboardShortcut } from "../hooks/useKeyboardShortcut";

export function Students() {
  const navigate = useNavigate();
  const [studentsValue, loading, error] = useCollection(
    query(getUserCollection("students"), orderBy("name", "asc")),
  );
  const [schoolDoc] = useDocument(getUserDoc("settings", "school"));
  const schoolConfig = schoolDoc?.exists() ? schoolDoc.data() : null;
  const activeSubjects = getActiveSubjects(schoolConfig);
  const activeKeys = activeSubjects.map(sub => sub.key);
  const semesterScheme = schoolConfig?.semesterScheme || "9-12";
  const [searchTerm, setSearchTerm] = useState("");
  const [graduationFilter, setGraduationFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isBulkPrintModalOpen, setIsBulkPrintModalOpen] = useState(false);

  useKeyboardShortcut(["ctrl", "p"], (e) => {
    e.preventDefault();
    if (selectedIds.size > 0) {
      setIsBulkPrintModalOpen(true);
    } else {
      toast.error("Pilih minimal 1 siswa di tabel terlebih dahulu untuk cetak massal.");
    }
  }, isModalOpen || isExcelModalOpen || isBulkDeleteModalOpen);

  useKeyboardShortcut(["ctrl", "s"], (e) => {
    e.preventDefault();
    const searchInput = document.getElementById("student-search-input") as HTMLInputElement;
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
      toast.success("Pencarian difokuskan!");
    }
  }, isModalOpen || isExcelModalOpen || isBulkDeleteModalOpen || isBulkPrintModalOpen);

  const students =
    (studentsValue?.docs.map(
      (doc) => ({ id: doc.id, ...doc.data() }) as Student,
    ) || []).sort((a, b) => (a.name || "").localeCompare(b.name || "", "id", { sensitivity: "base" }));
  const filteredStudents = students.filter((s) => {
    const searchLower = searchTerm.trim().toLowerCase();
    const matchesSearch =
      (s.name || "").toLowerCase().includes(searchLower) ||
      (s.nisn || "").toString().toLowerCase().includes(searchLower) ||
      (s.nipd || "").toString().toLowerCase().includes(searchLower);
    const matchesStatus =
      graduationFilter === "ALL" ||
      (graduationFilter === "DRAF"
        ? s.isDraft === true
        : s.graduated === graduationFilter && !s.isDraft);
    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (id: string | undefined) => {
    if (!id || !window.confirm("Yakin ingin menghapus data siswa ini?")) return;
    try {
      const studentName = students.find((s) => s.id === id)?.name || "Siswa";
      await deleteDoc(getUserDoc("students", id));
      await addActivityLog(
        "STUDENT_DELETE",
        "student",
        `Menghapus data siswa: ${studentName}`,
        `ID: ${id}`,
      );
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `students/${id}`, auth);
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleteModalOpen(true);
  };

  const executeBulkDelete = async () => {
    const idsToDelete = Array.from(selectedIds).filter(
      (id): id is string => !!id,
    );
    const count = idsToDelete.length;
    try {
      const CHUNK_SIZE = 500; // Firestore limit for batch writes
      for (let i = 0; i < idsToDelete.length; i += CHUNK_SIZE) {
        const chunk = idsToDelete.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        chunk.forEach((id) => {
          batch.delete(getUserDoc("students", id));
        });
        await batch.commit();
      }
      await addActivityLog(
        "STUDENT_DELETE",
        "student",
        `Menghapus ${count} data siswa secara massal`,
        `Sebanyak ${count} data siswa berhasil dihapus.`,
      );
      setSelectedIds(new Set());
      setIsBulkDeleteModalOpen(false);
    } catch (e) {
      handleFirestoreError(
        e,
        OperationType.DELETE,
        `bulk_delete_students`,
        auth,
      );
      throw e;
    }
  };

  const toggleSelectAll = () => {
    if (
      selectedIds.size === filteredStudents.length &&
      filteredStudents.length > 0
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(
        new Set(
          filteredStudents.map((s) => s.id).filter((id): id is string => !!id),
        ),
      );
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const downloadTemplate = (prefilled: boolean = false) => {
    const subjects = activeSubjects.map(sub => ({
      key: sub.key,
      label: sub.label.replace("Pendidikan Agama & Budi Pekerti", "PABP").replace("Pendidikan ", "").replace("Muatan Lokal ", "")
    }));

    const sems =
      semesterScheme === "7-12"
        ? [7, 8, 9, 10, 11, 12]
        : semesterScheme === "7-11"
          ? [7, 8, 9, 10, 11]
          : [9, 10, 11, 12];

    const rows: any[] = [];

    if (prefilled && students && students.length > 0) {
      const sortedStudents = [...students].sort((a, b) => {
        return (a.name || "").localeCompare(b.name || "", "id", { sensitivity: "base" });
      });
      sortedStudents.forEach((student) => {
        const studentRow: any = {
          "Nama Lengkap": student.name || "",
          NISN: student.nisn || "",
          NIPD: student.nipd || "",
          "L/P (L/P)": student.gender || "L",
          "Keterangan Verval": student.verval || "VALID",
          "Tempat Lahir": student.birthPlace || "",
          "Tanggal Lahir": student.birthDate || "",
          "Nama Orang Tua / Wali": student.parentName || "",
          "Status Kelulusan (LULUS/TIDAK LULUS)": student.graduated || "LULUS",
          "Nomor Peserta Ujian": student.examNumber || "",
          "Nomor Ijazah": student.diplomaNumber || "",
          "Nomor SKL": student.sklNumber || "",
          "TKA Literasi": student.tkaLiterasi ?? 0,
          "TKA Numerasi": student.tkaNumerasi ?? 0,
        };

        subjects.forEach((sub) => {
          const g = student.grades?.[sub.key as keyof typeof student.grades];
          sems.forEach((sem) => {
            studentRow[`${sub.label} SMT ${sem}`] =
              g?.rapor?.[`s${sem}` as keyof typeof g.rapor] ?? 0;
          });
          studentRow[`${sub.label} US`] = g?.us ?? 0;
        });

        rows.push(studentRow);
      });
    } else {
      const templateData: any = {
        "Nama Lengkap": "AHMAD SUKRI",
        NISN: "0123456789",
        NIPD: "12345678",
        "L/P (L/P)": "L",
        "Keterangan Verval": "VALID",
        "Tempat Lahir": "BOGOR",
        "Tanggal Lahir": "12 MEI 2012",
        "Nama Orang Tua / Wali": "ERIK RUSTAMAN",
        "Status Kelulusan (LULUS/TIDAK LULUS)": "LULUS",
        "Nomor Peserta Ujian": "1-26-02-01-0001-001",
        "Nomor Ijazah": "DN-01/D-SD/K13/240001",
        "Nomor SKL": "400.3.11/001/02.01-SD/2026",
        "TKA Literasi": 75,
        "TKA Numerasi": 82,
      };

      subjects.forEach((sub) => {
        sems.forEach((sem) => {
          templateData[`${sub.label} SMT ${sem}`] = 80;
        });
        templateData[`${sub.label} US`] = 80;
      });

      rows.push(templateData);
    }

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template Siswa");
    
    const filename = prefilled 
      ? `Format_Edit_Siswa_${new Date().toISOString().split("T")[0]}.xlsx` 
      : "Format_Impor_Siswa_Kosong.xlsx";
      
    XLSX.writeFile(workbook, filename);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Data Siswa
          </h1>
          <p className="text-gray-500 dark:text-gray-450">
            Kelola data siswa dan nilai ujian sekolah.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {selectedIds.size > 0 && (
            <div className="flex gap-2">
              <button
                onClick={() =>
                  navigate(
                    `/bulk-print-envelope?ids=${Array.from(selectedIds).join(",")}`,
                  )
                }
                className="flex items-center gap-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 px-4 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-450 border border-indigo-200 dark:border-indigo-900 shadow-sm transition-all hover:bg-indigo-100 dark:hover:bg-indigo-900/40 animate-in zoom-in duration-200"
              >
                <Printer className="h-4 w-4" />
                Cetak Amplop ({selectedIds.size})
              </button>
              <button
                onClick={() =>
                  navigate(
                    `/bulk-print-skkb?ids=${Array.from(selectedIds).join(",")}`,
                  )
                }
                className="flex items-center gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 px-4 py-2 text-sm font-medium text-amber-600 dark:text-amber-450 border border-amber-200 dark:border-amber-900 shadow-sm transition-all hover:bg-amber-100 dark:hover:bg-amber-900/40 animate-in zoom-in duration-200"
              >
                <ShieldCheck className="h-4 w-4" />
                Cetak SKKB ({selectedIds.size})
              </button>
              <button
                onClick={() => setIsBulkPrintModalOpen(true)}
                className="flex items-center gap-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-450 border border-blue-200 dark:border-blue-900 shadow-sm transition-all hover:bg-blue-100 dark:hover:bg-blue-900/40 animate-in zoom-in duration-200"
              >
                <Printer className="h-4 w-4" />
                Cetak Massal ({selectedIds.size})
              </button>
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-450 border border-red-200 dark:border-red-900 shadow-sm transition-all hover:bg-red-100 dark:hover:bg-red-900/40 animate-in zoom-in duration-200"
              >
                <Trash2 className="h-4 w-4" />
                Hapus Terpilih ({selectedIds.size})
              </button>
            </div>
          )}
          <button
            onClick={() => downloadTemplate(false)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 shadow-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer"
            title="Download Format Excel kosong untuk diisi dari awal"
          >
            <FileDown className="h-4 w-4 text-gray-500" />
            Format Excel Kosong
          </button>
          <button
            onClick={() => downloadTemplate(true)}
            className="flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2 text-sm font-medium text-emerald-750 dark:text-emerald-400 shadow-sm transition-colors hover:bg-emerald-100 dark:hover:bg-emerald-900/30 cursor-pointer"
            title="Download template Excel yang sudah terisi dengan data siswa saat ini untuk diedit massal"
          >
            <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
            Format Excel + Data Siswa (Edit Massal)
          </button>
          <button
            onClick={() => setIsExcelModalOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 shadow-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-750"
          >
            <FileUp className="h-4 w-4" />
            Impor Excel/CSV
          </button>
          <button
            onClick={() => {
              setEditingStudent(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Siswa
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm overflow-hidden">
        <div className="border-b border-gray-200 dark:border-gray-800 p-4">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="student-search-input"
                type="text"
                placeholder="Cari nama atau NISN..."
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 py-2 pl-10 pr-10 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  id="student-search-clear-button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <span className="text-sm font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">
                Filter Status:
              </span>
              <select
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm font-medium text-gray-750 dark:text-gray-250 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none min-w-[160px] transition-all"
                value={graduationFilter}
                onChange={(e) => setGraduationFilter(e.target.value)}
              >
                <option value="ALL">Semua Status</option>
                <option value="LULUS">LULUS</option>
                <option value="TIDAK LULUS">TIDAK LULUS</option>
                <option value="DRAF">DRAF (Belum Lengkap)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-805">
              <tr>
                <th className="px-6 py-4 w-10">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    checked={
                      filteredStudents.length > 0 &&
                      selectedIds.size === filteredStudents.length
                    }
                    onChange={toggleSelectAll}
                  />
                </th>
                <th className="px-6 py-4">Siswa</th>
                <th className="px-6 py-4">NISN</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Nilai Rata-rata</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 italic font-mono text-gray-700 dark:text-gray-300">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-gray-400 dark:text-gray-500"
                  >
                    Loading data...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-gray-400 dark:text-gray-500"
                  >
                    Tidak ada data siswa ditemukan.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student, index) => {
                  const avg = calculateAverage(
                    student.grades,
                    undefined,
                    semesterScheme,
                    activeKeys,
                  );
                  const isSelected = selectedIds.has(student.id!);
                  const issues = getStudentIssues(
                    student,
                    semesterScheme as any,
                    activeSubjects,
                  );
                  return (
                    <tr
                      key={student.id || student.nisn || index}
                      className={cn(
                        "hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors",
                        isSelected ? "bg-blue-50/50 dark:bg-blue-950/20" : "",
                      )}
                    >
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          checked={isSelected}
                          onChange={() => toggleSelect(student.id!)}
                        />
                      </td>
                      <td className="px-6 py-4 text-left">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900 dark:text-white not-italic font-sans">
                            {student.name || "(Nama Kosong)"}
                          </span>
                          {student.isDraft && (
                            <span className="inline-flex items-center rounded-md bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest border border-gray-200 dark:border-gray-700">
                              Draf
                            </span>
                          )}
                          {issues.length > 0 && (
                            <div className="group relative z-10 inline-block shrink-0">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/60 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900 transition-colors">
                                <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                              </span>
                              {/* Hover Tooltip Popup */}
                              <div className="absolute left-6 top-1/2 -translate-y-1/2 hidden group-hover:block w-72 rounded-xl border border-amber-100 dark:border-amber-900 bg-white dark:bg-gray-900 p-3 shadow-xl z-50 font-sans text-xs leading-relaxed text-gray-850 dark:text-gray-200 animate-in fade-in duration-150">
                                <p className="font-black text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-1.5 uppercase tracking-wide text-[10px]">
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                                  Data Belum Lengkap ({issues.length})
                                </p>
                                <ul className="list-disc pl-4 space-y-1 text-gray-600 dark:text-gray-455 font-medium max-h-48 overflow-y-auto">
                                  {issues.slice(0, 5).map((issue, idx) => (
                                    <li key={idx} className="not-italic">
                                      {issue.msg}
                                    </li>
                                  ))}
                                  {issues.length > 5 && (
                                    <li className="list-none text-gray-400 dark:text-gray-500 font-bold mt-1 text-[10px] pl-0 not-italic">
                                      + {issues.length - 5} lainnya...
                                    </li>
                                  )}
                                </ul>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-450">
                          {student.birthPlace || "Tempat Lahir?"},{" "}
                          {student.birthDate || "Tanggal Lahir?"}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-mono text-gray-600 dark:text-gray-400">
                        <div>NISN: {student.nisn}</div>
                        {student.nipd && <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">NIPD: {student.nipd}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium not-italic font-sans",
                            student.graduated === "LULUS"
                              ? "bg-green-100 dark:bg-green-950/50 text-green-700 dark:text-green-300"
                              : "bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300",
                          )}
                        >
                          {student.graduated}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatGrade(avg)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 text-gray-400">
                          <div className="group relative">
                            <button
                              onClick={() =>
                                navigate(`/print-envelope/${student.id}`)
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 transition-all cursor-pointer"
                              title="Cetak Amplop"
                            >
                              <Mail className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Amplop
                            </span>
                          </div>

                          <div className="group relative">
                            <button
                              onClick={() =>
                                window.open(
                                  `/print/skl/${student.id}`,
                                  "_blank",
                                )
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer"
                              title="Cetak Langsung SKL (Tab Baru)"
                            >
                              <Printer className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Cetak Langsung
                            </span>
                          </div>

                          <div className="group relative">
                            <button
                              onClick={() =>
                                window.open(
                                  `/print/transcript/${student.id}`,
                                  "_blank",
                                )
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-green-600 hover:bg-green-50/50 dark:hover:bg-green-950/30 transition-all cursor-pointer"
                              title="Cetak Langsung Transkrip (Tab Baru)"
                            >
                              <FileUp className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Cetak Langsung
                            </span>
                          </div>

                          <div className="group relative">
                            <Link
                              to={`/print-skl/${student.id}`}
                              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer pb-1.5"
                              title="Pratinjau & Edit SKL"
                            >
                              <Printer className="h-4.5 w-4.5" />
                              <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded bg-blue-600 dark:bg-blue-500" />
                            </Link>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Pratinjau & Edit SKL
                            </span>
                          </div>

                          <div className="group relative">
                            <Link
                              to={`/print-transcript/${student.id}`}
                              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-green-600 hover:bg-green-50/50 dark:hover:bg-green-950/30 transition-all cursor-pointer pb-1.5"
                              title="Pratinjau & Edit Transkrip"
                            >
                              <FileUp className="h-4.5 w-4.5 rotate-180" />
                              <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded bg-green-600 dark:bg-green-500" />
                            </Link>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Pratinjau & Edit Transkrip
                            </span>
                          </div>
                          
                           <div className="group relative">
                            <button
                              onClick={() =>
                                window.open(
                                  `/print/sknr/${student.id}`,
                                  "_blank",
                                )
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-purple-600 hover:bg-purple-50/50 dark:hover:bg-purple-950/30 transition-all cursor-pointer"
                              title="Cetak SKNR (Tab Baru)"
                            >
                              <FileText className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              SKNR
                            </span>
                          </div>

                          <div className="group relative">
                            <Link
                              to={`/print-sknr/${student.id}`}
                              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-purple-600 hover:bg-purple-50/50 dark:hover:bg-purple-950/30 transition-all cursor-pointer pb-1.5"
                              title="Detail Cetak SKNR"
                            >
                              <FileText className="h-4.5 w-4.5" />
                              <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded bg-purple-600 dark:bg-purple-500" />
                            </Link>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Preview SKNR
                            </span>
                          </div>

                          {/* SKNPD (Surat Keterangan Nilai Peserta Didik) */}
                          <div className="group relative">
                            <button
                              onClick={() =>
                                window.open(
                                  `/print/sknpd/${student.id}`,
                                  "_blank",
                                )
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-pink-600 hover:bg-pink-50/50 dark:hover:bg-pink-950/30 transition-all cursor-pointer"
                              title="Cetak SKNPD (Tab Baru)"
                            >
                              <FileText className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              SKNPD
                            </span>
                          </div>

                          <div className="group relative">
                            <Link
                              to={`/print-sknpd/${student.id}`}
                              className="relative flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-pink-600 hover:bg-pink-50/50 dark:hover:bg-pink-950/30 transition-all cursor-pointer pb-1.5"
                              title="Detail Cetak SKNPD"
                            >
                              <FileText className="h-4.5 w-4.5" />
                              <span className="absolute bottom-1 left-1.5 right-1.5 h-0.5 rounded bg-pink-600 dark:bg-pink-500" />
                            </Link>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Preview SKNPD
                            </span>
                          </div>

                          <div className="group relative">
                            <button
                              onClick={() =>
                                window.open(
                                  `/print/skkb/${student.id}`,
                                  "_blank",
                                )
                              }
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-amber-600 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 transition-all cursor-pointer"
                              title="Cetak SKKB (Tab Baru)"
                            >
                              <ShieldCheck className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              SKKB
                            </span>
                          </div>

                          <div className="group relative">
                            <button
                              onClick={() => {
                                setEditingStudent(student);
                                setIsModalOpen(true);
                              }}
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 transition-all cursor-pointer"
                              title="Edit"
                            >
                              <Edit className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Edit
                            </span>
                          </div>

                          <div className="group relative">
                            <button
                              onClick={() => handleDelete(student.id)}
                              className="flex items-center justify-center w-8 h-8 rounded-lg text-gray-400 dark:text-gray-500 hover:text-red-600 hover:bg-red-50/50 dark:hover:bg-red-950/30 transition-all cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-gray-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-20">
                              Hapus
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <StudentModal
          student={editingStudent}
          onClose={() => setIsModalOpen(false)}
        />
      )}

      {isExcelModalOpen && (
        <ExcelImportModal
          onClose={() => setIsExcelModalOpen(false)}
          semesterScheme={semesterScheme as "7-11" | "7-12" | "9-12"}
          existingStudents={students}
          activeSubjects={activeSubjects}
        />
      )}

      {isBulkDeleteModalOpen && (
        <BulkDeleteConfirmModal
          isOpen={isBulkDeleteModalOpen}
          onClose={() => setIsBulkDeleteModalOpen(false)}
          onConfirm={executeBulkDelete}
          selectedStudents={students.filter((s) => selectedIds.has(s.id!))}
        />
      )}

      {isBulkPrintModalOpen && (
        <BulkPrintModal
          isOpen={isBulkPrintModalOpen}
          onClose={() => setIsBulkPrintModalOpen(false)}
          selectedIds={selectedIds}
        />
      )}
    </div>
  );
}

function ExcelImportModal({
  onClose,
  semesterScheme,
  existingStudents,
  activeSubjects,
}: {
  onClose: () => void;
  semesterScheme: "7-11" | "7-12" | "9-12";
  existingStudents: Student[];
  activeSubjects: any[];
}) {
  const [fileData, setFileData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [step, setStep] = useState<"upload" | "mapping" | "importing">(
    "upload",
  );

  const baseFields = [
    { key: "name", label: "Nama Lengkap" },
    { key: "nisn", label: "NISN" },
    { key: "nipd", label: "NIPD" },
    { key: "gender", label: "L/P (L/P)" },
    { key: "verval", label: "Keterangan Verval" },
    { key: "birthPlace", label: "Tempat Lahir" },
    { key: "birthDate", label: "Tanggal Lahir" },
    { key: "parentName", label: "Nama Orang Tua / Wali" },
    { key: "graduated", label: "Status Kelulusan (LULUS/TIDAK LULUS)" },
    { key: "examNumber", label: "Nomor Peserta Ujian" },
    { key: "diplomaNumber", label: "Nomor Ijazah" },
    { key: "sklNumber", label: "Nomor SKL" },
    { key: "tkaLiterasi", label: "TKA Literasi" },
    { key: "tkaNumerasi", label: "TKA Numerasi" },
  ];

  const subjectFields: { key: string; label: string }[] = [];
  const subjectsMapping = activeSubjects.map(sub => ({
    key: sub.key,
    label: sub.label.replace("Pendidikan Agama & Budi Pekerti", "PABP").replace("Pendidikan ", "").replace("Muatan Lokal ", "")
  }));

  const semesters =
    semesterScheme === "7-12"
      ? ["s7", "s8", "s9", "s10", "s11", "s12"]
      : semesterScheme === "7-11"
        ? ["s7", "s8", "s9", "s10", "s11"]
        : ["s9", "s10", "s11", "s12"];

  subjectsMapping.forEach((sub) => {
    semesters.forEach((sem) => {
      const semNum = sem.substring(1);
      subjectFields.push({
        key: `${sub.key}_${sem}`,
        label: `${sub.label} SMT ${semNum}`,
      });
    });
    subjectFields.push({ key: `${sub.key}_us`, label: `${sub.label} US` });
  });

  const requiredFields = [...baseFields, ...subjectFields];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

      if (data.length > 0) {
        const fileHeaders = data[0].map((h) => String(h));
        const fileRows = XLSX.utils.sheet_to_json(ws) as any[];
        setHeaders(fileHeaders);
        setFileData(fileRows);

        // Auto-mapping logic
        const initialMapping: Record<string, string> = {};
        requiredFields.forEach((field) => {
          const match = fileHeaders.find(
            (h) =>
              h.toLowerCase().includes(field.label.toLowerCase()) ||
              h.toLowerCase().includes(field.key.toLowerCase()),
          );
          if (match) initialMapping[field.key] = match;
        });
        setMapping(initialMapping);
        setStep("mapping");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (!auth.currentUser) {
      alert("Anda harus masuk terlebih dahulu.");
      onClose();
      return;
    }
    setStep("importing");
    let successCount = 0;
    let errorCount = 0;

    const sortedFileData = [...fileData].sort((a, b) => {
      const nameA = String(a[mapping["name"]] || "").trim();
      const nameB = String(b[mapping["name"]] || "").trim();
      return nameA.localeCompare(nameB, "id", { sensitivity: "base" });
    });

    let batch = writeBatch(db);
    let operationCount = 0;
    const MAX_BATCH_SIZE = 500;

    for (const row of sortedFileData) {
      try {
        const getVal = (key: string) => row[mapping[key]];

        const studentNisn = String(getVal("nisn") || "").trim();
        const studentName = String(getVal("name") || "").trim();

        if (!studentNisn) {
          console.warn("Skipping row due to missing NISN:", row);
          errorCount++;
          continue;
        }

        // Check if student exists
        const existingStudent = existingStudents.find(
          (s) => s.nisn === studentNisn,
        );

        const getMergedValue = (key: string, existingVal: string) => {
          const rowVal = getVal(key);
          if (
            rowVal === undefined ||
            rowVal === null ||
            String(rowVal).trim() === ""
          ) {
            return existingVal;
          }
          return String(rowVal).trim();
        };

        const getMergedGradeValue = (fieldKey: string, existingVal: number) => {
          const rowVal = getVal(fieldKey);
          if (
            rowVal === undefined ||
            rowVal === null ||
            String(rowVal).trim() === ""
          ) {
            return existingVal;
          }
          const num = parseFloat(String(rowVal).replace(",", "."));
          return isNaN(num) ? 0 : num;
        };

        const createGradeObj = (subKey: string, existingGradObj?: any) => {
          const defaultRapor = existingGradObj?.rapor || {};
          const defaultUs =
            existingGradObj?.us !== undefined ? existingGradObj.us : 0;

          const s7 =
            semesterScheme === "7-12" || semesterScheme === "7-11"
              ? getMergedGradeValue(`${subKey}_s7`, defaultRapor.s7 || 0)
              : 0;
          const s8 =
            semesterScheme === "7-12" || semesterScheme === "7-11"
              ? getMergedGradeValue(`${subKey}_s8`, defaultRapor.s8 || 0)
              : 0;
          const s9 = getMergedGradeValue(`${subKey}_s9`, defaultRapor.s9 || 0);
          const s10 = getMergedGradeValue(
            `${subKey}_s10`,
            defaultRapor.s10 || 0,
          );
          const s11 = getMergedGradeValue(
            `${subKey}_s11`,
            defaultRapor.s11 || 0,
          );
          const s12 =
            semesterScheme !== "7-11"
              ? getMergedGradeValue(`${subKey}_s12`, defaultRapor.s12 || 0)
              : 0;
          const us = getMergedGradeValue(`${subKey}_us`, defaultUs);
          return {
            rapor: { s7, s8, s9, s10, s11, s12 },
            us,
          };
        };

        const finalName = existingStudent
          ? getMergedValue("name", existingStudent.name)
          : studentName;
        if (!finalName) {
          console.warn("Skipping row due to missing name:", row);
          errorCount++;
          continue;
        }

        let graduatedStatus = "LULUS";
        const graduatedVal = getVal("graduated");
        if (
          graduatedVal !== undefined &&
          graduatedVal !== null &&
          String(graduatedVal).trim() !== ""
        ) {
          graduatedStatus = String(graduatedVal)
            .trim()
            .toUpperCase()
            .includes("TIDAK")
            ? "TIDAK LULUS"
            : "LULUS";
        } else if (existingStudent) {
          graduatedStatus = existingStudent.graduated;
        }

        if (existingStudent) {
          const gradesPayload: Record<string, any> = {};
          activeSubjects.forEach(sub => {
            gradesPayload[sub.key] = createGradeObj(sub.key, existingStudent.grades?.[sub.key]);
          });

          const payload = {
            name: finalName,
            nisn: studentNisn,
            nipd: getMergedValue(
              "nipd",
              existingStudent.nipd || "",
            ),
            gender: getMergedValue(
              "gender",
              existingStudent.gender || "L",
            ),
            verval: getMergedValue(
              "verval",
              existingStudent.verval || "VALID",
            ),
            birthPlace: getMergedValue(
              "birthPlace",
              existingStudent.birthPlace,
            ),
            birthDate: getMergedValue("birthDate", existingStudent.birthDate),
            parentName: getMergedValue(
              "parentName",
              existingStudent.parentName || "",
            ),
            graduated: graduatedStatus,
            examNumber: getMergedValue(
              "examNumber",
              existingStudent.examNumber || "",
            ),
            diplomaNumber: getMergedValue(
              "diplomaNumber",
              existingStudent.diplomaNumber || "",
            ),
            sklNumber: getMergedValue(
              "sklNumber",
              existingStudent.sklNumber || "",
            ),
            tkaLiterasi: getMergedGradeValue(
              "tkaLiterasi",
              existingStudent.tkaLiterasi !== undefined ? existingStudent.tkaLiterasi : 0
            ),
            tkaNumerasi: getMergedGradeValue(
              "tkaNumerasi",
              existingStudent.tkaNumerasi !== undefined ? existingStudent.tkaNumerasi : 0
            ),
            grades: gradesPayload,
            updatedAt: serverTimestamp(),
          };

          batch.update(getUserDoc("students", existingStudent.id), payload);
        } else {
            const gradesPayload: Record<string, any> = {};
            activeSubjects.forEach(sub => {
              gradesPayload[sub.key] = createGradeObj(sub.key);
            });

            const payload = {
              name: finalName,
              nisn: studentNisn,
              nipd: String(getVal("nipd") || "").trim(),
              gender: String(getVal("gender") || "L").trim(),
              verval: String(getVal("verval") || "VALID").trim(),
              birthPlace: String(getVal("birthPlace") || "").trim(),
              birthDate: String(getVal("birthDate") || "").trim(),
              parentName: String(getVal("parentName") || "").trim(),
              graduated: graduatedStatus,
              examNumber: String(getVal("examNumber") || "").trim(),
              diplomaNumber: String(getVal("diplomaNumber") || "").trim(),
              sklNumber: String(getVal("sklNumber") || "").trim(),
              tkaLiterasi: getMergedGradeValue("tkaLiterasi", 0),
              tkaNumerasi: getMergedGradeValue("tkaNumerasi", 0),
              grades: gradesPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };

          const newDocRef = doc(getUserCollection("students"));
          batch.set(newDocRef, payload);
        }

        operationCount++;

        if (operationCount >= MAX_BATCH_SIZE) {
          try {
            await batch.commit();
            successCount += operationCount;
          } catch (commitErr: any) {
            console.error("Batch commit error:", commitErr);
            errorCount += operationCount;
          }
          batch = writeBatch(db);
          operationCount = 0;
        }
      } catch (err: any) {
        console.error(
          "Error importing row:",
          row,
          "Error:",
          err.message,
          "Code:",
          err.code,
        );
        errorCount++;
      }
    }

    // Commit any remaining operations
    if (operationCount > 0) {
      try {
        await batch.commit();
        successCount += operationCount;
      } catch (err: any) {
        console.error("Error committing final batch:", err);
        errorCount += operationCount;
      }
    }

    await addActivityLog(
      "STUDENT_IMPORT",
      "student",
      `Mengimpor ${successCount} data siswa baru`,
      `Berhasil: ${successCount}, Gagal: ${errorCount}`,
    );
    alert(`Impor selesai!\nBerhasil: ${successCount}\nGagal: ${errorCount}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto font-sans pt-8 pb-12">
      <div className="w-full max-w-3xl rounded-2xl bg-white p-8 shadow-2xl mb-8">
        <div className="mb-8 flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Table className="h-6 w-6 text-blue-600" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-gray-900">
              Impor Data Siswa
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-gray-100 transition-colors"
          >
            <X className="h-6 w-6 text-gray-400" />
          </button>
        </div>

        {step === "upload" && (
          <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer relative">
            <FileUp className="h-12 w-12 text-gray-300 mb-4" />
            <p className="text-sm font-semibold text-gray-900">
              Klik atau seret file Excel/CSV ke sini
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Hanya file .xlsx, .xls, .csv
            </p>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={handleFileUpload}
            />
          </div>
        )}

        {step === "mapping" && (
          <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 italic text-sm text-blue-700">
              Sesuaikan kolom dari file Anda dengan data yang dibutuhkan
              aplikasi.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {requiredFields.map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    {field.label}
                  </label>
                  <select
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none"
                    value={mapping[field.key] || ""}
                    onChange={(e) =>
                      setMapping({ ...mapping, [field.key]: e.target.value })
                    }
                  >
                    <option value="">-- Pilih Kolom --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t">
              <button
                onClick={() => setStep("upload")}
                className="rounded-lg px-6 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Kembali
              </button>
              <button
                onClick={handleImport}
                disabled={!mapping.name || !mapping.nisn}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-3 font-bold text-white shadow-lg shadow-blue-200 hover:bg-blue-700 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
              >
                <Check className="h-5 w-5" />
                Mulai Impor Siswa
              </button>
            </div>
          </div>
        )}

        {step === "importing" && (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
            <p className="text-lg font-bold text-gray-900">
              Sedang memproses data...
            </p>
            <p className="text-sm text-gray-500 mt-2">
              Mohon tunggu sebentar, jangan menutup jendela ini.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

import { StudentModal } from "../components/StudentModal";
import { Link } from "react-router-dom";

interface BulkDeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  selectedStudents: Student[];
}

function BulkDeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  selectedStudents,
}: BulkDeleteConfirmModalProps) {
  const [typedConfirmation, setTypedConfirmation] = useState("");
  const [isUnderstandChecked, setIsUnderstandChecked] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen) return null;

  const count = selectedStudents.length;

  const handleConfirm = async () => {
    if (
      typedConfirmation.trim().toUpperCase() !== "HAPUS" ||
      !isUnderstandChecked
    )
      return;
    setIsDeleting(true);
    try {
      await onConfirm();
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto font-sans">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-5 border border-red-100 animate-in fade-in zoom-in-95 duration-200 text-left">
        {/* Header Warning */}
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-red-100 p-3 text-red-600 shrink-0 select-none">
            <AlertCircle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-gray-900 leading-tight">
              Konfirmasi Hapus Masal
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Anda akan menghapus secara permanen{" "}
              <strong className="text-red-600 font-extrabold">
                {count} siswa
              </strong>{" "}
              yang terpilih.
            </p>
          </div>
        </div>

        {/* Scrollable list of students to be deleted */}
        <div className="border border-red-50 rounded-xl bg-red-50/20 max-h-40 overflow-y-auto divide-y divide-red-100/30">
          {selectedStudents.map((s, idx) => (
            <div
              key={s.id || idx}
              className="p-2.5 flex items-center justify-between text-xs"
            >
              <span className="font-bold text-gray-700 truncate max-w-[200px]">
                {s.name}
              </span>
              <span className="font-mono text-gray-400 text-[10px] select-all">
                NISN: {s.nisn || "-"}
              </span>
            </div>
          ))}
        </div>

        {/* Informational Warning */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" /> Tindakan
            Berbahaya & Permanen:
          </p>
          <ul className="list-disc pl-4 space-y-0.5 mt-1 text-gray-600 font-medium">
            <li>
              Seluruh biodata & nilai rapor ({count} siswa) akan dihapus secara
              fisik.
            </li>
            <li>
              Dokumen SKL & Transkrip tidak akan bisa diakses/dicetak kembali.
            </li>
          </ul>
        </div>

        {/* Checkbox and input fields */}
        <div className="space-y-3.5 pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer selection:bg-transparent">
            <input
              type="checkbox"
              checked={isUnderstandChecked}
              onChange={(e) => setIsUnderstandChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500 cursor-pointer"
            />
            <span className="text-[11px] font-bold text-gray-600 select-none leading-relaxed">
              Saya memahami bahwa tindakan ini menghapus data secara permanen
              dan tidak dapat dipulihkan kembali.
            </span>
          </label>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-black tracking-wide text-gray-500 uppercase">
              Ketik kata{" "}
              <span className="text-red-100 bg-red-600 px-1 py-0.2 rounded font-black">
                HAPUS
              </span>{" "}
              untuk melanjutkan:
            </label>
            <input
              type="text"
              value={typedConfirmation}
              onChange={(e) => setTypedConfirmation(e.target.value)}
              placeholder="HAPUS"
              className="w-full px-3.5 py-2 text-sm font-semibold rounded-lg bg-gray-50 border border-gray-200 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:bg-white outline-none transition-all placeholder-gray-300"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 py-2.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-500 hover:bg-gray-50 active:scale-98 transition-all disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={handleConfirm}
            disabled={
              typedConfirmation.trim().toUpperCase() !== "HAPUS" ||
              !isUnderstandChecked ||
              isDeleting
            }
            className="flex-1 py-2.5 rounded-lg bg-red-600 text-xs font-bold text-white shadow-md shadow-red-100 hover:bg-red-700 active:scale-98 transition-all disabled:opacity-40 disabled:shadow-none flex items-center justify-center gap-1.5"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Dihapus...
              </>
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                Ya, Hapus Terpilih
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

const getStudentIssues = (
  student: Student,
  scheme: "7-11" | "7-12" | "9-12",
  activeSubjects?: any[],
) => {
  const list: { type: "bio" | "grade"; msg: string }[] = [];

  if (student.isDraft) {
    list.push({ type: "bio", msg: "Siswa dalam status DRAF" });
  }
  if (!student.name?.trim()) list.push({ type: "bio", msg: "Nama Kosong" });
  if (!student.nisn?.trim()) list.push({ type: "bio", msg: "NISN Kosong" });
  if (!student.birthPlace?.trim())
    list.push({ type: "bio", msg: "Tempat Lahir Kosong" });
  if (!student.birthDate?.trim())
    list.push({ type: "bio", msg: "Tanggal Lahir Kosong" });

  // Grades check
  const subjects = activeSubjects || [
    { key: "pabp", label: "Agama" },
    { key: "pancasila", label: "Pancasila" },
    { key: "indonesia", label: "Indo" },
    { key: "matematika", label: "MTK" },
    { key: "ipas", label: "IPAS" },
    { key: "pjok", label: "PJOK" },
    { key: "seni", label: "Seni" },
    { key: "inggris", label: "Inggris" },
    { key: "mulok", label: "Mulok" }
  ];

  if (!student.grades) {
    list.push({ type: "grade", msg: "Seluruh Nilai Kosong" });
  } else {
    for (const sub of subjects) {
      const key = sub.key;
      const g = student.grades[key as keyof typeof student.grades];
      const label = sub.label.replace("Pendidikan Agama & Budi Pekerti", "PABP").replace("Pendidikan ", "").replace("Muatan Lokal ", "");
      if (!g) {
        list.push({ type: "grade", msg: `Nilai ${label} Kosong` });
        continue;
      }

      if (g.us === 0 || g.us === undefined || isNaN(g.us)) {
        list.push({ type: "grade", msg: `US ${label} 0` });
      }

      const semesters =
        scheme === "7-12"
          ? ["s7", "s8", "s9", "s10", "s11", "s12"]
          : scheme === "7-11"
            ? ["s7", "s8", "s9", "s10", "s11"]
            : ["s9", "s10", "s11", "s12"];

      for (const s of semesters) {
        const val = g.rapor?.[s as keyof typeof g.rapor];
        if (val === 0 || val === undefined || isNaN(val)) {
          list.push({
            type: "grade",
            msg: `Rapor ${s.toUpperCase()} ${label} 0`,
          });
        }
      }
    }
  }

  return list;
};

interface BulkPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedIds: Set<string>;
}

function BulkPrintModal({ isOpen, onClose, selectedIds }: BulkPrintModalProps) {
  const navigate = useNavigate();
  if (!isOpen) return null;

  const idsParam = Array.from(selectedIds).join(",");

  const printOptions = [
    {
      title: "Surat Keterangan Lulus (SKL)",
      desc: "Cetak dokumen kelulusan utama berisi status kelulusan siswa.",
      path: `/bulk-print?ids=${idsParam}`,
      color: "border-blue-150 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/10 hover:bg-blue-100/50 dark:hover:bg-blue-950/20 text-blue-600 dark:text-blue-400",
      icon: Printer,
    },
    {
      title: "Transkrip Nilai",
      desc: "Cetak transkrip nilai akumulatif rata-rata rapor dan ujian sekolah.",
      path: `/bulk-print-transcript?ids=${idsParam}`,
      color: "border-green-150 dark:border-green-900 bg-green-50/40 dark:bg-green-950/10 hover:bg-green-100/50 dark:hover:bg-green-950/20 text-green-600 dark:text-green-400",
      icon: FileText,
    },
    {
      title: "Surat Keterangan Nilai Rapor (SKNR)",
      desc: "Cetak lampiran nilai rapor semester siswa per mata pelajaran.",
      path: `/bulk-print-sknr?ids=${idsParam}`,
      color: "border-purple-150 dark:border-purple-900 bg-purple-50/40 dark:bg-purple-950/10 hover:bg-purple-100/50 dark:hover:bg-purple-950/20 text-purple-600 dark:text-purple-400",
      icon: Table,
    },
    {
      title: "Surat Keterangan Nilai Peserta Didik (SKNPD)",
      desc: "Cetak rekap nilai ujian sekolah dan nilai rata-rata peserta didik.",
      path: `/bulk-print-sknpd?ids=${idsParam}`,
      color: "border-pink-150 dark:border-pink-900 bg-pink-50/40 dark:bg-pink-950/10 hover:bg-pink-100/50 dark:hover:bg-pink-950/20 text-pink-600 dark:text-pink-400",
      icon: Check,
    },
    {
      title: "Amplop Kelulusan",
      desc: "Cetak amplop surat kelulusan resmi dengan kop surat sekolah.",
      path: `/bulk-print-envelope?ids=${idsParam}`,
      color: "border-indigo-150 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/10 hover:bg-indigo-100/50 dark:hover:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400",
      icon: Mail,
    },
    {
      title: "Surat Keterangan Kelakuan Baik (SKKB)",
      desc: "Cetak surat rekomendasi kelakuan baik siswa untuk jenjang berikutnya.",
      path: `/bulk-print-skkb?ids=${idsParam}`,
      color: "border-amber-150 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/10 hover:bg-amber-100/50 dark:hover:bg-amber-950/20 text-amber-600 dark:text-amber-450",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl rounded-2xl border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-3 mb-4">
          <div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white">
              Pilihan Cetak Massal Dokumen
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Mencetak dokumen untuk <span className="font-bold text-gray-700 dark:text-gray-300">{selectedIds.size} siswa</span> yang dipilih.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
          {printOptions.map((opt, idx) => {
            const Icon = opt.icon;
            return (
              <button
                key={idx}
                onClick={() => {
                  navigate(opt.path);
                  onClose();
                }}
                className={`flex items-start gap-3 p-3 text-left rounded-xl border transition-all cursor-pointer ${opt.color}`}
              >
                <div className="p-2 rounded-lg bg-white dark:bg-gray-800 shadow-sm border border-gray-100 dark:border-gray-700 shrink-0 mt-0.5">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">
                    {opt.title}
                  </h4>
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-normal">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-[10px] text-gray-400 dark:text-gray-500 font-sans">
          <span>* Pilih opsi dokumen untuk mengarahkan ke halaman cetak massal khusus.</span>
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
