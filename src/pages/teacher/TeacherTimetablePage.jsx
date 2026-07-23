import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, AlertTriangle } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Select, Input } from '@/components/ui/Input';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { listTimetable, createSlot, deleteSlot, checkConflict } from '@/services/timetableService';
import { listClasses } from '@/services/classService';
import { listSubjects } from '@/services/subjectService';
import { validateTimetableForm } from '@/lib/validation';
import { getErrorMessage, formatTime } from '@/lib/utils';
import { WEEKDAYS } from '@/lib/constants';

export default function TeacherTimetablePage() {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [form, setForm] = useState({
    classId: '',
    subjectId: '',
    dayOfWeek: '1',
    startTime: '09:00',
    endTime: '10:00',
    room: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchTimetable = () => {
    if (!user?.id) return;
    setLoading(true);
    listTimetable({ teacherId: user.id })
      .then(setSlots)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTimetable();
    Promise.all([listClasses(), listSubjects()])
      .then(([c, s]) => {
        setClasses(c);
        setSubjects(s);
      })
      .catch(() => {});
  }, [user?.id]);

  const openCreate = () => {
    setForm({
      classId: classes[0]?.id || '',
      subjectId: subjects[0]?.id || '',
      dayOfWeek: '1',
      startTime: '09:00',
      endTime: '10:00',
      room: '',
    });
    setFormErrors({});
    setConflicts([]);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateTimetableForm({
      classId: form.classId,
      subjectId: form.subjectId,
      teacherId: user.id,
      dayOfWeek: form.dayOfWeek,
      startTime: form.startTime,
      endTime: form.endTime,
    });
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const { classConflicts, teacherConflicts } = await checkConflict({
        classId: form.classId,
        teacherId: user.id,
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
      });
      if (classConflicts.length || teacherConflicts.length) {
        setConflicts([...classConflicts, ...teacherConflicts]);
        setSaving(false);
        return;
      }
      await createSlot({
        class_id: form.classId,
        subject_id: form.subjectId,
        teacher_id: user.id,
        day_of_week: Number(form.dayOfWeek),
        start_time: form.startTime,
        end_time: form.endTime,
        room: form.room,
      });
      success('Timetable slot created successfully');
      setModalOpen(false);
      fetchTimetable();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteSlot(deleteTarget.id);
      success('Slot removed');
      setDeleteTarget(null);
      fetchTimetable();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <FullPageSpinner />;

  const byDay = WEEKDAYS.reduce((acc, _, i) => {
    acc[i + 1] = slots.filter((s) => s.day_of_week === i + 1).sort((a, b) => a.start_time.localeCompare(b.start_time));
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="My Timetable"
        subtitle="Manage your weekly teaching schedule."
        icon={CalendarDays}
        action={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Add Slot
          </Button>
        }
      />

      {slots.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center">
            <CalendarDays className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-700">No timetable slots assigned yet</p>
            <p className="text-xs text-slate-400 mt-1 mb-4">Click "Add Slot" to schedule your first teaching class.</p>
            <Button onClick={openCreate} size="sm">
              <Plus className="h-4 w-4" /> Add Timetable Slot
            </Button>
          </CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {WEEKDAYS.map((day, i) => {
            const daySlots = byDay[i + 1] || [];
            return (
              <Card key={day}>
                <CardHeader>
                  <CardTitle className="text-sm">{day}</CardTitle>
                  <Badge color={daySlots.length ? 'sky' : 'slate'}>{daySlots.length}</Badge>
                </CardHeader>
                <CardBody className="!p-3 space-y-2 min-h-[120px]">
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">Free</p>
                  ) : (
                    daySlots.map((s) => (
                      <div key={s.id} className="group rounded-lg bg-sky-50 ring-1 ring-sky-100 p-3 relative">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0 pr-4">
                            <p className="text-sm font-semibold text-sky-900 truncate">{s.subject?.name}</p>
                            <p className="text-xs text-sky-700">{formatTime(s.start_time)} – {formatTime(s.end_time)}</p>
                            <p className="text-xs text-slate-500 mt-1">{s.class?.name}</p>
                            {s.room && <p className="text-xs text-slate-400">Room {s.room}</p>}
                          </div>
                          <button
                            onClick={() => setDeleteTarget(s)}
                            className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:text-rose-600 transition-all absolute top-2 right-2"
                            title="Remove slot"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Slot Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Timetable Slot"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} loading={saving}>
              Add Slot
            </Button>
          </>
        }
      >
        {conflicts.length > 0 && (
          <div className="mb-4 rounded-lg bg-amber-50 ring-1 ring-amber-200 p-3 flex gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">Scheduling conflict detected</p>
              <p className="text-xs text-amber-700 mt-1">This slot overlaps with an existing entry for the class or teacher.</p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Class"
            value={form.classId}
            onChange={(e) => setForm((f) => ({ ...f, classId: e.target.value }))}
            error={formErrors.classId}
          >
            <option value="">Select class…</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.section ? `(${c.section})` : ''}
              </option>
            ))}
          </Select>

          <Select
            label="Subject"
            value={form.subjectId}
            onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))}
            error={formErrors.subjectId}
          >
            <option value="">Select subject…</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </Select>

          <Select
            label="Day of week"
            value={form.dayOfWeek}
            onChange={(e) => setForm((f) => ({ ...f, dayOfWeek: e.target.value }))}
            error={formErrors.dayOfWeek}
          >
            {WEEKDAYS.map((d, i) => (
              <option key={i} value={i + 1}>
                {d}
              </option>
            ))}
          </Select>

          <Input
            label="Room / Lab"
            value={form.room}
            onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
            placeholder="e.g. Room 301 or Lab 2"
          />

          <Input
            label="Start time"
            type="time"
            value={form.startTime}
            onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
            error={formErrors.startTime}
          />

          <Input
            label="End time"
            type="time"
            value={form.endTime}
            onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
            error={formErrors.endTime}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Slot"
        message="Are you sure you want to remove this timetable slot from your schedule?"
        confirmLabel="Remove"
      />
    </div>
  );
}
