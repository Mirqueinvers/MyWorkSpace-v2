import { DatabaseSync } from 'node:sqlite'

const db = new DatabaseSync(process.argv[2], { readOnly: true })

const show = (label, sql, limit = 5) => {
  console.log(`\n### ${label}`)
  try {
    for (const row of db.prepare(sql).all().slice(0, limit)) console.log(row)
  } catch (e) {
    console.log('ERR:', e.message)
  }
}

show(
  'xray_patients (последние по created_at)',
  `SELECT id, last_name, first_name, patronymic, birth_date, address, rmis_url, created_at
   FROM xray_patients ORDER BY created_at DESC LIMIT 5`
)
show(
  'xray_patients: диапазон created_at',
  `SELECT MIN(created_at) AS min_created, MAX(created_at) AS max_created,
          MIN(birth_date) AS min_birth, MAX(birth_date) AS max_birth,
          SUM(CASE WHEN rmis_url IS NOT NULL AND rmis_url <> '' THEN 1 ELSE 0 END) AS with_rmis
   FROM xray_patients`
)
show(
  'xray_studies (последние)',
  `SELECT id, patient_id, study_date, study_area, study_type, radiation_dose, created_at
   FROM xray_studies ORDER BY created_at DESC LIMIT 5`
)
show(
  'xray_flu_journal (последние)',
  `SELECT id, shot_date, last_name, first_name, birth_date, dose, pathology_conclusion
   FROM xray_flu_journal ORDER BY created_at DESC LIMIT 5`
)
show(
  'xray_flu_journal: диапазон и патологии',
  `SELECT MIN(shot_date) AS min_date, MAX(shot_date) AS max_date,
          SUM(CASE WHEN pathology_description IS NOT NULL THEN 1 ELSE 0 END) AS with_desc,
          SUM(CASE WHEN pathology_image_path IS NOT NULL THEN 1 ELSE 0 END) AS with_image
   FROM xray_flu_journal`
)
show(
  'xray_dose_reference',
  `SELECT id, flag, title, constitution, adult_kv, adult_mas, child_kv, child_mas, sort_order
   FROM xray_dose_reference ORDER BY sort_order LIMIT 6`
)
show(
  'ultrasound_journal_entries (последние)',
  `SELECT id, study_date, patient_full_name, study_title, doctor_name, source_file,
          length(document_html) AS html_len
   FROM ultrasound_journal_entries ORDER BY created_at DESC LIMIT 5`
)
show(
  'ultrasound_journal_attachments',
  `SELECT id, study_id, original_name, stored_name, mime_type, file_size, file_path
   FROM ultrasound_journal_attachments ORDER BY created_at DESC LIMIT 5`
)
show(
  'school_institutions',
  `SELECT * FROM school_institutions ORDER BY id`
)
show(
  'school_classes / students (counts by institution)',
  `SELECT i.id, i.name, i.type,
          (SELECT COUNT(*) FROM school_classes c WHERE c.institution_id = i.id) AS classes,
          (SELECT COUNT(*) FROM school_students s
             JOIN school_classes c2 ON c2.id = s.class_id WHERE c2.institution_id = i.id) AS students,
          (SELECT COUNT(*) FROM school_links l
             JOIN school_students s2 ON s2.id = l.student_id
             JOIN school_classes c3 ON c3.id = s2.class_id WHERE c3.institution_id = i.id) AS links
   FROM school_institutions i ORDER BY i.id`
)
show(
  'school_v2_institutions',
  `SELECT * FROM school_v2_institutions`
)
show(
  'school_v2 sample student',
  `SELECT * FROM school_v2_students LIMIT 3`
)
show(
  'school_v2_links sample',
  `SELECT * FROM school_v2_links LIMIT 3`
)
show(
  'sick_leaves',
  `SELECT id, last_name, first_name, diagnosis, status, created_at, closed_at
   FROM sick_leaves ORDER BY created_at DESC LIMIT 6`
)
show(
  'sick_leave_periods sample',
  `SELECT * FROM sick_leave_periods LIMIT 4`
)
show('notes', `SELECT * FROM notes ORDER BY created_at DESC LIMIT 5`)
show('reminders', `SELECT * FROM reminders ORDER BY created_at DESC LIMIT 5`)
show(
  'medical_exam_patients',
  `SELECT id, full_name, birth_date, month_key, xray_patient_id, created_at
   FROM medical_exam_patients ORDER BY created_at DESC LIMIT 5`
)
show(
  'medical_exam_patients: по месяцам',
  `SELECT month_key, COUNT(*) AS c,
          SUM(CASE WHEN xray_patient_id IS NOT NULL THEN 1 ELSE 0 END) AS linked
   FROM medical_exam_patients GROUP BY month_key ORDER BY month_key`
)

db.close()
