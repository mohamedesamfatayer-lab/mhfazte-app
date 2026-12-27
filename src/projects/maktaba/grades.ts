// الصفوف الدراسية: الصف جزء من المنتج (كل صف منتج مستقل بباركوده وسعره).
// نفس القائمة موجودة في برنامج الكاشير DokkanPOS (Data/Grades.cs) — عدّلهما معاً.
export const GRADES = [
  'KG1', 'KG2',
  'الصف الأول الابتدائي', 'الصف الثاني الابتدائي', 'الصف الثالث الابتدائي',
  'الصف الرابع الابتدائي', 'الصف الخامس الابتدائي', 'الصف السادس الابتدائي',
  'الصف الأول الإعدادي', 'الصف الثاني الإعدادي', 'الصف الثالث الإعدادي',
  'الصف الأول الثانوي', 'الصف الثاني الثانوي', 'الصف الثالث الثانوي',
]

/** قيمة فلتر خاصة: المنتجات التي ليس لها صف */
export const NO_GRADE = '__none__'

/** الاسم كما يُكتب في سطر الفاتورة: "سلاح التلميذ عربي - الصف الأول الابتدائي" */
export const withGrade = (name: string, grade?: string | null) => (grade && grade.trim() ? `${name} - ${grade.trim()}` : name)

export const gradeOrder = (grade?: string | null) => {
  if (!grade) return -1
  const i = GRADES.indexOf(grade)
  return i >= 0 ? i : GRADES.length
}

export const matchesGrade = (grade: string | null | undefined, filter: string) =>
  !filter || (filter === NO_GRADE ? !grade : grade === filter)

/** ترتيب بالاسم ثم بالصف (من الأصغر للأكبر) */
export const byNameThenGrade = <T extends { name: string; grade?: string | null }>(a: T, b: T) =>
  a.name.localeCompare(b.name, 'ar') || gradeOrder(a.grade) - gradeOrder(b.grade)
