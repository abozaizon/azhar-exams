-- قاعدة الأسئلة العلائقية لمنصة اختبارات الأزهر الشريف 2026/2027
CREATE TABLE grades (
  id VARCHAR(32) PRIMARY KEY,
  stage VARCHAR(20) NOT NULL CHECK (stage IN ('ابتدائي', 'إعدادي', 'ثانوي')),
  grade_name VARCHAR(120) NOT NULL,
  system_type VARCHAR(40) NOT NULL DEFAULT 'عام'
);

CREATE TABLE subjects (
  id VARCHAR(40) PRIMARY KEY,
  subject_name VARCHAR(120) NOT NULL,
  stage VARCHAR(20) NOT NULL,
  grade_id VARCHAR(32) NOT NULL REFERENCES grades(id),
  category VARCHAR(20) NOT NULL CHECK (category IN ('شرعية', 'عربية', 'علمية', 'لغات'))
);

CREATE TABLE lessons (
  id VARCHAR(40) PRIMARY KEY,
  subject_id VARCHAR(40) NOT NULL REFERENCES subjects(id),
  lesson_title VARCHAR(200) NOT NULL,
  term VARCHAR(20) NOT NULL,
  month_name VARCHAR(30) NOT NULL
);

CREATE TABLE questions (
  id VARCHAR(40) PRIMARY KEY,
  subject_id VARCHAR(40) NOT NULL REFERENCES subjects(id),
  lesson_id VARCHAR(40) NOT NULL REFERENCES lessons(id),
  question_text TEXT NOT NULL,
  question_type VARCHAR(40) NOT NULL,
  bloom_level VARCHAR(20) NOT NULL CHECK (bloom_level IN ('تذكر', 'فهم', 'تطبيق', 'تحليل', 'تقويم')),
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('سهل', 'متوسط', 'صعب')),
  score INT NOT NULL DEFAULT 1,
  model_answer TEXT NOT NULL,
  rationale TEXT NOT NULL,
  source_ref VARCHAR(200) NOT NULL
);

CREATE TABLE exams (
  id VARCHAR(40) PRIMARY KEY,
  grade_id VARCHAR(32) NOT NULL REFERENCES grades(id),
  subject_label VARCHAR(160) NOT NULL,
  exam_type VARCHAR(20) NOT NULL CHECK (exam_type IN ('شهري', 'نقل', 'شهادة')),
  duration_min INT NOT NULL,
  total_score INT NOT NULL,
  score_distribution_json TEXT NOT NULL
);
