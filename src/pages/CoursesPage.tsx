import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Plus,
  Search,
  FileUp,
  Map,
  Trash2,
  Edit,
  Clock,
  Sparkles,
  CheckCircle2,
  Percent,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { CourseModal } from '../components/courses/CourseModal';
import { SyllabusUploadModal } from '../components/syllabus/SyllabusUploadModal';
import { useSyllaborn } from '../hooks/useSyllaborn';
import { Course } from '../types';

export const CoursesPage: React.FC = () => {
  const navigate = useNavigate();
  const { courses, milestones, deleteCourse } = useSyllaborn();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseForEdit, setSelectedCourseForEdit] = useState<Course | null>(null);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [activeCourseIdForUpload, setActiveCourseIdForUpload] = useState<string | undefined>();
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  const filteredCourses = useMemo(() => {
    return courses.filter(
      (c) =>
        c.courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.courseCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.instructorName && c.instructorName.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  }, [courses, searchQuery]);

  const confirmDelete = () => {
    if (!courseToDelete) return;
    deleteCourse(courseToDelete.id);
    setCourseToDelete(null);
  };

  return (
    <div className="space-y-6 w-full mx-auto">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-gaming font-black text-[#F5EBE0] tracking-wide uppercase">
            Sectors &amp; Realms ({courses.length})
          </h1>
          <p className="text-xs text-[#BCAAA4] mt-1 font-tech">
            // VALORANT FIRST STRIKE: Academic courses, active syllabi, and study territories.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="btn-valorant-primary text-xs py-2 px-4"
          >
            <FileUp className="w-4 h-4 mr-1 text-white" />
            <span>Upload Syllabus</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCourseForEdit(null);
              setIsCourseModalOpen(true);
            }}
            className="btn-valorant-outline text-xs py-2 px-3.5"
          >
            <Plus className="w-4 h-4 mr-1 text-[#FF4655]" />
            <span>Add Sector</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      {courses.length > 0 && (
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#D7C8B8] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by sector name, code, or instructor..."
            className="w-full bg-[#0F0A0C] border border-red-500/20 text-xs font-tech text-[#F5EBE0] rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-[#FF4655] placeholder:text-[#A8988A]"
          />
        </div>
      )}

      {/* Courses Grid */}
      {courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-8 h-8 text-[#FF4655]" />}
          title="No Course Realms Inscribed Yet"
          description="Upload a course syllabus PDF to automatically create a course and extract all its quests, or create a course manually."
          actionLabel="Upload Syllabus PDF"
          onAction={() => setIsUploadModalOpen(true)}
        />
      ) : filteredCourses.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-[#0F0A0C] border border-red-500/20 text-xs text-[#D7C8B8] font-tech">
          No courses matching "{searchQuery}".
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCourses.map((course) => {
            const courseMilestones = milestones.filter((m) => m.courseId === course.id);
            const completed = courseMilestones.filter((m) => m.status === 'completed');
            const percent =
              courseMilestones.length > 0
                ? Math.round((completed.length / courseMilestones.length) * 100)
                : 0;

            const nextUpcoming = [...courseMilestones]
              .filter((m) => m.status === 'pending' && m.dueDate)
              .sort((a, b) => (a.dueDate! > b.dueDate! ? 1 : -1))[0];

            return (
              <div
                key={course.id}
                className="p-6 rounded-2xl bg-[#0F0A0C]/90 border border-red-500/20 hover:border-[#FF4655] shadow-xl flex flex-col justify-between space-y-4 relative group cursor-pointer transition-all"
                onClick={() => navigate(`/courses/${course.id}`)}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: course.color }}
                      />
                      <span className="font-tech text-xs font-black text-[#FACC15]">
                        {course.courseCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCourseForEdit(course);
                          setIsCourseModalOpen(true);
                        }}
                        className="p-1.5 text-[#D7C8B8] hover:text-[#FACC15] rounded-lg hover:bg-white/5 transition-all"
                        title="Edit course"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCourseToDelete(course);
                        }}
                        className="p-1.5 text-[#D7C8B8] hover:text-rose-400 rounded-lg hover:bg-white/5 transition-all"
                        title="Delete course"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-gaming font-bold text-base text-[#F5EBE0] group-hover:text-[#FACC15] transition-colors line-clamp-1">
                    {course.courseName}
                  </h3>

                  {course.instructorName && (
                    <p className="text-xs text-[#D7C8B8] font-tech mt-0.5">
                      Prof. {course.instructorName}
                    </p>
                  )}

                  {course.description && (
                    <p className="text-[11px] text-[#BCAAA4] mt-2 line-clamp-2 leading-relaxed font-tech">
                      {course.description}
                    </p>
                  )}
                </div>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-tech font-bold text-[#D7C8B8]">
                    <span>Realm Conquest</span>
                    <span className="text-[#FACC15] font-black">{percent}%</span>
                  </div>
                  <ProgressBar value={percent} size="sm" variant="cyan" />
                </div>

                {/* Next Milestone & Quick Actions */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-tech font-bold text-[#D7C8B8]">
                  <div className="truncate max-w-[160px]">
                    {nextUpcoming ? (
                      <span className="flex items-center gap-1 text-[#F5EBE0]">
                        <Clock className="w-3 h-3 text-[#FACC15] shrink-0" />
                        <span className="truncate">{nextUpcoming.title}</span>
                      </span>
                    ) : (
                      <span className="italic text-[#A8988A]">No pending deadlines</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveCourseIdForUpload(course.id);
                      setIsUploadModalOpen(true);
                    }}
                    className="px-3 py-1 rounded-full bg-[#140D09] text-[#FACC15] border border-[#FACC15]/40 hover:bg-[#FACC15] hover:text-black font-tech font-bold flex items-center gap-1 transition-all"
                  >
                    <FileUp className="w-3 h-3" />
                    <span>Syllabus</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-[#2F231D] border border-[#F5EBE0]/10 shadow-neu-raised-lg p-6 space-y-4 text-[#F5EBE0]">
            <h3 className="text-lg font-black font-fantasy text-rose-400">
              Disband Course Realm?
            </h3>
            <p className="text-xs text-[#D7C8B8] leading-relaxed font-medium">
              Are you sure you want to delete <span className="font-bold text-white">"{courseToDelete.courseName}"</span>? All quests, boss encounters, and grading categories associated with this course will be permanently removed.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" onClick={() => setCourseToDelete(null)}>
                Cancel
              </Button>
              <Button variant="danger" size="md" onClick={confirmDelete}>
                Delete Course
              </Button>
            </div>
          </div>
        </div>
      )}


      {/* Course Modal */}
      <CourseModal
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
        courseToEdit={selectedCourseForEdit}
      />

      {/* Upload Syllabus Modal */}
      <SyllabusUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          setActiveCourseIdForUpload(undefined);
        }}
        defaultCourseId={activeCourseIdForUpload}
      />
    </div>
  );
};
